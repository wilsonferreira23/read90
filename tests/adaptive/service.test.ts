import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'
import * as ref from '../../referencia/adaptacao.ts'
import { newCard } from '../../src/domain/scheduler.ts'
import type { Modality, Outcome } from '../../src/domain/types.ts'
import { createContent } from '../../src/content/index.ts'
import { catalogItem, DAY, EXAMS, T0, template, World } from './world.ts'

let w: World
beforeEach(() => { w = new World() })
afterEach(() => { assert.deepEqual(expectErrors ? [] : w.errors(), []); expectErrors = false; w.dispose() })
let expectErrors = false

const both: Modality[] = ['READ', 'WRITE']
const next = (s: string, modality: Modality = 'WRITE', leftSeconds = 3000) => w.adaptive.next({ sessionId: s, modality, leftSeconds })
const pairsTable = () => w.all('SELECT * FROM method_pairs ORDER BY id')
const assignments = () => w.all('SELECT * FROM method_assignments ORDER BY id')
const only = (modality: Modality) => { const f = w.methodPairs; w.methodPairs = (d, m, s) => m === modality ? f(d, m, s) : [] }
const decision = (modality: Modality = 'WRITE') => w.get<{ toState: string; untilOrdinal: number; reasons: string; summary: string; type: string; pB: number; fromState: string }>('SELECT * FROM method_decisions WHERE modality=? ORDER BY createdAt DESC, rowid DESC LIMIT 1', modality)!

test('AC61 sete primeiras sessões sem sorteio nem decisão', () => {
  for (let o = 1; o <= 7; o++) {
    const s = w.start(o)
    assert.equal(next(s), null)
    if (o < 4) w.answer(w.present(s, catalogItem('x' + o)), 'pass')
    w.finish(o)
  }
  assert.deepEqual([w.draws, w.asked, pairsTable().length, w.all('SELECT * FROM method_decisions').length], [0, 0, 0, 0])
  assert.equal(w.adaptive.knowledgeSignal('prog', 'past.negative', 'WRITE'), 'unknown')
  assert.equal(w.get('SELECT enabled, asked FROM adaptive_settings')!.enabled, 1)
  for (const s of w.adaptive.summary('prog')) assert.deepEqual([s.a, s.b, s.gapPoints, s.lift, s.secondsA, s.state], [{ hit: 0, n: 0 }, { hit: 0, n: 0 }, null, null, 0, 'baseline'])
})

test('AC64 par gravado antes de exibir; repetir a abertura ou reabrir o banco não sorteia de novo', () => {
  const s = w.start(8)
  assert.equal(w.draws, 4, 'dois sorteios por par, um par por modalidade')
  const saved = [pairsTable(), assignments()]
  const first = next(s)!
  w.adaptive.onSessionStart({ sessionId: s, programId: 'prog', ordinal: 8, track: 'normal', activeMinutes: 70 })
  w.reopen()
  w.adaptive.onSessionStart({ sessionId: s, programId: 'prog', ordinal: 8, track: 'normal', activeMinutes: 70 })
  assert.deepEqual([pairsTable(), assignments()], saved)
  assert.equal(w.draws, 4)
  assert.deepEqual(next(s), first)

  w.answer(w.show(s, first), 'pass')
  w.reopen()
  const second = next(s)!
  assert.notEqual(second.assignmentId, first.assignmentId)
  w.answer(w.show(s, second), 'miss')
  assert.equal(next(s), null)
  const [a, b] = w.all<{ arm: string; microTargetId: string; probability: number; shownOrder: number; content: string }>("SELECT * FROM method_assignments WHERE modality='WRITE' ORDER BY arm")
  assert.deepEqual([a!.arm, b!.arm, a!.probability, b!.probability], ['A', 'B', 0.5, 0.5])
  assert.notEqual(a!.microTargetId, b!.microTargetId)
  assert.deepEqual([JSON.parse(a!.content).item.id, JSON.parse(b!.content).item.id], [a!.microTargetId + '.a', b!.microTargetId + '.b'])
  assert.deepEqual([first, second].map(x => x.expose), [first, second].map(x => x.catalog.item.id.endsWith('.b')), 'só B expõe o modelo')
})

