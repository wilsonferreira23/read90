// Medidas do laboratório (docs/evidencias/cerebro/LABORATORIO.md), fixadas antes dos resultados. Lê o banco e o resumo de cada jornada.
// Uso: node scripts/cerebro/medir.ts <raiz A> [raiz B]   raiz = cópia do projeto com jornadas/<semente>/<pessoa>/read90.sqlite e jornadas/<semente>/<pessoa>.json
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { TEN, WEAK } from './pessoas.ts'

type Row = Record<string, number>
const FREE = "p.modality='WRITE' AND p.usage='practice' AND json_array_length(json_extract(p.content,'$.item.public.options'))=0 AND json_extract(p.content,'$.item.kind') IN ('compose','transfer')"
const count = (s: string) => s.split(/\s+/).filter(Boolean).length
const mean = (l: number[]) => l.length ? l.reduce((a, b) => a + b, 0) / l.length : NaN
const DAY = 86_400_000
/** Cognatos que só a 2.3 treina e o modelo acha que ninguém percebe sozinho. Fora da conta nas duas versões, porque um brasileiro já entende boa parte sem treino. */
const NEW = new Set(JSON.parse(readFileSync(join(import.meta.dirname, 'cognatos-novos.json'), 'utf8')) as string[])
/** Habilidades de escrita que nenhum dos quatro primeiros alunos da base lembrava no dia 90. Lista fixada antes da 2.3. */
const LOST = new Set('make.mistake make.appointment get.prepare get.change report.next take.care have.obligation make.sure do.well have.experience get.understand clarify.symptom support.resolution get.relate get.remove sources.contrast review.detail revise.precision client.followup'.split(' ').map(s => `${s}/WRITE`))

