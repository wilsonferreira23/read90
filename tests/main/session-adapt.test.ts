// Dificuldade, domínio, hipóteses de erro e o dia 17, sobre evidências gravadas pelo caminho de correção.
import assert from 'node:assert/strict'
import { fakeVocab } from '../fixtures/vocab.ts'
import { test, type TestContext } from 'node:test'
import type { Item, Modality } from '../../src/domain/types.ts'
import { unknownScore } from '../../src/domain/grading.ts'
import { createGrades, localVerdict } from '../../src/main/session/grades.ts'
import { createStore, type Attempt } from '../../src/main/session/store.ts'
import { type Rig, rig } from '../fixtures/app.ts'
import { day17 } from '../fixtures/day17.ts'
import { begin, day, must, play, tomorrow } from '../fixtures/student.ts'

const DAY = 86_400_000
const PASS = { score: 100, pass: true, targetObserved: true, critical: false }
type Try = { skill?: string; mode?: Modality; family: string; outcome: 'pass' | 'miss' | 'pending'; slot?: string; options?: string[] }

/** Banco real com respostas independentes gravadas uma a uma. */
function lab(t: TestContext) {
  const r: Rig = rig()
  t.after(() => r.dispose())
  const v = begin(r.app)
  const st = createStore(r.app.ctx), grades = createGrades(st, r.app.adaptive)
  const programId = st.program()!.id
  let n = 100
  const add = ({ skill = 'past.regular', mode = 'WRITE', family, outcome, slot = 'focus', options = [] }: Try) => {
    r.clock.advance(60_000)
    const at = new Date(r.clock.now()).toISOString(), id = `p${++n}`
    const item: Item = {
      version: '1', id: `i${n}`, day: 1, usage: 'practice', familyId: family, skillId: skill, modality: mode, difficulty: 1, kind: 'translate',
      public: { instructionPt: `Pedido ${n}`, passageEn: null, stimulus: null, responseLocale: 'en-US', options }, private: { rubric: 'directed', target: 'x', examples: ['x'], facts: [], exhaustive: false, hints: [], criticalErrors: [] },
    }
    st.insert('presentations', { id, sessionId: v.sessionId, seq: n, itemId: item.id, itemVersion: '1', content: JSON.stringify({ item }), contentHash: id, origin: 'local', slot, skillId: skill, modality: mode, familyId: family, difficulty: 1, usage: 'practice', assistance: 'H0', hintsShown: 0, guided: 0, state: 'OPEN', selectionReason: 'teste', presentedAt: at })
    st.insert('attempts', { id: `a${n}`, presentationId: id, attemptNo: 1, submissionId: `s${n}`, text: 'x', kind: 'answer', assistanceAtSubmit: 'H0', pasted: 0, hesitated: 0, spentMs: 0, submittedAt: at, payloadHash: id })
    const a: Attempt = st.attempts(id)[0]!
    const score = outcome === 'pending' ? null : outcome === 'pass' ? PASS : unknownScore()
    grades.record(a, st.presentation(id)!, { status: score ? 'judged' : 'pending', source: 'local', score, verdict: localVerdict(item, a.id, score) })
  }
  return { r, st, programId, add }
}

test('AC19 8/8 sobe, 5/8 mantém e 3/8 desce a dificuldade gravada', t => {
  for (const [hits, expected] of [[8, 3], [5, 2], [3, 1]] as const) {
    const { st, programId, add } = lab(t)
    assert.equal(st.difficulty(programId, 'WRITE', 2), 2)
    for (let i = 0; i < 8; i++) add({ family: `f${i}`, outcome: i < 8 - hits ? 'miss' : 'pass', slot: i === 7 ? 'transfer' : 'focus' })
    assert.equal(st.difficulty(programId, 'WRITE', 2), expected, `${hits}/8`)
    assert.equal(st.difficulty(programId, 'WRITE', 2), expected, 'as mesmas oito respostas não contam duas vezes')
    assert.equal(st.difficulty(programId, 'READ', 2), 2)
  }
})

test('AC20 independência pede 24 horas e contexto novo; retenção pede sete dias', t => {
  const { r, st, programId, add } = lab(t)
  const state = () => st.skillStatus(programId).find(x => x.skillId === 'past.regular' && x.modality === 'WRITE')!.state
  add({ family: 'a', outcome: 'pass' }); add({ family: 'b', outcome: 'pass' }); add({ family: 'c', outcome: 'pass' })
  assert.ok(!['independent', 'retained'].includes(state()), 'tudo no mesmo dia')
  r.clock.advance(DAY)
  add({ family: 'd', outcome: 'pass' })
  assert.equal(state(), 'independent')
  r.clock.advance(7 * DAY)
  assert.equal(state(), 'independent', 'só o tempo passar não prova retenção')
  add({ family: 'e', outcome: 'pass' })
  assert.equal(state(), 'retained')
})

