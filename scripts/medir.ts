// AC41: abertura da página Hoje e troca de atividade no app empacotado (PRD §16).
//   node scripts/medir.ts [--aberturas 20] [--trocas 100] [--dias 85]   ensaio: só mostra o resultado
//   node scripts/medir.ts --ensaio                                       usa out/ com a janela invisível, sem tocar no pacote: os números são só indicativos
//   node scripts/medir.ts --final                                        grava docs/evidencias/desempenho.json
// As trocas são medidas em dois bancos: perfil novo (só o diagnóstico feito) e perfil com --dias treinos. As aberturas usam o segundo, o mais pesado.
// Modo local, perfil temporário e nenhuma chamada ao Claude. Encerre outros Electrons antes de --final.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { arch, cpus, loadavg, release, tmpdir, totalmem } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { parseArgs } from 'node:util'
import { _electron } from 'playwright'
import type { Page } from 'playwright'
import { binary, byMouse, enter, launchPackaged, pause, profile, quiet, root, walk } from '../tests/e2e/apoio.ts'
import type { Profile } from '../tests/e2e/apoio.ts'
import { rig } from '../tests/fixtures/app.ts'
import { createVocab } from '../src/content/vocab/index.ts'
import { day, tomorrow } from '../tests/fixtures/student.ts'

const { values: o } = parseArgs({ options: { aberturas: { type: 'string', default: '20' }, trocas: { type: 'string', default: '100' }, dias: { type: 'string', default: '85' }, ensaio: { type: 'boolean', default: false }, final: { type: 'boolean', default: false } } })
const [openings, swaps, history] = [Number(o.aberturas), Number(o.trocas), Number(o.dias)]
const LIMITS = { aberturaMs: 3000, aberturasDentro: 0.95, trocaP95Ms: 300 }

const sh = (cmd: string, ...args: string[]) => { try { return execFileSync(cmd, args, { encoding: 'utf8' }).trim() } catch { return '' } }
const electrons = () => sh('ps', '-Ao', 'pid=,comm=').split('\n').filter(l => /\/(Electron|Read90)$/.test(l)).length
/** Posto mais próximo. */
const percentile = (sorted: number[], p: number) => sorted[Math.ceil(p * sorted.length) - 1] ?? null
function stats(values: number[]) {
  const s = values.map(v => Math.round(v * 10) / 10).sort((a, b) => a - b)
  return { n: s.length, p50: percentile(s, 0.5), p95: percentile(s, 0.95), max: s.at(-1) ?? null }
}

/** Jornada real do engine terminada ontem: o custo de abrir e trocar cresce com o histórico. */
async function seed(treinos: number): Promise<{ dataDir: string; treinos: number; banco: Record<string, number> }> {
  const dataDir = mkdtempSync(join(tmpdir(), 'read90-medir-'))
  const start = new Date(Date.now() - (treinos + 1) * 86_400_000).toISOString().slice(0, 10)
  const r = rig({ start: `${start}T09:00:00-03:00`, vocab: createVocab() })
  for (let i = 0; i < treinos; i++) {
    const v = await day(r.app, r.clock)
    if (v.screen.type !== 'summary') throw new Error(`o dia ${i + 1} semeado parou em ${v.screen.type}`)
    tomorrow(r.clock)
  }
  const count = (table: string) => (r.app.ctx.db.prepare(`SELECT count(*) n FROM ${table}`).get() as { n: number }).n
  const banco = { presentations: count('presentations'), evidence: count('evidence'), review_events: count('review_events'), vocab_events: count('vocab_events') }
  r.app.close()
  copyFileSync(r.dbPath, join(dataDir, 'read90.sqlite'))
  return { dataDir, treinos, banco: { ...banco, bytes: statSync(r.dbPath).size } }
}

async function hidden(dataDir: string) {
  const app = await _electron.launch({ args: [root], env: profile().env(new Date().toISOString(), dataDir) })
  const page = await app.firstWindow()
  await quiet(page)
  return { child: app.process(), page }
}
async function open(dataDir: string) {
  const at = performance.now()
  const app = o.ensaio ? await hidden(dataDir) : await launchPackaged(dataDir)
  await app.page.locator('#start').waitFor()
  return { child: app.child, page: app.page, ms: performance.now() - at }
}
async function close(app: Awaited<ReturnType<typeof open>>): Promise<void> {
  const gone = once(app.child, 'exit')
  app.child.kill('SIGTERM')
  await gone
}

if (o.final && o.ensaio) throw new Error('--final mede o pacote; não combina com --ensaio.')
const before = { carga: loadavg().map(n => Math.round(n * 100) / 100), outrosElectrons: electrons() }
if (o.final && before.outrosElectrons) throw new Error(`Há ${before.outrosElectrons} Electron aberto. Feche antes da medição final.`)
console.log(`Semeando perfil novo e perfil com ${history} treinos…`)
const [fresh, heavy] = [await seed(1), await seed(history)], { dataDir } = heavy

const discarded = await open(dataDir)
await close(discarded)
const opened: number[] = []
for (let i = 0; i < openings; i++) {
  await pause(1000)
  const app = await open(dataDir)
  opened.push(app.ms)
  await close(app)
}

