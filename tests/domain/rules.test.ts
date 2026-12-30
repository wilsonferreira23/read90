import assert from 'node:assert/strict'
import { test } from 'node:test'
import { breakPoints, budgetFor, EXAM_DAYS, trackFor } from '../../src/domain/budget.ts'
import { addDays, daysBetween, localDate } from '../../src/domain/calendar.ts'
import { speedMedian, readingIsValid, weeklyPair } from '../../src/domain/metrics.ts'
import type { SpeedObservation, WeeklyCandidate } from '../../src/domain/metrics.ts'
import { buildPlan } from '../../src/domain/plan.ts'
import type { PlanInput } from '../../src/domain/plan.ts'
import { newCard, ratingFor, recall, replay, review } from '../../src/domain/scheduler.ts'
import type { ReviewEvent } from '../../src/domain/scheduler.ts'
import { chooseNext, nextDifficulty } from '../../src/domain/select.ts'
import type { Candidate, NextContext } from '../../src/domain/select.ts'
import { seeded } from './random.ts'

const DAY = 86_400_000
const T0 = Date.parse('2026-01-05T12:00:00Z')

test('AC11 data local segue o fuso, inclusive em meia-noite e horário de verão', () => {
  assert.equal(localDate(Date.parse('2026-03-10T02:59:59Z'), 'America/Sao_Paulo'), '2026-03-09')
  assert.equal(localDate(Date.parse('2026-03-10T03:00:00Z'), 'America/Sao_Paulo'), '2026-03-10')
  assert.equal(localDate(Date.parse('2026-03-10T03:00:00Z'), 'Asia/Tokyo'), '2026-03-10')
  assert.equal(daysBetween('2026-03-07', '2026-03-09'), 2)
  assert.equal(daysBetween('2026-12-31', '2027-01-01'), 1)
  assert.equal(addDays('2026-12-15', 30), '2027-01-14')
  assert.throws(() => localDate(0, 'Marte/Base'))
})
test('AC12 orçamentos do §4.3, sem passar de 110 ativos e 10 de pausa', () => {
  assert.deepEqual(Array.from({ length: 90 }, (_, i) => i + 1).filter(o => !['normal', 'intensive'].includes(trackFor(o, 9))), EXAM_DAYS)
  assert.deepEqual([trackFor(2, 1), trackFor(4, 2), trackFor(1, 5), trackFor(30, 0), trackFor(45, 0), trackFor(90, 0)], ['normal', 'intensive', 'diagnostic', 'milestone', 'intermediate', 'final'])
  for (const t of ['normal', 'intensive', 'diagnostic', 'intermediate', 'milestone', 'final', 'maintenance', 'followup'] as const) {
    const b = budgetFor(t)
    assert(b.active <= 110 && b.pause <= 10)
  }
  assert.deepEqual(breakPoints('normal'), [35 * 60_000])
  assert.deepEqual(breakPoints('intensive'), [1_900_000, 3_800_000])
  assert.deepEqual(breakPoints('maintenance'), [])
})

test('AC17 FSRS: vetores fixos', () => {
  const steps = (['Good', 'Good', 'Again', 'Hard', 'Easy'] as const).reduce<{ state: string; dueAt: number }[]>((out, rating) => {
    const last = out.at(-1)
    return [...out, review(last?.state ?? null, rating, last?.dueAt ?? T0)]
  }, [])
  assert.deepEqual(steps.map(s => (s.dueAt - T0) / DAY), [3, 17, 19, 23, 36])
  const last = JSON.parse(steps.at(-1)!.state)
  assert.deepEqual([last.stability, last.difficulty, last.reps, last.lapses], [12.50276436, 7.65589596, 5, 1])
  assert.equal(recall(newCard(T0).state, T0), 0)
  const first = review(null, 'Good', T0)
  assert.equal(recall(first.state, T0), 1)
  assert(recall(first.state, first.dueAt) > 0.85 && recall(first.state, first.dueAt) < 0.92)
  assert(first.dueAt - T0 >= DAY, 'nenhum passo curto dentro da sessão')
})
test('AC17 AC27 replay: ordem de chegada invertida e evento repetido dão o mesmo cartão', () => {
  const r = seeded(17)
  const events: ReviewEvent[] = r.list(12, i => ({ id: 'e' + i, rating: r.pick(['Again', 'Hard', 'Good', 'Easy'] as const), at: T0 + i * 3 * DAY + r.int(DAY) }))
  const straight = events.reduce<{ state: string; dueAt: number } | null>((c, e) => review(c?.state ?? null, e.rating, e.at), null)
  assert.deepEqual(replay(events), straight)
  assert.deepEqual(replay([...events].reverse()), straight)
  assert.deepEqual(replay([...events, ...events.slice(3, 7)]), straight)
  assert.equal(replay([]), null)
  const changed = events.map(e => e.id === 'e4' ? { ...e, rating: 'Again' as const } : e.id === 'e5' ? { ...e, rating: 'Good' as const } : e)
  assert.notDeepEqual(replay(changed), straight)
})
test('AC17 evento do agendador por evidência', () => {
  const base = { outcome: 'pass' as const, assisted: false, hesitated: false, easy: false, transfer: false, priorIndependent: 0 }
  assert.equal(ratingFor(base), 'Good')
  assert.equal(ratingFor({ ...base, hesitated: true }), 'Hard')
  assert.equal(ratingFor({ ...base, assisted: true }), 'Hard')
  assert.equal(ratingFor({ ...base, outcome: 'assisted' }), 'Again')
  assert.equal(ratingFor({ ...base, outcome: 'miss' }), 'Again')
  assert.equal(ratingFor({ ...base, easy: true, transfer: true, priorIndependent: 2 }), 'Easy')
  assert.equal(ratingFor({ ...base, transfer: true, priorIndependent: 5 }), 'Good')
  for (const outcome of ['pending', 'invalid'] as const) assert.equal(ratingFor({ ...base, outcome }), null)
  assert.equal(ratingFor({ ...base, targetObserved: false }), null, 'alternativa válida não agenda')
})