test('AC64 sorteio de alvo e de ordem são independentes e equilibrados', () => {
  const seen: Record<string, number> = {}
  for (let o = 8; o <= 75; o++) {
    if (EXAMS.includes(o)) continue
    w.start(o)
    w.finish(o)
  }
  for (const p of w.all<{ targetDraw: number; orderDraw: number; id: string }>('SELECT * FROM method_pairs')) {
    const arms = w.all<{ arm: string; shownOrder: number; microTargetId: string }>('SELECT * FROM method_assignments WHERE pairId=?', p.id)
    const alloc = ref.allocate(p.targetDraw, p.orderDraw)
    assert.equal(arms.find(a => a.microTargetId.endsWith('.1'))!.arm, alloc.firstTarget)
    assert.equal(arms.find(a => a.shownOrder === 1)!.arm, alloc.firstShown)
    const key = alloc.firstTarget + alloc.firstShown
    seen[key] = (seen[key] ?? 0) + 1
  }
  assert.equal(Object.keys(seen).length, 4)
  assert(Object.values(seen).every(n => n > 15), JSON.stringify(seen))
})

test('AC64 par incoerente é recusado e o treino segue normal', () => {
  const base = () => template('t', 'WRITE')
  const bad: Record<string, () => ReturnType<typeof base>> = {
    'mesmo microalvo': () => { const t = base(); t.second.microTarget = t.first.microTarget; return t },
    dificuldade: () => { const t = base(); t.second.difficulty = 3; return t },
    'duração acima de 20%': () => { const t = base(); t.second.a.seconds = 95; return t },
    'classe de tarefa': () => { const t = base(); t.second.a.item.kind = 'compose'; return t },
    'família do teste repetida': () => { const t = base(); t.first.probe.item.familyId = t.first.a.item.familyId; return t },
    'material de prova': () => { const t = base(); t.first.a.item.usage = 'assessment'; return t },
  }
  let o = 8
  for (const [why, make] of Object.entries(bad)) {
    w.methodPairs = (_d, m) => m === 'WRITE' ? [make()] : []
    const s = w.start(o++)
    assert.equal(next(s), null, why)
    w.finish(o - 1)
  }
  assert.equal(pairsTable().length, 0)
  w.methodPairs = (_d, m) => m === 'WRITE' ? [base()] : []
  w.start(15)
  assert.equal(pairsTable().length, 1)
  w.finish(15)
  w.start(16)
  assert.equal(pairsTable().length, 1, 'modelo e microalvo não se repetem no protocolo')
})

test('AC65 AC73 cota conjunta de 15%, sem experimento em prova, manutenção, reta final ou dia 90', () => {
  for (const o of [14, 30, 76, 89, 90]) { const s = w.start(o); assert.equal(next(s) ?? next(s, 'READ'), null, 'dia ' + o); w.finish(o) }
  assert.equal(pairsTable().length, 0)
  w.adaptive.onSessionStart({ sessionId: 's90', programId: 'prog', ordinal: 20, track: 'maintenance', activeMinutes: 20 })
  assert.equal(pairsTable().length, 0)

  w.methodPairs = (d, m) => [template(`${m}-${d}`, m, 'f1', 200)]
  const s = w.start(10)
  assert.equal(pairsTable().length, 1, '400 s cabem em 630; dois pares não')
  assert.equal(JSON.parse(decision().summary).capSeconds, 630)
  const m = w.get<{ modality: Modality }>('SELECT modality FROM method_pairs')!.modality
  const used = w.serve(s, both, () => 'pass')
  assert.equal(used.reduce((n, x) => n + x.catalog.seconds, 0), 400)
  w.finish(10)
  w.start(11)
  assert.notEqual(w.get<{ modality: Modality }>('SELECT modality FROM method_pairs WHERE ordinal=11')!.modality, m, 'vaga única alterna para a menos representada')
})