test('AC46 hipótese de erro percorre reconhecimento, transformação e contexto novo; pendente não muda nada', t => {
  const { st, add } = lab(t)
  const now = () => st.get<{ count: number; decision: string }>("SELECT count, decision FROM diagnostic_probes WHERE skillId='past.regular' AND modality='WRITE'")
  const expect = (count: number, decision: string) => assert.deepEqual({ ...now() }, { count, decision })
  add({ family: 'a', outcome: 'miss' }); expect(1, 'probe')
  add({ family: 'b', outcome: 'miss' }); expect(2, 'probe')
  add({ family: 'c', outcome: 'miss', mode: 'READ' }); expect(2, 'contrast_meaning')
  add({ family: 'd', outcome: 'pass', mode: 'READ' }); expect(2, 'teach_structure')
  add({ family: 'e', outcome: 'pass' }); expect(2, 'probe')
  add({ family: 'f', outcome: 'pending', slot: 'transfer' }); expect(2, 'probe')
  add({ family: 'g', outcome: 'miss', slot: 'transfer' }); expect(3, 'vary_context')
  add({ family: 'h', outcome: 'pass', slot: 'transfer' }); expect(3, 'delayed_check')
})

test('AC10 fila de revisões acumulada na ausência não estoura a carga nem se perde', async t => {
  const r = rig()
  t.after(() => r.dispose())
  for (let i = 0; i < 9; i++) { await day(r.app, r.clock); tomorrow(r.clock) }
  const { db } = r.app.ctx
  const due = () => (db.prepare('SELECT COUNT(*) n FROM cards WHERE dueAt<=?').get(new Date(r.clock.now()).toISOString()) as { n: number }).n
  tomorrow(r.clock, 30)
  const before = due(), today = must(r.app.engine.getToday())
  assert.ok(before > 10)
  assert.equal(today.ordinal, 10)
  assert.ok(today.activeMinutes <= 95)
  assert.ok(today.blocks.find(b => b.kind === 'review')!.minutes <= 30)
  const v = await play(r.app, r.clock, begin(r.app))
  assert.equal(v.screen.type, 'summary')
  const reviewed = (db.prepare("SELECT COUNT(DISTINCT skillId||modality) n FROM presentations WHERE sessionId=? AND slot='review'").get(v.sessionId) as { n: number }).n
  assert.ok(reviewed > 0)
  assert.ok(due() >= before - (db.prepare('SELECT COUNT(DISTINCT skillId||modality) n FROM presentations WHERE sessionId=?').get(v.sessionId) as { n: number }).n, 'o que não coube continua vencido')
})

test('dia 17 pelo caminho real reproduz a tela de referência', async t => {
  const { rig: r, today } = await day17()
  t.after(() => r.dispose())
  assert.equal(today.profileName, 'Wilson')
  assert.deepEqual([today.state, today.ordinal, today.completed, today.track], ['planned', 17, 16, 'intensive'])
  assert.equal(today.focusLine, 'Hoje você vai praticar verbos no passado.')
  assert.deepEqual(today.blocks.map(b => [b.title, b.minutes]), [['Revisão', 15], ['Leitura e interpretação', 35], ['Escrita e correção', 45]])
  assert.equal(today.durationLabel, '1h45 com pausas')
  assert.equal(today.ctaLabel, 'Iniciar treino')
  assert.equal((await day(r.app, r.clock)).screen.type, 'summary')
})

test('dia 17 com palavras: mesma duração, revisão inteira e leitura e escrita cedendo por igual', async t => {
  const { rig: r, today } = await day17(fakeVocab())
  t.after(() => r.dispose())
  assert.deepEqual([today.ordinal, today.track, today.activeMinutes, today.durationLabel], [17, 'intensive', 95, '1h45 com pausas'])
  const [review, read, write] = today.blocks.map(b => b.minutes) as [number, number, number]
  const words = review - 15
  assert.equal(today.blocks[0]!.title, 'Palavras e revisão')
  assert.ok(words > 0 && words <= 10, String(words))
  assert.deepEqual([read, write], [35 - Math.floor(words / 2), 45 - Math.ceil(words / 2)])
  const v = await day(r.app, r.clock)
  assert.deepEqual([v.screen.type, v.budgetMs], ['summary', 95 * 60_000])
})
