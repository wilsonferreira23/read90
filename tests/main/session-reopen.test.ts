// Voltar ao que ficou aberto: correção interrompida, revisão curta e reteste pausados, e questão relatada na medição.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { PublicItem, SessionView } from '../../src/shared/api.ts'
import { type Rig, rig } from '../fixtures/app.ts'
import { begin, cmd, day, itemIn, must, play, submit, tomorrow } from '../fixtures/student.ts'

const TEXT = 'Yesterday I walked to the old market.'
const open = (x: SessionView) => x.screen.type === 'item' && x.screen.item.mode === 'answer' && !x.screen.item.assessment && x.screen.item.kind === 'compose' && !x.screen.item.options.length
const resume = (r: Rig) => { const t = must(r.app.engine.getToday()); return must(r.app.engine.startOrResume({ programId: t.programId, ordinal: t.ordinal })) }
const jobs = (r: Rig) => r.app.ctx.db.prepare("SELECT status, lastErrorCode code FROM jobs WHERE type='grade' ORDER BY rowid DESC LIMIT 1").all().map(j => ({ ...j }))
const sent = (r: Rig) => r.provider.calls.filter(c => c.type === 'grade').length
const turns = async () => { for (let i = 0; i < 20; i++) await new Promise(done => { setImmediate(done) }) }
/** Treino parado em “Corrigindo sua resposta”, com o envio em curso. */
async function correcting(): Promise<{ r: Rig; v: SessionView }> {
  const r = rig({ ai: true })
  let v = await play(r.app, r.clock, begin(r.app), { until: open })
  assert.ok(open(v))
  r.provider.hold()
  v = must(submit(r.app, v, { text: TEXT }))
  assert.equal(v.screen.type, 'waiting')
  await turns()
  return { r, v }
}
/** Resposta guardada na tela, o treino segue, e o pedido da pessoa traz a nota sem envio extra. */
async function recovers(r: Rig, v: SessionView): Promise<void> {
  assert.equal(v.screen.type, 'feedback')
  assert.equal(v.screen.type === 'feedback' && v.screen.feedback.verdict, 'pending')
  const before = sent(r)
  await turns()
  assert.equal(sent(r), before, 'nada volta a ser enviado sozinho')
  assert.equal(r.app.ai.pending().length, 1)
  assert.notEqual(must(r.app.engine.nextItem(cmd(v))).screen.type, 'waiting')
  r.app.ai.retry(r.app.ai.pending()[0]!.jobId)
  await turns()
  assert.equal(sent(r), before + 1)
  assert.equal(r.app.ai.pending().length, 0)
}

test('fechar o app durante a correção: ao retomar, a resposta aparece guardada e o treino segue', async t => {
  const { r } = await correcting()
  t.after(() => r.dispose())
  r.app.close()
  r.provider.release()
  r.crash()
  assert.deepEqual(jobs(r), [{ status: 'failed', code: 'cancelled' }])
  await recovers(r, resume(r))
})
test('perfil que a versão anterior já deixou preso em “Corrigindo sua resposta” se solta ao retomar', async t => {
  const { r, v } = await correcting()
  t.after(() => r.dispose())
  must(r.app.engine.pause({ ...cmd(v), reason: 'user' }))
  // O que a 2.11 gravava ao fechar: trabalho interrompido, tela de espera.
  const state = r.app.ctx.db.prepare('SELECT state FROM sessions WHERE id=?').get(v.sessionId) as { state: string }
  r.app.close()
  r.provider.release()
  r.crash()
  r.app.ctx.db.prepare('UPDATE sessions SET state=? WHERE id=?').run(state.state, v.sessionId)
  await recovers(r, resume(r))
})
test('modo local durante a correção e conta religada: a resposta fica guardada, sem reenvio sozinho', async t => {
  const { r, v } = await correcting()
  t.after(() => r.dispose())
  must(r.app.engine.pause({ ...cmd(v), reason: 'user' }))
  await r.app.ai.configure({ mode: 'local' })
  r.provider.release()
  await r.app.ai.configure({ mode: 'subscription', consent: true })
  await recovers(r, resume(r))
})
test('salvar e sair durante a correção: ela continua, e a volta mostra a nota', async t => {
  const { r, v } = await correcting()
  t.after(() => r.dispose())
  must(r.app.engine.pause({ ...cmd(v), reason: 'user' }))
  assert.equal(resume(r).screen.type, 'waiting', 'o envio ainda está em curso')
  r.provider.release()
  await turns()
  const now = must(r.app.engine.getSession({ sessionId: v.sessionId }))
  assert.equal(now.screen.type === 'feedback' && now.screen.feedback.verdict !== 'pending', true)
})

test('revisão curta interrompida volta pelo botão de Hoje', async t => {
  const r = rig()
  t.after(() => r.dispose())
  await day(r.app, r.clock)
  tomorrow(r.clock)
  const today = must(r.app.engine.getToday())
  const v = must(r.app.engine.startOrResume({ programId: today.programId, ordinal: today.ordinal, kind: 'maintenance' }))
  must(r.app.engine.pause({ ...cmd(v), reason: 'user' }))
  assert.match(must(r.app.engine.getToday()).ctaLabel, /^Retomar revisão/)
  const back = resume(r)
  assert.deepEqual([back.sessionId, back.track, back.status], [v.sessionId, 'maintenance', 'ACTIVE'])
})

test('questão relatada na medição da semana: vem a seguinte, sem repetir e sem outra forma no mesmo dia', async t => {
  const r = rig()
  t.after(() => r.dispose())
  await day(r.app, r.clock)
  tomorrow(r.clock)
  const isCheck = (v: SessionView) => v.screen.type === 'item' && v.screen.item.check === true
  const item = (v: SessionView) => (v.screen as { item: PublicItem }).item
  let v = await play(r.app, r.clock, begin(r.app), { until: isCheck })
  assert.ok(isCheck(v))
  const id = () => itemIn(r.app, item(v).presentationId).id, seen = new Map([[item(v).presentationId, id()]])
  v = must(r.app.engine.reportItem({ ...cmd(v), presentationId: item(v).presentationId, reason: 'x' }))
  v = await play(r.app, r.clock, v, { onView: x => { if (isCheck(x)) seen.set(item(x).presentationId, itemIn(r.app, item(x).presentationId).id) } })
  const form = r.app.ctx.content.check!(1, 2).map(c => c.item.id)
  assert.deepEqual([...seen.values()], form)
  // Uma semana depois vem a forma seguinte.
  tomorrow(r.clock, 7)
  v = await play(r.app, r.clock, v.screen.type === 'summary' ? begin(r.app) : v, { until: isCheck })
  assert.equal(id(), r.app.ctx.content.check!(2, 3)[0]!.item.id)
})