test('AC65 estouro registrado: resposta em curso é salva e nenhum outro item experimental começa', () => {
  only('WRITE')
  const s = w.start(8)
  w.answer(w.show(s, next(s)!), 'pass', { seconds: 620 })
  assert.equal(next(s), null)
  assert.equal(w.get("SELECT COUNT(*) n FROM method_assignments WHERE exposureAt IS NULL")!.n, 1, 'o lado perdido continua no denominador')
  assert.equal(next(s, 'WRITE', 3000), null)
  w.now += 20 * DAY
  const sum = w.adaptive.summary('prog').find(x => x.modality === 'WRITE')!
  assert.deepEqual([sum.coverage, sum.lost, sum.waiting], [{ hit: 0, n: 1 }, 1, 0])
})

test('AC65 testes prometidos vêm antes de pares novos e reservam a cota', () => {
  w.methodPairs = (d, m) => m === 'WRITE' ? [template(`w${d}`, m, 'f1', 200)] : []
  const s = w.start(8)
  w.serve(s, both, () => 'pass')
  w.finish(8)
  const s2 = w.start(16)
  assert.equal(pairsTable().length, 2, '120 s de testes + 400 s de par cabem')
  assert.deepEqual(w.serve(s2, both, () => 'pass').map(x => x.kind), ['probe', 'probe', 'pair', 'pair'])
  w.finish(16)
  w.methodPairs = (d, m) => m === 'WRITE' ? [template(`w${d}`, m, 'f1', 260)] : []
  const s3 = w.start(24)
  assert.equal(pairsTable().length, 2, '120 + 520 passam de 630: só os testes')
  assert.deepEqual(w.serve(s3, both, () => 'pass').map(x => x.kind), ['probe', 'probe'])
})

function onePair(ordinal = 8) {
  only('WRITE')
  const s = w.start(ordinal)
  const slots = w.serve(s, ['WRITE'], () => 'pass')
  w.finish(ordinal)
  w.methodPairs = () => []
  return { slots, exposed: w.all<{ exposureAt: string }>('SELECT exposureAt FROM method_assignments ORDER BY exposureAt').map(x => Date.parse(x.exposureAt)) }
}
test('AC66 verificação só dentro de 7 a 14 dias da prática de cada lado, sem antecipar o fechamento', () => {
  const { exposed } = onePair()
  const [a, b] = exposed as [number, number]
  const s = w.start(15, b + 7 * DAY - 1)
  assert.equal(next(s), null, 'um dos lados ainda não completou sete dias')
  w.finish(15)
  const s2 = w.start(16, b + 7 * DAY)
  assert.equal(next(s2)!.kind, 'probe')
  w.now = a + 14 * DAY
  assert.equal(next(s2)!.kind, 'probe')
  w.now = a + 14 * DAY + 1
  assert.equal(next(s2), null)
  w.now = b + 7 * DAY + 60_000
  assert.deepEqual(w.serve(s2, ['WRITE'], () => 'pass').map(x => x.kind), ['probe', 'probe'])
  const endedAt = Date.parse(w.get<{ endedAt: string }>('SELECT endedAt FROM method_pairs')!.endedAt)
  w.now = endedAt + 14 * DAY - 1
  assert.deepEqual(w.adaptive.summary('prog')[1]!.coverage, { hit: 0, n: 0 })
  assert.equal(w.adaptive.summary('prog')[1]!.waiting, 1)
  w.now++
  assert.deepEqual(w.adaptive.summary('prog')[1]!.coverage, { hit: 1, n: 1 })
})

