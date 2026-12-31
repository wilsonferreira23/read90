// Partes de critérios de aceite que nenhum outro teste cobria, no engine real com SQLite em arquivo.
import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import type { SessionView } from '../../src/shared/api.ts'
import { type Rig, rig } from '../fixtures/app.ts'
import { spend } from '../fixtures/clock.ts'
import { begin, cmd, day, must, play, right, tomorrow } from '../fixtures/student.ts'

const open = (t: TestContext): Rig => { const r = rig(); t.after(() => r.dispose()); return r }
const count = (r: Rig, sql: string) => (r.app.ctx.db.prepare(sql).get() as { n: number }).n
const itemOf = (v: SessionView) => { assert.equal(v.screen.type, 'item'); return (v.screen as Extract<SessionView['screen'], { type: 'item' }>).item }

test('AC40 prova interrompida termina com correção pendente, avisa no resumo e em Hoje e não inventa média', async t => {
  const r = open(t)
  // Texto livre fora da chave: sem o Claude, só um avaliador poderia decidir.
  const free = { answer: (i: { modality: string }, v: SessionView) => ({ text: i.modality === 'WRITE' ? 'My answer uses other words here' : right(r.app, itemOf(v)) }) }
  let v = await play(r.app, r.clock, begin(r.app), { ...free, until: x => x.screen.type === 'item' && x.screen.item.position?.index === 6 })
  must(r.app.engine.pause({ ...cmd(v), reason: 'exit' }))
  r.crash()
  tomorrow(r.clock)
  v = await play(r.app, r.clock, begin(r.app), free)
  assert.equal(v.screen.type, 'summary', JSON.stringify(v.screen))
  const { summary } = v.screen as Extract<SessionView['screen'], { type: 'summary' }>
  const waiting = count(r, "SELECT COUNT(*) n FROM grades g JOIN attempts a ON a.id=g.attemptId JOIN presentations p ON p.id=a.presentationId WHERE g.current=1 AND g.status='pending' AND p.usage='assessment'")
  assert.ok(waiting > 0, 'a prova precisa ter resposta pendente')
  assert.equal(summary.provisional, true)
  assert.ok(summary.pendingCount >= waiting)
  const today = must(r.app.engine.getToday())
  assert.deepEqual([today.completed, today.state], [1, 'planned'])
  assert.match(today.notice!, /correções de texto aguardando conexão/)
  const write = r.app.progress.getProgress().assessments.find(a => a.modality === 'WRITE')!
  assert.equal(write.score, null)
  assert.ok(write.judged < write.total)
  assert.equal(count(r, 'SELECT COUNT(*) n FROM sessions'), 1)
})

test('AC45 orçamento esgotado sem leitura guarda o saldo; na volta, só o faltante', async t => {
  const r = open(t)
  await day(r.app, r.clock)
  tomorrow(r.clock)
  let v = await day(r.app, r.clock, { answer: (i, x) => i.modality === 'READ' ? { text: '', unknown: true } : { text: right(r.app, itemOf(x)) } })
  assert.equal(v.screen.type, 'paused')
  assert.match((v.screen as { reason: string }).reason, /uma leitura/)
  assert.equal(must(r.app.engine.getToday()).completed, 1, 'nenhuma conquista sem leitura')
  assert.equal(count(r, 'SELECT COUNT(*) n FROM summaries'), 1)
  tomorrow(r.clock)
  const n = count(r, 'SELECT COUNT(*) n FROM presentations')
  v = await play(r.app, r.clock, begin(r.app))
  assert.equal(v.screen.type, 'summary')
  assert.ok(count(r, 'SELECT COUNT(*) n FROM presentations') - n <= 2, 'só o que faltava')
  assert.equal(must(r.app.engine.getToday()).completed, 2)
})

test('AC12 teto do treino com resposta em digitação: avisa o que falta, e Retomar volta na hora à questão e ao rascunho', async t => {
  const r = open(t)
  await day(r.app, r.clock)
  tomorrow(r.clock)
  let v = await play(r.app, r.clock, begin(r.app), { until: x => x.screen.type === 'item' && x.screen.item.mode === 'answer' && x.screen.item.responseLocale === 'en-US' && !x.screen.item.options.length && x.activeMs > 10 * 60_000 })
  const item = itemOf(v)
  must(r.app.engine.saveDraft({ presentationId: item.presentationId, text: 'Yesterday I wen', draftRevision: item.draftRevision }))
  r.app.ctx.db.prepare('UPDATE activity_segments SET activeMs=activeMs+? WHERE rowid=(SELECT max(rowid) FROM activity_segments)').run(109 * 60_000 - v.activeMs)
  r.app.ctx.db.prepare('UPDATE sessions SET activeMs=? WHERE id=?').run(109 * 60_000, v.sessionId)
  spend(r.app, r.clock, 90_000, v.sessionId)
  v = must(r.app.engine.getSession({ sessionId: v.sessionId }))
  assert.ok(v.screen.type === 'paused')
  assert.match(v.screen.reason, /ainda falta uma resposta escrita/)
  v = must(r.app.engine.resume(cmd(v)))
  const back = itemOf(v)
  assert.deepEqual([back.presentationId, back.draft], [item.presentationId, 'Yesterday I wen'])
  spend(r.app, r.clock, 90_000, v.sessionId)
  v = await play(r.app, r.clock, must(r.app.engine.getSession({ sessionId: v.sessionId })))
  assert.equal(v.screen.type, 'summary')
  assert.equal(must(r.app.engine.getToday()).completed, 2)
})

test('AC43 manutenção em dia de prova deixa a prova intacta e nenhum cartão se perde', async t => {
  const r = open(t)
  for (let i = 0; i < 6; i++) { await day(r.app, r.clock); tomorrow(r.clock) }
  const cards = () => r.app.ctx.db.prepare('SELECT skillId, modality FROM cards ORDER BY 1, 2').all().map(c => Object.values(c).join(' '))
  const before = cards(), exams = count(r, 'SELECT COUNT(*) n FROM assessments')
  const today = must(r.app.engine.getToday())
  assert.equal(today.ordinal, 7)
  await play(r.app, r.clock, must(r.app.engine.startOrResume({ programId: today.programId, ordinal: 7, kind: 'maintenance' })))
  assert.equal(count(r, 'SELECT COUNT(*) n FROM assessments'), exams)
  assert.deepEqual(before.filter(c => !cards().includes(c)), [])
  tomorrow(r.clock)
  assert.equal(must(r.app.engine.getToday()).ordinal, 7)
  const v = begin(r.app)
  assert.equal(itemOf(v).assessment, true)
  assert.deepEqual(itemOf(v).position, { index: 1, total: 12 })
})
