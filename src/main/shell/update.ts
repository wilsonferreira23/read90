// Atualização local: um Read90.app deixado em <dados>/Atualizacao, sem rede. Sem electron.
// A assinatura é ad hoc: confere que o pacote está inteiro, não quem o fez (docs/DECISOES.md).
import { execFile, spawn } from 'node:child_process'
import { closeSync, lstatSync, openSync, readFileSync, readSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { promisify } from 'node:util'

const run = promisify(execFile)
const ID = 'br.com.read90.desktop'
const VERSION = /^\d{1,5}\.\d{1,5}\.\d{1,5}$/

const newer = (a: string, b: string) => {
  const x = a.split('.').map(Number), y = b.split('.').map(Number)
  const i = x.findIndex((n, at) => n !== y[at])
  return i >= 0 && x[i]! > y[i]!
}

/** Cabeçalho Mach-O de 64 bits para arm64, sem depender das ferramentas de desenvolvedor (lipo). */
function arm64(path: string): boolean {
  const head = Buffer.alloc(8), fd = openSync(path, 'r')
  try { readSync(fd, head, 0, 8, 0) } finally { closeSync(fd) }
  return head.readUInt32LE(0) === 0xfeedfacf && head.readUInt32LE(4) === 0x0100000c
}

/** Versão do pacote aceito, ou null. */
async function accepted(app: string, current: string): Promise<string | null> {
  try {
    // lstat não segue links: um link no lugar de pasta ou arquivo reprova.
    for (const p of [dirname(app), app, join(app, 'Contents'), join(app, 'Contents/MacOS')]) if (!lstatSync(p).isDirectory()) return null
    const plist = join(app, 'Contents/Info.plist'), exe = join(app, 'Contents/MacOS/Read90')
    if (!lstatSync(plist).isFile() || !lstatSync(exe).isFile() || !arm64(exe)) return null
    const read = async (key: string) => (await run('/usr/bin/plutil', ['-extract', key, 'raw', plist])).stdout.trim()
    const version = await read('CFBundleShortVersionString')
    if (await read('CFBundleIdentifier') !== ID || !VERSION.test(version) || !newer(version, current)) return null
    await run('/usr/bin/codesign', ['--verify', '--deep', '--strict', app])
    return version
  } catch { return null }
}

// Roda depois que o app fecha. Os caminhos chegam como argumentos, nunca dentro do texto do script.
// Só o app antigo é apagado aqui, depois de copiado; nenhuma cópia do banco é apagada.
const SCRIPT = String.raw`
set -u
pid=$1 new=$2 app=$3 data=$4 version=$5 old=$6; shift 6
exe="$app/Contents/MacOS/Read90"
kept="$data/backups/antes-da-atualizacao"
back="$kept/$(date -u +%Y%m%dT%H%M%SZ)-$old"
beside="$app:h/.Read90-novo.app" aside="$app:h/.Read90-anterior.app"
quiet=(); (( $@[(Ie)--oculto] )) && quiet=(-g)
opened() { ps -axww -o command= | awk -v e="$exe" 'index($0, e) == 1 && (length($0) == length(e) || substr($0, length(e) + 1, 1) == " ") { f = 1 } END { exit !f }' }
launch() { opened || /usr/bin/open -n $quiet "$app" --args "$@" }
for i in {1..600}; do kill -0 $pid 2>/dev/null || break; sleep 0.1; done
# Se não fechou, nada é tocado.
kill -0 $pid 2>/dev/null && exit 1
(
  set -e
  [[ -d "$app" && ! -L "$app" ]]
  ! opened
  rm -rf "$beside" "$aside" "$kept/Read90-anterior.app.novo"
  mkdir -p "$back"
  for f in "$data"/read90.sqlite*(N); do cp -p "$f" "$back/"; cmp "$f" "$back/$f:t"; done
  # A conferência abre uma cópia da cópia.
  check=$(mktemp -d); cp "$back"/read90.sqlite* "$check/"
  [[ $(/usr/bin/sqlite3 "$check/read90.sqlite" 'PRAGMA integrity_check') == ok ]]
  rm -rf "$check"
  ditto "$app" "$kept/Read90-anterior.app.novo"; diff -rq "$app" "$kept/Read90-anterior.app.novo"
  rm -rf "$kept/Read90-anterior.app"; mv "$kept/Read90-anterior.app.novo" "$kept/Read90-anterior.app"
  ditto "$new" "$beside"; diff -rq "$new" "$beside"
  codesign --verify --deep --strict "$beside"
  [[ $(plutil -extract CFBundleIdentifier raw "$beside/Contents/Info.plist") == br.com.read90.desktop ]]
  [[ $(plutil -extract CFBundleShortVersionString raw "$beside/Contents/Info.plist") == "$version" ]]
  ! opened
  mv "$app" "$aside"; mv "$beside" "$app"
  codesign --verify --deep --strict "$app"
  for f in "$data"/read90.sqlite*(N); do cmp "$f" "$back/$f:t"; done
)
st=$?
if (( st == 0 )); then
  print -r -- "$version" > "$data/atualizacao-resultado"
  # Se o macOS não abrir o novo, ele nunca rodou e o antigo pode voltar.
  launch "$@" || st=1
fi
if (( st )); then
  [[ -d "$aside" ]] && { rm -rf "$app"; mv "$aside" "$app" }
  rm -rf "$beside" "$kept/Read90-anterior.app.novo"
  print falhou > "$data/atualizacao-resultado"
  launch "$@"
  exit 1
fi
rm -rf "$aside" "$new"
`

/** `bundle`: o Read90.app que está rodando; null fora do app empacotado, e então não há atualização. */
export function createUpdater({ dataDir, current, bundle }: { dataDir: string; current: string; bundle: string | null }) {
  const staged = join(dataDir, 'Atualizacao', 'Read90.app')
  const result = join(dataDir, 'atualizacao-resultado')
  let armed: string | null = null

  const available = async () => bundle ? accepted(staged, current) : null
  return {
    available,
    /** Confere de novo na hora do clique. */
    async prepare(): Promise<boolean> {
      armed = await available()
      return armed !== null
    },
    /** Frase sobre a última troca, uma vez só. */
    notice(): string | null {
      let last: string
      try { last = readFileSync(result, 'utf8').trim() } catch { return null }
      rmSync(result, { force: true })
      return last === current ? `Atualizado para a versão ${current}.` : 'Não atualizou. Seu progresso está intacto.'
    },
    /** Chamado com o banco já fechado, imediatamente antes de o app sair. */
    start(args: string[]): void {
      if (!armed || !bundle) return
      const env = { PATH: '/usr/bin:/bin', HOME: process.env.HOME ?? '', TMPDIR: tmpdir() }
      spawn('/bin/zsh', ['-f', '-c', SCRIPT, 'read90-atualizar', String(process.pid), staged, bundle, dataDir, armed, current, ...args], { detached: true, stdio: 'ignore', env }).unref()
      armed = null
    },
  }
}
export type Updater = ReturnType<typeof createUpdater>