test('AC66 contaminação: mesmo alvo, família do teste e colagem retiram o par e ficam na cobertura', () => {
  const cases: [string, (s: string, micro: string) => void, boolean][] = [
    ['treino extra do mesmo alvo', (s, micro) => w.answer(w.present(s, catalogItem('extra', { micro })), 'pass'), true],
    ['modelo do mesmo alvo na revisão', (s, micro) => w.answer(w.present(s, catalogItem('rev', { micro }), { slot: 'review', guided: true }), 'assisted'), true],
    ['família da verificação', (s, micro) => w.answer(w.present(s, catalogItem('fam', { family: micro + '.probe' })), 'pass'), true],
    ['revisão comum do mesmo alvo', (s, micro) => w.answer(w.present(s, catalogItem('rev2', { micro }), { slot: 'review' }), 'pass'), false],
    ['outro alvo da mesma habilidade', s => w.answer(w.present(s, catalogItem('outro')), 'pass'), false],
  ]
  for (const [why, act, dirty] of cases) {
    onePair()
    const micro = w.get<{ m: string }>("SELECT microTargetId m FROM method_assignments WHERE arm='B'")!.m
    act(w.start(9), micro)
    w.finish(9)
    assert.equal(w.get('SELECT COUNT(*) n FROM method_assignments WHERE contamination IS NOT NULL')!.n, Number(dirty), why)
    const s = w.start(16)
    assert.equal(next(s)?.kind ?? null, dirty ? null : 'probe', why)
    w.now += 20 * DAY
    const sum = w.adaptive.summary('prog')[1]!
    assert.deepEqual([sum.coverage.n, sum.invalid, sum.lost], dirty ? [1, 1, 0] : [1, 0, 1], why)
    assert.deepEqual(w.errors(), [])
    w.dispose()
    w = new World()
  }
  const probes = (o: Parameters<World['answer']>[2], outcome: Outcome = 'pass') => {
    onePair()
    const s = w.start(16)
    for (let i = 0; i < 2; i++) w.answer(w.show(s, next(s)!), outcome, i ? {} : o)
    w.now += 20 * DAY
    const c = w.adaptive.summary('prog')[1]!
    w.dispose()
    w = new World()
    return [c.coverage.hit, c.a.hit + c.b.hit]
  }
  assert.deepEqual(probes({ pasted: true }), [0, 0])
  assert.deepEqual(probes({ target: false }), [0, 0], 'contornar o alvo não é erro nem acerto')
  assert.deepEqual(probes({ kind: 'unknown' }, 'miss'), [1, 0], '“Ainda não sei” vale zero')
  assert.deepEqual(probes({}, 'assisted'), [1, 0], 'ajuda na verificação vale zero')
  assert.deepEqual(probes({}, 'pending'), [0, 0])
})

