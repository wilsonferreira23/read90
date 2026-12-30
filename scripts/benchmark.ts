// Benchmark do método: os mesmos alunos simulados fazem os 90 dias em duas versões do app, e o resultado diz se subiu, empatou ou piorou.
// Uso: node scripts/benchmark.ts <pasta da versão de referência> [pasta da versão nova, padrão: este projeto] [sementes, padrão 1,2]
// Cada versão é copiada para BENCH_DIR com os alunos DESTE projeto; versão já medida não roda de novo. O que ele mede e o que não mede: docs/laboratorio/ALUNO.md.
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, symlinkSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

const root = join(import.meta.dirname, '..'), out = process.env.BENCH_DIR ?? `/Volumes/ADATA SC735/Codex-temp/${new Date().toLocaleDateString('sv')}/benchmark`
const PEOPLE = ['dedicado', 'medio', 'memoria-fraca-dedicado', 'mais-velho', 'apressado', 'talentoso-relaxado', 'sem-tempo', 'cansado-a-noite']
/** t de Student para 8 pessoas, 95%. */
const T = 2.36, AT_ONCE = Number(process.env.JUNTOS ?? 4)
const [ref, next = root, list = '1,2'] = process.argv.slice(2)
if (!ref) throw new Error('uso: node scripts/benchmark.ts <pasta da referência> [pasta da nova] [sementes]')
const seeds = list.split(',')

function prepare(from: string): string {
  const files = ['src', 'tests'].flatMap(d => readdirSync(join(from, d), { recursive: true, withFileTypes: true }).filter(f => f.isFile() && /\.(ts|tsx|json|csv)$/.test(f.name)).map(f => join(f.parentPath, f.name)))
    .concat(readdirSync(join(root, 'scripts/cerebro')).map(f => join(root, 'scripts/cerebro', f))).sort()
  const h = createHash('sha256')
  for (const f of files) h.update(f.replace(from, '').replace(root, '')).update(readFileSync(f))
  const dir = join(out, h.digest('hex').slice(0, 12))
  if (!existsSync(join(dir, 'j'))) {
    for (const x of readdirSync(from)) if (['src', 'tests', 'material', 'contratos', 'exemplos', 'referencia', 'qa', 'package.json', 'tsconfig.json', 'curriculo-90-dias.csv'].includes(x)) cpSync(join(from, x), join(dir, x), { recursive: true })
    cpSync(join(root, 'scripts/cerebro'), join(dir, 'scripts/cerebro'), { recursive: true })
    symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules'))
    mkdirSync(join(dir, 'j'))
  }
  return dir
}
const a = prepare(resolve(ref)), b = prepare(resolve(next))
const version = (d: string) => `${(JSON.parse(readFileSync(join(d, 'package.json'), 'utf8')) as { version: string }).version} (${basename(d)})`
const jobs = [...new Set([a, b])].flatMap(d => seeds.flatMap(s => PEOPLE.map(p => ({ d, p, s })))).filter(j => !existsSync(join(j.d, 'j', `${j.p}-s${j.s}.json`)))
if (jobs.length) console.log(`${jobs.length} jornadas de 90 dias para rodar, ${AT_ONCE} por vez`)
const failed: string[] = []
await Promise.all(Array.from({ length: AT_ONCE }, async () => {
  for (let j = jobs.shift(); j; j = jobs.shift()) {
    const { d, p, s } = j, log = openSync(join(d, 'j', `${p}-s${s}.txt`), 'w')
    const code = await new Promise(done => spawn(process.execPath, ['scripts/cerebro/simular.ts', p, join(d, 'j'), '90', s], { cwd: d, stdio: ['ignore', log, log] }).on('close', done))
    // Uma queda já invalida a comparação: para de começar jornadas e diz onde olhar.
    if (code !== 0) { failed.push(join(d, 'j', `${p}-s${s}.txt`)); jobs.length = 0 }
  }
}))
if (failed.length) { console.error(`Jornada caiu, sem resultado. Registro: ${failed.join(', ')}`); process.exit(1) }

type Snap = { day: string; writing: number; typed: number; coverage: number }
const read = (d: string, p: string, s: string) => (JSON.parse(readFileSync(join(d, 'j', `${p}-s${s}.json`), 'utf8')) as { lembra: Snap[] }).lembra
const longest = (d: string) => Math.max(...seeds.flatMap(s => PEOPLE.map(p => { const db = new DatabaseSync(join(d, 'j', `${p}-s${s}`, 'read90.sqlite'), { readOnly: true }), m = Number(db.prepare("SELECT max(activeMs)/60000.0 m FROM sessions WHERE kind='day'").get()!.m); db.close(); return m })))
const avg = (x: number[]) => x.reduce((n, y) => n + y, 0) / x.length
const MEASURES = [['writing', 'frases que passam'], ['typed', 'palavras certas ao escrever'], ['coverage', 'palavras entendidas ao ler']] as const
let up = false, down = false
console.log(`\nreferência ${version(a)}  nova ${version(b)}  ${PEOPLE.length} alunos, ${seeds.length} vezes cada\n`)
for (const [key, label] of MEASURES) for (const day of ['30', '90', '120']) {
  const of = (d: string) => PEOPLE.map(p => avg(seeds.map(s => read(d, p, s).find(x => x.day === day)![key])))
  const x = of(a), y = of(b), diff = y.map((v, i) => v - x[i]!), m = avg(diff), margin = T * Math.sqrt(diff.reduce((n, v) => n + (v - m) ** 2, 0) / (diff.length - 1) / diff.length)
  const say = m > margin && m >= 0.5 ? 'SUBIU' : m < -margin && m <= -0.5 ? 'PIOROU' : 'empatou'
  if (say === 'SUBIU') up = true
  if (say === 'PIOROU') down = true
  console.log(`${label.padEnd(28)} dia ${day.padEnd(4)} ${avg(x).toFixed(1).padStart(5)} -> ${avg(y).toFixed(1).padStart(5)}  ${(m >= 0 ? '+' : '') + m.toFixed(1)} (margem ${margin.toFixed(1)})  ${say}`)
}
const long = longest(b)
console.log(`${'maior treino'.padEnd(28)} ${longest(a).toFixed(0)} -> ${long.toFixed(0)} min (limite 110)`)
console.log(`\nRESULTADO: ${long > 110 ? 'BARRADA, passa de 110 min' : down ? 'PIOROU, não sai' : up ? 'SUBIU' : 'EMPATOU'}`)