function measure(root: string, seed: string, who: string): Row | null {
  const file = join(root, 'jornadas', seed, `${who}.json`)
  if (!existsSync(file)) return null
  const j = JSON.parse(readFileSync(file, 'utf8')) as { datas: { h: number }; lembra: { day: string; rec: string[]; prod: string[]; skills: string[]; coverage: number }[] }
  const db = new DatabaseSync(join(root, 'jornadas', seed, who, 'read90.sqlite'), { readOnly: true })
  const at = (d: string) => j.lembra.find(x => x.day === d)!
  const out: Row = {}
  for (const d of ['30', '60', '90', '120']) out[`reconhece d${d}`] = at(d).rec.length
  for (const d of ['30', '60', '90', '120']) out[`escreve d${d}`] = at(d).prod.length
  for (const d of ['90', '120']) {
    const w = at(d).skills.filter(s => s.endsWith('/WRITE'))
    out[`habilidades de escrita d${d}`] = w.length
    out[`das 19 d${d}`] = w.filter(s => LOST.has(s)).length
  }
  for (const d of ['90', '120']) out[`reconhece sem cognatos novos d${d}`] = at(d).rec.filter(u => !NEW.has(u)).length
  out['habilidades pedidas em escrita'] = (db.prepare("SELECT count(DISTINCT p.skillId) n FROM presentations p JOIN sessions s ON s.id=p.sessionId WHERE p.modality='WRITE' AND p.usage='practice' AND s.kind='day'").get() as { n: number }).n
  out['horas até o treino 90'] = j.datas.h
  out['reconhecidas novas por hora'] = (at('90').rec.length - at('0').rec.length) / j.datas.h
  out['novas sem cognatos novos por hora'] = (at('90').rec.filter(u => !NEW.has(u)).length - at('0').rec.filter(u => !NEW.has(u)).length) / j.datas.h
  out['escritas por hora'] = at('90').prod.length / j.datas.h
  out['texto comum d90 %'] = at('90').coverage * 0.92
  out['texto comum d120 %'] = at('120').coverage * 0.92
  const all = db.prepare(`SELECT s.ordinal day, p.activeMs ms, p.skillId||p.modality skill, p.slot, p.usage, (${FREE}) free, p.id,
    json_extract(p.content,'$.item.private.examples[0]') key, json_extract(p.content,'$.item.public.passageEn') passage
    FROM presentations p JOIN sessions s ON s.id=p.sessionId WHERE s.kind='day' ORDER BY p.rowid`).all() as { day: number; ms: number; skill: string; slot: string; usage: string; free: number; id: string; key: string; passage: string | null; outcome?: string }[]
  const first = new Map((db.prepare('SELECT presentationId id, outcome FROM evidence WHERE current=1 AND firstTry=1').all() as { id: string; outcome: string }[]).map(e => [e.id, e.outcome]))
  for (const p of all) p.outcome = first.get(p.id)
  const words = db.prepare('SELECT wordId, step, correct, at FROM vocab_events ORDER BY rowid').all() as { wordId: string; step: string; correct: number | null; at: string }[]
  const streak = new Map<string, number>(), easy = new Map<string, boolean>()
  for (const p of all) {
    if (p.usage !== 'practice' || !p.outcome) continue
    easy.set(p.id, (streak.get(p.skill) ?? 0) >= 3)
    if (p.outcome === 'pass') streak.set(p.skill, (streak.get(p.skill) ?? 0) + 1)
    else if (p.outcome !== 'invalid') streak.set(p.skill, 0)
  }
  for (const m of [1, 2, 3]) {
    const month = all.filter(p => Math.ceil(p.day / 30) === m && p.usage === 'practice'), free = month.filter(p => p.free), passages = month.filter(p => p.passage)
    out[`livre m${m} tarefas`] = free.length
    out[`livre m${m} min`] = free.reduce((a, p) => a + p.ms, 0) / 60_000
    out[`livre m${m} palavras/tarefa`] = mean(free.map(p => count(p.key)))
    out[`texto lido m${m} palavras`] = mean(passages.map(p => count(p.passage!)))
  }
  const last = all.filter(p => p.day > 60 && easy.has(p.id))
  out['fáceis demais m3 %'] = 100 * mean(last.map(p => Number(easy.get(p.id))))
  for (const [slot, name] of [['probe', 'habilidade após 7 d %'], ['probe30', 'habilidade após 30 d %']] as const) out[name] = 100 * mean(all.filter(p => p.slot === slot && p.outcome && p.outcome !== 'invalid').map(p => Number(p.outcome === 'pass')))
  const seen = new Map<string, number>(), gaps: Record<'7' | '30', number[]> = { 7: [], 30: [] }
  for (const w of words) {
    const now = Date.parse(w.at), days = (now - (seen.get(w.wordId) ?? now)) / DAY
    if (w.correct !== null && days >= 6.5) gaps[days >= 29.5 ? '30' : '7'].push(w.correct)
    seen.set(w.wordId, now)
  }
  out['palavra após 7 a 29 d %'] = 100 * mean(gaps[7])
  out['palavra após 30 d %'] = 100 * mean(gaps[30])
  out['leitura no treino min/dia'] = all.filter(p => p.skill.endsWith('READ')).reduce((a, p) => a + p.ms, 0) / 60_000 / new Set(all.map(p => p.day)).size
  out['escrita no treino min/dia'] = all.filter(p => p.skill.endsWith('WRITE')).reduce((a, p) => a + p.ms, 0) / 60_000 / new Set(all.map(p => p.day)).size
  out['leitura extra min/dia'] = (db.prepare("SELECT coalesce(sum(activeMs),0)/60000.0 m FROM readings").get() as { m: number }).m / new Set(all.map(p => p.day)).size
  out['minutos por dia'] = (db.prepare("SELECT avg(activeMs)/60000.0 m FROM sessions WHERE kind='day'").get() as { m: number }).m
  db.close()
  return out
}

const roots = process.argv.slice(2)
if (!roots.length) throw new Error('uso: node scripts/cerebro/medir.ts <raiz A> [raiz B]')
const table: Record<string, Record<string, number>> = {}
const put = (k: string, col: string, v: number) => { (table[k] ??= {})[col] = Math.round(v * 10) / 10 }
for (const seed of ['0', '1']) {
  // Só pessoas que têm a jornada em todas as raízes: comparação pareada.
  const who = TEN.map(([n]) => n).filter(n => roots.every(r => existsSync(join(r, 'jornadas', seed, `${n}.json`))))
  if (!who.length) continue
  console.log(`semente ${seed}: ${who.length} pessoas (${who.filter(n => WEAK.includes(n)).length} fracas)`)
  roots.forEach((r, i) => {
    const rows = who.map(n => ({ n, m: measure(r, seed, n)! }))
    for (const k of Object.keys(rows[0]!.m)) for (const [label, set] of [['todos', rows], ['fracos', rows.filter(x => WEAK.includes(x.n))]] as const) {
      put(k, `s${seed} ${label} ${'AB'[i]}`, mean(set.map(x => x.m[k]!).filter(v => !Number.isNaN(v))))
    }
    if (process.env.PESSOAS) for (const { n, m } of rows) console.log(r.split('/').at(-1), seed, n, JSON.stringify(m, (_, v: unknown) => typeof v === 'number' ? Math.round(v * 10) / 10 : v))
  })
}
console.table(table)