/** Jornada completa: pares diários, verificações a partir do oitavo dia, um fechamento de banco no meio. */
function journey(better: (arm: 'A' | 'B', pair: number, ordinal: number) => boolean, until = 90) {
  const log: { ordinal: number; state: string; reason: string }[] = []
  const kinds: { ordinal: number; kind: string; arm: string; modality: Modality }[] = []
  const born = new Map<string, number>()
  for (let o = 1; o <= until; o++) {
    const s = w.start(o)
    if (o >= 8) {
      const d = decision()
      const last = log.at(-1)
      if (last?.state !== d.toState) log.push({ ordinal: o, state: d.toState, reason: JSON.parse(d.reasons)[0] })
      compareWithReference(o)
    }
    const cap = o >= 8 ? JSON.parse(decision().summary).capSeconds as number : 0
    const slots = w.serve(s, both, (slot, arm, pair) => {
      if (slot.kind === 'pair') { born.set(slot.assignmentId, o); return 'pass' }
      if (slot.kind !== 'probe') return 'pass'
      const modality = slot.catalog.item.modality
      return modality === 'READ' ? pair % 2 ? 'pass' : 'miss' : better(arm, pair, born.get(slot.assignmentId)!) ? 'pass' : 'miss'
    })
    assert(slots.reduce((n, x) => n + x.catalog.seconds, 0) <= cap, `cota no dia ${o}`)
    for (const x of slots) kinds.push({ ordinal: o, kind: x.kind, arm: w.get<{ arm: string }>('SELECT arm FROM method_assignments WHERE id=?', x.assignmentId)!.arm, modality: x.catalog.item.modality })
    w.finish(o)
    if (o === 40) w.reopen()
  }
  return { log, kinds }
}
/** Refaz as contas com a referência a partir das tabelas cruas, sem passar pelo serviço. */
function compareWithReference(ordinal: number) {
  const rows = w.all<{ id: string; ordinal: number; endedAt: string; revision: number }>("SELECT * FROM method_pairs WHERE modality='WRITE' AND ordinal<?", ordinal).map((p): ref.Pair => {
    const arm = (x: 'A' | 'B'): ref.ArmTrial => {
      const a = w.get<Record<string, string>>('SELECT a.*, o.responseAt, o.result FROM method_assignments a LEFT JOIN method_outcomes o ON o.assignmentId=a.id AND o.horizon=\'main\' WHERE pairId=? AND arm=?', p.id, x)!
      return { skill: a.microTargetId!, family: a.familyId!, afterFamily: JSON.parse(a.probeContent!).item.familyId, at: Date.parse(a.exposureAt!), afterAt: a.responseAt ? Date.parse(a.responseAt) : null, outcome: a.result as ref.ArmTrial['outcome'] ?? null, clean: !a.contamination,
        seconds: w.get<{ n: number }>("SELECT COALESCE(SUM(activeMs),0)/1000.0 n FROM method_costs WHERE assignmentId=? AND segmentId NOT IN (SELECT 'seg-'||presentationId FROM method_outcomes WHERE horizon='day30')", a.id!)!.n }
    }
    return { id: p.id, revision: p.revision, mode: 'WRITE', protocol: 'x', ordinal: p.ordinal, endedAt: Date.parse(p.endedAt), validMatch: true, a: arm('A'), b: arm('B') }
  })
  const { weeks: _w, capSeconds: _c, policy: _p, ...mine } = JSON.parse(decision().summary)
  assert.deepEqual({ ...mine, protocol: 'x' }, JSON.parse(JSON.stringify(ref.compare(rows, 'WRITE', 'x', w.now))))
}

test('AC68 AC74 AC76 vantagem persistente: escolha contextual só com dados maduros, 80/20 nas vagas flexíveis e pares sempre 50/50', () => {
  const { log, kinds } = journey((arm, pair) => arm === 'B' || pair % 2 === 1)
  assert.deepEqual(log.map(x => x.state), ['trial', 'personalized'])
  assert(log[1]!.ordinal >= 43 && log[1]!.ordinal <= 47, `dia ${log[1]!.ordinal}`)
  const favored = kinds.filter(k => k.kind === 'favored')
  assert(favored.length > 15 && favored.every(k => k.modality === 'WRITE' && k.ordinal >= log[1]!.ordinal && !EXAMS.includes(k.ordinal)))
  assert.deepEqual(w.all('SELECT DISTINCT arm, round(probability,2) p FROM method_assignments WHERE origin=\'favored\' ORDER BY arm').map(x => x.p), [0.2, 0.8])
  const b = favored.filter(k => k.arm === 'B').length / favored.length
  assert(b > 0.6 && b < 0.97, `B em ${b}`)
  assert.equal(w.get("SELECT COUNT(*) n FROM method_assignments WHERE origin='pair' AND probability<>0.5")!.n, 0)
  assert(kinds.filter(k => k.ordinal > 75).every(k => k.kind !== 'pair'))
  assert(kinds.some(k => k.ordinal > 75 && k.kind === 'probe'))
  const [read, write] = w.adaptive.summary('prog')
  assert.equal(read!.state, 'trial')
  assert.match(write!.line, /^Na escrita, você resolveu \d+ de \d+ situações após reconstruir frases/)
  assert(write!.lift! > 0 && write!.gapPoints! >= 10)
  const evidence = w.adaptive.decisionEvidence(write!.decisionId!)!
  assert.equal(evidence.situations.length, 2)
  assert.match(evidence.reasons.join(' '), /de 7 a 14 dias depois: \d+ de \d+ após .+; \d+ de \d+ após /)
  assert.doesNotMatch(JSON.stringify(evidence), /SOLUCAO/)
})
test('AC76 empate: nunca há preferência', () => {
  const { log, kinds } = journey((_arm, pair) => pair % 2 === 1)
  assert.deepEqual(log.map(x => x.state), ['trial'])
  assert(!kinds.some(k => k.kind === 'favored'))
})
test('AC70 AC76 piora após adoção: suspende, guarda sete ordinais e não reativa com dados desfavoráveis', () => {
  const { log, kinds } = journey((arm, pair, born) => arm === 'A' ? pair % 2 === 1 : born < 45)
  assert.deepEqual(log.slice(0, 3).map(x => x.state), ['trial', 'personalized', 'cooldown'])
  assert(['lost-evidence', 'harm'].includes(log[2]!.reason))
  const from = log[2]!.ordinal
  const stop = w.get<{ untilOrdinal: number; ordinal: number; fromState: string }>("SELECT * FROM method_decisions WHERE modality='WRITE' AND toState='cooldown' ORDER BY rowid LIMIT 1")!
  assert.equal(stop.untilOrdinal, stop.ordinal + 7)
  assert(!kinds.some(k => k.modality === 'WRITE' && k.ordinal > from && k.ordinal <= from + 7 && (k.kind === 'pair' || k.kind === 'favored')))
  assert.notEqual(log.at(-1)!.state, 'personalized')
  assert.match(w.adaptive.summary('prog')[1]!.line, /Voltamos ao formato anterior/)
})