const cand = (id: string, over: Partial<Candidate> = {}): Candidate => ({ id, source: 'practice', slot: 'core', mode: 'WRITE', ready: true, seconds: 60, due: 0, lastSeen: 0, misses: 0, family: 'f-' + id, skill: 's', ...over })
const ctx: NextContext = { now: 10, left: 600, mode: 'WRITE', block: 'training', cycle: 0, previous: '', focus: 's' }
test('AC18 AC37 seleção: ciclo de quatro vagas, preenchimento e motivo auditável', () => {
  const pool = [cand('n', { slot: 'new' }), cand('t', { slot: 'transfer' }), cand('c'), cand('r', { slot: 'repair', misses: 2 }), cand('v', { slot: 'review' }), cand('prova', { source: 'assessment', slot: 'repair', due: -99 })]
  assert.deepEqual([0, 1, 2, 3, 4].map(cycle => chooseNext(pool, { ...ctx, cycle })!.item.id), ['r', 'c', 't', 'n', 'r'])
  assert.equal(chooseNext(pool, { ...ctx, block: 'review' })!.item.id, 'v')
  assert.equal(chooseNext(pool, { ...ctx, urgentTransfer: true })!.item.id, 't')
  assert.equal(chooseNext([cand('c'), cand('n', { slot: 'new' })], { ...ctx, cycle: 3, allowNew: false })!.item.id, 'c')
  const first = chooseNext(pool, ctx)!
  assert.match(first.reason, /reparo.*2 falhas/)
  assert.deepEqual(first.excluded, [{ id: 'prova', why: 'material reservado' }])
  assert.equal(chooseNext([cand('a', { family: 'x' })], { ...ctx, previous: 'x' }), null)
  assert.equal(chooseNext([cand('longo', { seconds: 700 })], ctx), null)
})
test('AC18 seleção: varia formato após três iguais, respeita 40% por família e registra a exceção', () => {
  const same = cand('a', { kind: 'translate' }), other = cand('b', { kind: 'compose', lastSeen: 5 })
  const tired = { ...ctx, cycle: 1, recentKinds: ['translate', 'translate', 'translate'] as const }
  assert.equal(chooseNext([same, other], tired)!.item.id, 'b')
  const only = chooseNext([same], tired)!
  assert.equal(only.item.id, 'a')
  assert(only.exception)
  assert.equal(chooseNext([same, other], { ...ctx, cycle: 1, cappedFamilies: ['f-a'] })!.item.id, 'b')
})
test('AC62 sinal de conhecimento só desempata', () => {
  const signal = (s: string) => s === 'fraca' ? 'repair' as const : 'ordinary' as const
  assert.equal(chooseNext([cand('a', { skill: 'x' }), cand('b', { skill: 'fraca' })], { ...ctx, signal })!.item.id, 'b')
  assert.equal(chooseNext([cand('a', { skill: 'x', misses: 1 }), cand('b', { skill: 'fraca' })], { ...ctx, signal })!.item.id, 'a')
})
test('AC19 dificuldade: 8/8 sobe, 5/8 mantém, 3/8 desce', () => {
  const run = (hits: number, transfer = true) => Array.from({ length: 8 }, (_, i) => ({ pass: i < hits, transfer: transfer && i === 0 }))
  assert.equal(nextDifficulty(2, run(8)), 3)
  assert.equal(nextDifficulty(2, run(8, false)), 2, 'sem transferência não sobe')
  assert.equal(nextDifficulty(2, run(5)), 2)
  assert.equal(nextDifficulty(2, run(3)), 1)
  assert.equal(nextDifficulty(2, run(8).slice(1)), 2, 'sete oportunidades não bastam')
  assert.equal(nextDifficulty(2, run(8), 3), 2, 'espera quatro itens após o último ajuste')
  assert.deepEqual([nextDifficulty(5, run(8)), nextDifficulty(1, run(0))], [5, 1])
})

