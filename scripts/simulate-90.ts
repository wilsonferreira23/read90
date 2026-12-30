// Quatro jornadas sintéticas de 90 treinos, cada uma num processo. Verifica o software, não a eficácia pedagógica.
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { createContent } from '../src/content/index.ts'
import { journey, type JourneyName, LABELS, NAMES, type Report } from '../tests/adaptive/journeys.ts'

export type Outcome = { journey: JourneyName; report: Report | null; error: string | null }

/** Roda uma jornada em processo próprio, com banco temporário apagado no fim. */
export function run(name: JourneyName, days: number, seed = 90): Promise<Outcome> {
  const dir = mkdtempSync(join(process.env.TMPDIR ?? tmpdir(), `simulacao-${name}-`))
  return new Promise(resolve => {
    const child = spawn(process.execPath, [import.meta.filename, '--jornada', name, '--dias', String(days), '--semente', String(seed), '--pasta', dir], { stdio: ['ignore', 'pipe', 'pipe'] })
    let out = '', err = ''
    child.stdout.on('data', d => { out += d })
    child.stderr.on('data', d => { err += d })
    child.on('close', code => {
      rmSync(dir, { recursive: true, force: true })
      resolve({ journey: name, report: code === 0 ? JSON.parse(out) as Report : null, error: code === 0 ? null : err.trim().slice(-1500) || `processo encerrado (${code})` })
    })
  })
}

/** Quantos dias seguidos, desde o primeiro, já têm conteúdo. O 90 é só avaliação. */
export function available(): number {
  const content = createContent()
  let n = 0
  while (n < 89 && content.practice(n + 1, 'x').length) n++
  return n === 89 ? 90 : n
}

function print({ journey: name, report: r, error }: Outcome): void {
  console.log(`\n${LABELS[name]}`)
  if (!r) return console.log(`  Interrompida: ${error}`)
  console.log(`  ${r.days} treinos, de ${r.from} a ${r.to}, em ${r.seconds} s`)
  for (const c of r.checks) {
    console.log(`  ${c.ok ? 'ok   ' : 'FALHA'} ${c.name}: ${c.measured}`)
    for (const p of c.problems) console.log(`          ${p}`)
  }
  for (const [track, l] of Map.groupBy(r.offers, x => x.track)) {
    const at = (k: 'session' | 'minutes') => { const v = l.map(x => x[k]).sort((a, b) => a - b); return `${v[Math.floor(v.length / 2)]} min (${v[0]} a ${v.at(-1)})` }
    console.log(`  leitura oferecida, ${track}: ${at('minutes')} depois de treino de ${at('session')}, em ${l.length} dias, ${l.filter(x => !x.minutes).length} sem oferta`)
  }
  for (const step of new Set(r.steps.map(x => x.step))) console.log(`  tempo ${step}: ${r.steps.filter(x => x.step === step).map(x => `dia ${x.day} ${x.median} ms (p95 ${x.p95}, máx. ${x.max}, CPU ${x.cpu})`).join(' · ')}`)
  console.log(`  ${Object.entries(r.counts).map(([k, v]) => `${k}: ${v}`).join(' · ')}`)
}

async function main(): Promise<void> {
  const { values: o } = parseArgs({ options: { jornada: { type: 'string' }, dias: { type: 'string' }, semente: { type: 'string', default: '90' }, processos: { type: 'string', default: '4' }, pasta: { type: 'string' } } })
  const seed = Number(o.semente)
  if (o.pasta) {
    process.stdout.write(JSON.stringify(await journey(o.jornada as JourneyName, { dir: o.pasta, days: Number(o.dias), seed })))
    return
  }
  const ready = available(), days = Number(o.dias ?? 90)
  if (days > ready) {
    console.error(`Falta conteúdo a partir do dia ${ready + 1}. A simulação não pula nem inventa dias. Para o trecho pronto: npm run simulate:90 -- --dias ${ready}`)
    process.exitCode = 1
    return
  }
  const started = performance.now()
  const names = NAMES.filter(n => !o.jornada || n === o.jornada), results: Outcome[] = []
  let next = 0
  await Promise.all(Array.from({ length: Number(o.processos) }, async () => {
    for (let i = next++; i < names.length; i = next++) results[i] = await run(names[i]!, days, seed)
  }))
  console.log('Simulação sintética: verifica o software, não a eficácia pedagógica.')
  results.forEach(print)
  const failed = results.filter(r => !r.report || r.report.checks.some(c => !c.ok)).length
  console.log(`\n${results.length - failed} de ${results.length} jornadas sem falha, em ${Math.round((performance.now() - started) / 1000)} s.`)
  // Só a execução completa vira evidência.
  if (days === 90 && results.length === NAMES.length) {
    const file = join(import.meta.dirname, '../docs/evidencias/simulacao-90.json')
    mkdirSync(join(file, '..'), { recursive: true })
    writeFileSync(file, JSON.stringify({ aviso: 'Simulação sintética. Verifica o software, não a eficácia pedagógica. Nenhum dado é de um aluno real e nenhuma chamada foi feita ao Claude.', geradoEm: new Date().toISOString(), node: process.version, semente: seed, jornadas: results }, null, 2) + '\n')
    console.log('Evidência: docs/evidencias/simulacao-90.json')
  }
  if (failed) process.exitCode = 1
}
if (import.meta.main) await main()