test('AC70 AC72 desligar e religar preserva histórico, sorteios e bloqueio; revisão antiga é recusada', () => {
  journey((arm, pair, born) => arm === 'A' ? pair % 2 === 1 : born < 45, 66)
  assert.equal(decision().toState, 'cooldown')
  const until = decision().untilOrdinal
  const saved = [pairsTable(), assignments(), w.all('SELECT * FROM method_outcomes ORDER BY id')]
  assert.deepEqual(w.adaptive.setEnabled(false, 9), { ok: false, errorCode: 'STALE_REVISION', retryable: true, message: 'Esta preferência mudou em outro momento. Confira e tente de novo.', current: { enabled: true, revision: 1 } })
  assert.deepEqual(w.adaptive.setEnabled(false, 1), { ok: true, data: { revision: 2 } })
  assert.deepEqual([decision().toState, decision().untilOrdinal], ['baseline', until])
  const s = w.start(67)
  assert.equal(next(s) ?? next(s, 'READ'), null, 'nem testes prometidos com a opção desligada')
  assert.equal(w.adaptive.summary('prog')[1]!.state, 'baseline')
  w.reopen()
  assert.deepEqual(w.adaptive.setEnabled(true, 2), { ok: true, data: { revision: 3 } })
  assert.equal(decision().toState, 'cooldown')
  assert.deepEqual([pairsTable(), assignments(), w.all('SELECT * FROM method_outcomes ORDER BY id')], saved)
  assert.equal(w.get('SELECT asked, pausedAt FROM adaptive_settings')!.asked, 1)
})

test('AC72 jornada antiga sem a camada: nada é ligado nem inventado sem escolha', () => {
  w.insert('sessions', { id: 'old', programId: 'prog', kind: 'day', ordinal: 11, track: 'normal', status: 'COMPLETED', budgetMs: 1, timezone: 'UTC', startedAt: '2026-01-02T00:00:00.000Z', startLocalDate: '2026-01-02', completedAt: '2026-01-02T01:00:00.000Z', localCompletionDate: '2026-01-02' })
  const s = w.start(12)
  assert.deepEqual([next(s), pairsTable().length, w.draws], [null, 0, 0])
  assert.deepEqual(w.get('SELECT enabled, asked FROM adaptive_settings'), { enabled: 0, asked: 0 })
  assert.equal(w.adaptive.setEnabled(true, 1).ok, true)
  w.finish(12)
  assert(next(w.start(13)))
})