const skill = (id: string, prerequisites: string[] = []) => ({ id, day: 1, goal: 'g', pattern: 'p', label: id, family: 'f', sense: null, difficulty: 1, prerequisites })
const plan = (over: Partial<PlanInput> = {}) => buildPlan({
  ordinal: 17, track: 'intensive', seed: 'x', curriculumVersion: 'c1', now: T0, recent: { hit: 0, n: 0 }, status: [],
  day: { ordinal: 17, type: 'T', goal: 'Praticar verbos no passado', context: '', production: '', transfer: '', skillId: 'went' }, skills: [skill('did'), skill('went', ['did'])], ...over,
})
const due = (n: number) => Array.from({ length: n }, (_, i) => ({ skillId: 'did', modality: i % 2 ? 'READ' as const : 'WRITE' as const, state: 'practice' as const, misses: 0, dueAt: T0 - i }))
test('AC10 plano reproduzível: blocos do dia 17, redistribuição e fila sem estourar o teto', () => {
  const p = plan({ status: due(10) })
  assert.deepEqual(p.blocks.map(b => [b.kind, b.minutes]), [['review', 15], ['read', 35], ['write', 45]])
  assert.deepEqual(p, plan({ status: due(10) }))
  assert.notEqual(p.hash, plan({ status: due(10), seed: 'y' }).hash)
  for (const n of [0, 3, 10, 40]) for (const track of ['normal', 'intensive'] as const) {
    const { blocks, limits } = plan({ status: due(n), track })
    assert.equal(blocks.reduce((s, b) => s + b.minutes, 0), budgetFor(track).active)
    assert(blocks.every(b => b.minutes > 0) && (blocks.find(b => b.kind === 'review')?.minutes ?? 0) <= 30)
    if (n === 40) assert.equal(limits.newTargets, 0)
  }
  assert.deepEqual(plan().secondary, [{ skillId: 'did', label: 'did', why: 'prerequisite' }])
  assert.equal(plan({ ordinal: 1, track: 'diagnostic' }).limits.newTargets, 4)
  assert.equal(plan({ track: 'final', ordinal: 90 }).blocks[0]!.kind, 'core')
})

const answer = (id: string, over: Partial<WeeklyCandidate> = {}): WeeklyCandidate => ({
  attemptId: id, at: T0, date: '2026-01-05', modality: 'WRITE', skillId: 's', goal: 'g', kind: 'compose', difficulty: 1, familyId: 'f' + id, assistance: 'H0', prompt: 'p', answer: 'I went home', pass: false, ...over,
})
test('AC59 par semanal: só respostas equivalentes, de fontes e datas diferentes', () => {
  const after = answer('b', { at: T0 + 5 * DAY, date: '2026-01-10', pass: true })
  const pair = weeklyPair([after, answer('a')])!
  assert.deepEqual([pair.before.attemptId, pair.after.attemptId], ['a', 'b'])
  assert.match(pair.difference, /segunda cumpre/)
  for (const bad of [{ familyId: 'fa' }, { assistance: 'H1' as const }, { kind: 'translate' }, { modality: 'READ' as const }, { date: '2026-01-05' }, { answer: ' ' }]) assert.equal(weeklyPair([answer('a'), { ...after, ...bad }]), null)
  assert.equal(weeklyPair([]), null)
})
test('AC60 velocidade: detalhe crítico errado e ajuda ficam fora; mediana só com três comparáveis', () => {
  assert.equal(readingIsValid({ reopened: false, assisted: false, correct: 3, criticalCorrect: true }), true)
  for (const bad of [{ criticalCorrect: false }, { correct: 2 }, { reopened: true }, { assisted: true }]) assert.equal(readingIsValid({ reopened: false, assisted: false, correct: 4, criticalCorrect: true, ...bad }), false)
  const obs = (i: number, over: Partial<SpeedObservation> = {}): SpeedObservation => ({ at: T0 + i, modality: 'READ', words: 100, activeMs: 60_000 * (i + 1), band: 1, genre: 'aviso', valid: true, ...over })
  assert.deepEqual(speedMedian([obs(0), obs(1)], 'READ'), { median: null, n: 2 })
  assert.deepEqual(speedMedian([obs(0), obs(1), obs(3)], 'READ'), { median: 50, n: 3 })
  assert.equal(speedMedian([obs(0, { valid: false }), obs(1), obs(3)], 'READ').median, null)
  assert.equal(speedMedian([obs(0, { words: 79 }), obs(1), obs(3)], 'READ').median, null)
  assert.equal(speedMedian([obs(0, { genre: 'manual' }), obs(1), obs(3)], 'READ').median, null)
  assert.deepEqual(speedMedian([], 'WRITE'), { median: null, n: 0 })
})