/** Tempo dentro da página, do clique ao segundo quadro depois da tela nova: a depuração não entra na conta. */
const timed = (page: Page) => page.evaluate(() => new Promise<number>((resolve, reject) => {
  const names = /^(Continuar|Tentar de novo|Agora (?:escreva|escolha) você|Verificar)$/
  const target = [...document.querySelectorAll<HTMLButtonElement>('main .actions button')].find(b => names.test(b.innerText))
  if (!target) return reject(new Error('sem botão de avanço'))
  const old = document.querySelector('main h1')
  const at = performance.now()
  const watch = new MutationObserver(() => {
    if (document.querySelector('main h1') === old || document.querySelector('main .actions button:disabled')) return
    watch.disconnect()
    requestAnimationFrame(() => requestAnimationFrame(() => resolve(performance.now() - at)))
  })
  watch.observe(document.querySelector('main')!, { childList: true, subtree: true, attributes: true })
  setTimeout(() => { watch.disconnect(); reject(new Error(`sem tela nova depois de ${target.innerText}`)) }, 10_000)
  target.click()
}))

async function measure(at: Awaited<ReturnType<typeof seed>>) {
  const app = await open(at.dataDir), { page } = app
  const query: Profile['query'] = sql => {
    const db = new DatabaseSync(join(at.dataDir, 'read90.sqlite'), { readOnly: true })
    try { return db.prepare(sql).all() as never } finally { db.close() }
  }
  const p = { query } as Profile, press = byMouse(page)
  await enter(page)
  const next: number[] = [], sent: number[] = []
  await walk(page, p, {
    steps: swaps * 8,
    // Os botões de avançar e de responder são cronometrados; os demais, só acionados.
    press: async target => {
      const name = await target.innerText()
      if (/^(Continuar|Tentar de novo|Agora (?:escreva|escolha) você)$/.test(name)) next.push(await timed(page))
      else if (name === 'Verificar') sent.push(await timed(page))
      else await press(target)
    },
    until: s => {
      if (s === 'summary') throw new Error(`o treino acabou com ${next.length} trocas medidas`)
      return next.length >= swaps
    },
  })
  await close(app)
  const troca = stats(next)
  return {
    treinosNoHistorico: at.treinos, banco: at.banco, dadosEm: at.dataDir,
    troca: { atende: next.length >= 100 && troca.p95 !== null && troca.p95 <= LIMITS.trocaP95Ms, ...troca, valoresMs: next.map(x => Math.round(x * 10) / 10) },
    responder: stats(sent),
  }
}
const perfis = { novo: await measure(fresh), historico: await measure(heavy) }

const open_ = stats(opened)
const within = opened.filter(ms => ms <= LIMITS.aberturaMs).length
const asar = join(binary, '../../Resources/app.asar')
const result = {
  criterio: 'PRD §16, AC41', medidoEm: new Date().toISOString(), definitivo: o.final, alvo: o.ensaio ? 'out/, janela invisível' : 'pacote',
  pacote: { app: 'release/mac-arm64/Read90.app', versao: (JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { version: string }).version, asarSha256: createHash('sha256').update(readFileSync(asar)).digest('hex'), geradoEm: statSync(asar).mtime.toISOString() },
  maquina: { modelo: sh('sysctl', '-n', 'hw.model'), chip: cpus()[0]?.model, nucleos: cpus().length, memoriaGB: Math.round(totalmem() / 2 ** 30), sistema: `macOS ${sh('sw_vers', '-productVersion')} (${sh('sw_vers', '-buildVersion')})`, kernel: `Darwin ${release()} ${arch()}`, energia: sh('pmset', '-g', 'batt').split('\n')[0] },
  condicoes: { antes: before, depois: { carga: loadavg().map(n => Math.round(n * 100) / 100), outrosElectrons: electrons() }, modo: 'local, sem chamadas ao Claude' },
  abertura: { treinosNoHistorico: history, medida: 'do início do processo até o botão de começar visível, com a conexão de depuração incluída', limiteMs: LIMITS.aberturaMs, dentroDoLimite: `${within} de ${opened.length}`, atende: opened.length >= 20 && within / opened.length >= LIMITS.aberturasDentro, ...open_, descartadas: [{ ms: Math.round(discarded.ms), motivo: 'primeira abertura deste pacote na medição: inclui a verificação do macOS e o cache frio' }], valoresMs: opened.map(Math.round) },
  troca: { medida: 'do clique em Continuar ao segundo quadro depois da próxima tela, medido dentro da página; "responder" é o mesmo para Verificar, até a correção local', limiteP95Ms: LIMITS.trocaP95Ms, atende: perfis.novo.troca.atende && perfis.historico.troca.atende, perfis },
  naoAferido: ['abertura logo depois de ligar o Mac', 'abertura pelo Finder', 'troca com correção ou geração pelo Claude em andamento', 'outro modelo de Mac'],
}
console.log(JSON.stringify(result, (k, v: unknown) => (k === 'valoresMs' ? undefined : v), 2))
if (o.final) {
  mkdirSync(join(root, 'docs/evidencias'), { recursive: true })
  writeFileSync(join(root, 'docs/evidencias/desempenho.json'), JSON.stringify(result, null, 2) + '\n')
}