test('AC71 AC24 parecer tardio, repetido, fora de ordem e contestado contam uma vez', () => {
  onePair()
  const s = w.start(16)
  const ids = [0, 1].map(() => { const id = w.show(s, next(s)!); w.answer(id, 'pending'); return id })
  const at = w.now
  w.finish(16)
  w.now += 20 * DAY
  const cover = () => w.adaptive.summary('prog')[1]!
  assert.deepEqual([cover().coverage, cover().lost], [{ hit: 0, n: 1 }, 1], 'pendente não é zero')
  for (const id of ids.toReversed()) w.answer(id, 'pass', { revision: 2, respondedAt: at, seconds: 0 })
  assert.deepEqual([cover().coverage.hit, cover().a.hit, cover().b.hit], [1, 1, 1])
  const before = w.all('SELECT * FROM method_outcomes ORDER BY id')
  w.adaptive.onOutcome({ presentationId: ids[0]!, gradeRevision: 2, outcome: 'miss', targetObserved: false, respondedAt: at })
  w.adaptive.onOutcome({ presentationId: ids[0]!, gradeRevision: 1, outcome: 'pending', targetObserved: null, respondedAt: at })
  assert.deepEqual(w.all('SELECT * FROM method_outcomes ORDER BY id'), before)

  w.start(37, w.now)
  w.adaptive.onDispute('a-' + ids[0])
  assert.equal(cover().coverage.hit, 0)
  assert.deepEqual([decision().toState, decision().type, decision().untilOrdinal], ['cooldown', 'dispute', 44])
  assert.equal(w.get('SELECT bktEligible e FROM diagnostic_observations WHERE presentationId=? AND current=1', ids[0]!)!.e, 0)
  w.adaptive.onDispute('a-' + ids[0])
  w.finish(37)
  w.start(39, w.now + DAY)
  assert.deepEqual([decision().toState, decision().untilOrdinal], ['cooldown', 44], 'o mesmo episódio não adia o fim')
  w.answer(ids[0]!, 'miss', { revision: 3, respondedAt: at, seconds: 0 })
  assert.deepEqual([cover().coverage.hit, cover().a.hit + cover().b.hit], [1, 1])
  assert.equal(w.get('SELECT COUNT(*) n FROM diagnostic_observations WHERE presentationId=? AND current=1', ids[0]!)!.n, 1)
})

test('AC62 conhecimento: só primeira tentativa construída, sem ajuda, com alvo observado; leitura não promove escrita', () => {
  const s = w.start(9)
  const eligible = () => w.get<{ n: number }>('SELECT COUNT(*) n FROM diagnostic_observations WHERE bktEligible=1 AND current=1')!.n
  const no = (id: string, outcome: Outcome, o: Parameters<World['answer']>[2] = {}, c = catalogItem(id), p: Parameters<World['present']>[2] = {}) => { w.answer(w.present(s, c, p), outcome, o); assert.equal(eligible(), 0, id) }
  no('colagem', 'pass', { pasted: true })
  no('ajuda', 'assisted', { assistance: 'H1' })
  no('modelo', 'assisted', {}, undefined, { guided: true })
  no('fechada', 'pass', {}, catalogItem('fechada', { options: ['a', 'b'] }))
  no('contornou', 'pass', { target: false })
  no('ambíguo', 'pass', { target: null })
  no('desistência', 'miss', { kind: 'unknown' })
  no('pendente', 'pending')
  no('falha', 'invalid')
  no('prova', 'pass', {}, undefined, { usage: 'assessment' })
  for (let i = 0; i < 4; i++) w.answer(w.present(s, catalogItem('r' + i, { modality: 'READ' })), 'pass')
  assert.equal(w.adaptive.knowledgeSignal('prog', 'past.negative', 'READ'), 'probe')
  assert.equal(w.adaptive.knowledgeSignal('prog', 'past.negative', 'WRITE'), 'unknown')
  for (let i = 0; i < 4; i++) w.answer(w.present(s, catalogItem('w' + i)), 'miss')
  assert.equal(w.adaptive.knowledgeSignal('prog', 'past.negative', 'WRITE'), 'repair')
  const last = w.get<{ bktPrior: number; bktAfter: number }>("SELECT * FROM diagnostic_observations WHERE modality='WRITE' AND bktEligible=1 ORDER BY eventAt DESC LIMIT 1")!
  assert(last.bktPrior > 0 && last.bktAfter < 0.4)
})

