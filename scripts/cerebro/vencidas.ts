// Revisões de habilidade vencidas ao abrir cada treino, por mês. Refaz a agenda a partir de review_events e confere o final com a tabela cards.
// Uso: node scripts/cerebro/vencidas.ts <raiz com jornadas/> [semente]
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { recall, review } from '../../src/domain/scheduler.ts'
import { TEN } from './pessoas.ts'

const [root, seed = '0'] = process.argv.slice(2) as [string, string?]
for (const [who] of TEN) {
  if (!existsSync(join(root, 'jornadas', seed, `${who}.json`))) continue
  const db = new DatabaseSync(join(root, 'jornadas', seed, who, 'read90.sqlite'), { readOnly: true })
  const events = db.prepare("SELECT skillId||'|'||modality k, rating, originalAt at FROM review_events WHERE current=1 ORDER BY originalAt, rowid").all() as { k: string; rating: 'Good'; at: string }[]
  const starts = db.prepare("SELECT ordinal, startedAt at, completedAt fim, activeMs ms FROM sessions WHERE kind='day' ORDER BY startedAt").all() as { ordinal: number; at: string; fim: string; ms: number }[]
  const cards = new Map<string, { state: string; dueAt: number }>(), late = new Map<number, number>()
  let i = 0
  const until = (at: number) => { for (; i < events.length && Date.parse(events[i]!.at) < at; i++) { const e = events[i]!; cards.set(e.k, review(cards.get(e.k)?.state ?? null, e.rating, Date.parse(e.at))) } }
  for (const s of starts) { until(Date.parse(s.at)); late.set(s.ordinal, [...cards.values()].filter(c => c.dueAt <= Date.parse(s.at)).length) }
  // No fim do treino 90, mesmo instante do retrato do modelo: o que está vencido e o aluno ainda lembra.
  const end = Date.parse(starts.at(-1)!.fim); until(end + 1)
  const snap = JSON.parse(readFileSync(join(root, 'jornadas', seed, `${who}.json`), 'utf8')) as { lembra: { day: string; skills: string[] }[] }
  const known = new Set(snap.lembra.find(l => l.day === '90')!.skills)
  const over = [...cards].filter(([, c]) => c.dueAt <= end), rest = [...cards].filter(([, c]) => c.dueAt > end)
  const kept = (l: typeof over) => `${l.filter(([k]) => known.has(k.replace('|', '/'))).length} de ${l.length}`
  const acima110 = db.prepare("SELECT ordinal FROM sessions WHERE kind='day' AND activeMs > 6600000").all().map(r => r.ordinal)
  until(Infinity)
  const stored = db.prepare("SELECT skillId||'|'||modality k, state FROM cards").all() as { k: string; state: string }[]
  const wrong = stored.filter(c => cards.get(c.k)?.state !== c.state).length + Math.abs(stored.length - cards.size)
  const month = (m: number) => { const l = [...late].filter(([d]) => Math.ceil(d / 30) === m).map(x => x[1]); return Math.round(l.reduce((a, b) => a + b, 0) / l.length) }
  console.log(JSON.stringify({ pessoa: who, mes1: month(1), mes2: month(2), mes3: month(3), dia90: late.get(90), vencidasNoFimEAindaLembra: kept(over), vencidasAbaixoDe50: over.filter(([, c]) => recall(c.state, end) < 0.5).length, emDiaEAindaLembra: kept(rest), lembraNoTotal: known.size, cartoes: stored.length, treinosAcimaDe110: acima110, maiorDiaMin: Math.round(Math.max(...starts.map(s => s.ms)) / 6000) / 10, conferencia: wrong ? `${wrong} cartões diferem` : 'ok' }))
  db.close()
}
