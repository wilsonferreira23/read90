// Pedido incompleto pelo caminho real: parecer guardado, tela, histórico, planilha, contestação e parecer tardio.
import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { createContent } from '../../src/content/index.ts'
import { RUBRIC_VERSION } from '../../src/domain/grading.ts'
import type { GradeRequest, Verdict } from '../../src/domain/types.ts'
import type { Feedback, SessionView } from '../../src/shared/api.ts'
import { resultsCsv } from '../../src/main/data/export.ts'
import { type Rig, rig } from '../fixtures/app.ts'
import { verdictFor } from '../fixtures/provider.ts'
import { begin, cmd, day, itemIn, must, play, step, tomorrow } from '../fixtures/student.ts'

const all = (r: Rig, sql: string, ...p: (string | number)[]) => r.app.ctx.db.prepare(sql).all(...p).map(x => ({ ...x })) as Record<string, string | number | null>[]
const item = (v: SessionView) => (v.screen as Extract<SessionView['screen'], { type: 'item' }>).item
const feedback = (v: SessionView): Feedback => { assert.equal(v.screen.type, 'feedback', v.screen.type); return (v.screen as Extract<SessionView['screen'], { type: 'feedback' }>).feedback }
const LETTER = "Hi, this is Ana from apartment 12. There is a leak in the kitchen and there isn't any hot water. The floor is wet."
const levels = { task: 3, clarity: 4, grammar: 4, vocabulary: 4, register: 4 }
/** A carta conta o problema e esquece o pedido. */
const omitted = (targetObserved: boolean, last: Verdict['factResults'][number]['result'] = 'missing') => (req: GradeRequest): Verdict => ({
  ...verdictFor(req, true), levels, targetObserved, feedbackPt: 'O problema está claro.',
  factResults: req.item.private.facts.map((f, i, x) => ({ id: f.id, result: i === x.length - 1 ? last : 'met' })),
})

/** Treino 2 com a carta do treino 31 no lugar da mensagem do dia; devolve a tela com a carta já respondida. */
async function answered(t: TestContext, o: { ai?: boolean; judge?: (req: GradeRequest) => Verdict } = {}) {
  const r = rig({ ai: o.ai ?? true })
  t.after(() => r.dispose())
  const letter = createContent().message!(31)!
  await day(r.app, r.clock)
  Object.assign(r.app.ctx.content, { message: () => letter })
  tomorrow(r.clock)
  let v = await play(r.app, r.clock, begin(r.app), { until: x => x.screen.type === 'item' && itemIn(r.app, x.screen.item.presentationId).id === letter.main.item.id })
  const pid = item(v).presentationId
  if (o.judge) r.provider.judge = o.judge
  v = await step(r.app, r.clock, v, { answer: () => ({ text: LETTER }) })
  while (v.screen.type === 'waiting') v = await step(r.app, r.clock, v)
  const aid = String(all(r, 'SELECT id FROM attempts WHERE presentationId=?', pid)[0]!.id)
  return { r, v, pid, aid }
}
const grade = (r: Rig, aid: string) => { const { status, score, pass, rubricVersion } = all(r, 'SELECT * FROM grades WHERE attemptId=? AND current=1', aid)[0]!; return { status, score, pass, rubricVersion } }
const entry = (r: Rig, v: SessionView, aid: string) => r.app.progress.getEvidence(v.sessionId)!.entries.find(e => e.attemptId === aid)!

for (const targetObserved of [true, false]) test(`carta sem o pedido, nota 91,25 e forma do dia ${targetObserved ? 'usada' : 'ausente'}: não passa e a tela diz o que falta`, async t => {
  const { r, v, aid } = await answered(t, { judge: omitted(targetObserved) })
  assert.deepEqual(grade(r, aid), { status: 'judged', score: 91.25, pass: 0, rubricVersion: RUBRIC_VERSION })
  const f = feedback(v)
  assert.deepEqual([f.verdict, f.title, f.next, f.points[0]?.advicePt], ['partial', 'Falta completar o pedido.', 'retry', 'Falta pedir uma solução ou uma resposta.'])
  const again = item(must(r.app.engine.nextItem(cmd(v))))
  assert.equal(again.focus?.[0]?.advicePt, 'Falta pedir uma solução ou uma resposta.', 'a reescrita leva o que faltou')
  const e = entry(r, v, aid)
  assert.deepEqual([e.verdict, e.score], ['partial', 91.25])
  assert.match(e.explanation!, /^Falta pedir uma solução ou uma resposta\./)
  const csv = resultsCsv([r.app.progress.getEvidence(v.sessionId)!], r.app.progress.getProgress().vocabulary, [])
  assert.match(csv, /Parcial,91\.25,Sem ajuda,não,Falta pedir uma solução ou uma resposta\./)
  assert.doesNotMatch(e.explanation!, /contrário|perdido/i)
})

test('dúvida que persiste sobre o pedido fica sem nota; contestação aceita passa e contestação recusada mantém a falta', async t => {
  const doubt = await answered(t, { judge: omitted(true, 'uncertain') })
  assert.deepEqual(grade(doubt.r, doubt.aid), { status: 'inconclusive', score: null, pass: null, rubricVersion: RUBRIC_VERSION })
  const { r, v, aid } = await answered(t, { judge: omitted(true) })
  const meta = { model: null, promptVersion: 'teste' }, req = { item: itemIn(r.app, String(all(r, 'SELECT presentationId p FROM attempts WHERE id=?', aid)[0]!.p)), attemptId: aid, text: LETTER, passageEn: null }
  r.provider.hold()
  must(r.app.engine.reviewGrade({ attemptId: aid }))
  r.app.engine.applyVerdict(aid, omitted(true)(req), 'dispute', meta)
  assert.equal(grade(r, aid).pass, 0)
  must(r.app.engine.reviewGrade({ attemptId: aid }))
  r.app.engine.applyVerdict(aid, omitted(true, 'met')(req), 'dispute', meta)
  r.app.engine.applyVerdict(aid, omitted(true)(req), 'dispute', meta)
  assert.deepEqual(grade(r, aid), { status: 'judged', score: 91.25, pass: 1, rubricVersion: RUBRIC_VERSION }, 'parecer repetido depois da revisão não vale')
  assert.equal(entry(r, v, aid).verdict, 'pass')
  r.provider.release()
})

test('parecer tardio usa a regra mostrada ao aluno: a antiga continua valendo para carta antiga, e a nota já dada não muda', async t => {
  for (const [rubric, pass] of [[RUBRIC_VERSION, 0], ['rubric-1', 1]] as const) {
    const { r, pid, aid } = await answered(t, { ai: false })
    assert.equal(grade(r, aid).status, 'pending')
    // Apresentação gravada por uma versão anterior do app não traz a regra.
    if (rubric === 'rubric-1') r.app.ctx.db.prepare("UPDATE presentations SET content=json_remove(content,'$.rubricVersion') WHERE id=?").run(pid)
    const verdict = omitted(true)({ item: itemIn(r.app, pid), attemptId: aid, text: LETTER, passageEn: null })
    r.app.engine.applyVerdict(aid, verdict, 'ai', { model: null, promptVersion: 'teste' })
    assert.deepEqual(grade(r, aid), { status: 'judged', score: 91.25, pass, rubricVersion: rubric })
    r.crash()
    assert.deepEqual(grade(r, aid), { status: 'judged', score: 91.25, pass, rubricVersion: rubric })
  }
})