test('AC63 memória: dois blocos de 30 abaixo da previsão e cartão devido liberam uma vaga', () => {
  const s = w.start(15)
  for (let i = 0; i < 60; i++) w.answer(w.present(s, catalogItem('m' + i), { slot: 'review', preRecall: 0.9 }), i % 5 ? 'pass' : 'miss')
  assert.equal(w.adaptive.extraReview('prog', 'WRITE'), 0, 'sem cartão devido')
  w.insert('cards', { programId: 'prog', skillId: 'past.negative', modality: 'WRITE', state: newCard(T0).state, dueAt: new Date(T0).toISOString(), schedulerVersion: 'x' })
  assert.equal(w.adaptive.extraReview('prog', 'WRITE'), 0, 'a semana em curso não muda no meio')
  w.finish(15)
  w.start(22)
  assert.equal(w.adaptive.extraReview('prog', 'WRITE'), 1)
  assert.equal(w.adaptive.extraReview('prog', 'READ'), 0)
  assert.equal(w.get('SELECT COUNT(*) n FROM diagnostic_observations WHERE memoryEligible=1')!.n, 60)
  assert.equal(w.adaptive.setEnabled(false, 1).ok, true)
  assert.equal(w.adaptive.extraReview('prog', 'WRITE'), 0)
})

test('AC75 trinta dias: 27 a 33, denominador próprio, sem tocar no resultado principal nem no tempo', () => {
  const { exposed } = onePair()
  const s = w.start(16)
  w.serve(s, ['WRITE'], () => 'miss')
  w.finish(16)
  const main = () => { const { a, b, secondsA, secondsB, coverage } = w.adaptive.summary('prog')[1]!; return { a, b, secondsA, secondsB, coverage } }
  const early = w.start(34, exposed[0]! + 27 * DAY - 1)
  assert.equal(next(early)?.kind ?? null, null)
  w.finish(34)
  const before = main()
  const s2 = w.start(36, exposed[1]! + 27 * DAY)
  assert.deepEqual(w.serve(s2, ['WRITE'], () => 'pass').map(x => x.kind), ['probe30', 'probe30'])
  assert.deepEqual(main(), before)
  assert.deepEqual(w.adaptive.summary('prog')[1]!.day30, { a: { hit: 1, n: 1 }, b: { hit: 1, n: 1 } })
})

test('AC72 falha da camada opcional desfaz só o que ela gravou e mantém o treino padrão', () => {
  w.methodPairs = () => { throw new Error('conteúdo indisponível') }
  const s = w.start(8)
  assert.equal(next(s), null)
  assert.equal(w.all('SELECT * FROM method_decisions').length, 0)
  assert.equal(w.errors().length, 1)
  assert.equal(w.get('SELECT status FROM sessions WHERE id=?', s)!.status, 'ACTIVE')
  expectErrors = true
})

test('AC64 AC67 pares do acervo real passam nos critérios e cada faixa comporta a amostra mínima', () => {
  const { methodPairs } = createContent()
  w.methodPairs = methodPairs
  for (let o = 1; o <= 90; o++) { w.serve(w.start(o), both, () => 'pass'); w.finish(o) }
  for (const p of w.all<{ protocolId: string; n: number }>('SELECT protocolId, COUNT(*) n FROM method_pairs GROUP BY protocolId')) assert(p.n >= 20, `${p.protocolId}: ${p.n}`)
  assert.equal(w.get('SELECT COUNT(DISTINCT protocolId) n FROM method_pairs')!.n, 4)
})
