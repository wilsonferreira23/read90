// Conteúdo do dia esgotado antes do tempo: o treino encerra e o registro diz a verdade (PRD §4.4).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createVocab } from '../../src/content/vocab/index.ts'
import type { SessionView } from '../../src/shared/api.ts'
import { type Rig, rig } from '../fixtures/app.ts'
import { begin, cmd, day, must, play, right, step, submit, tomorrow } from '../fixtures/student.ts'

const all = (r: Rig, sql: string, ...p: string[]) => r.app.ctx.db.prepare(sql).all(...p).map(x => ({ ...x })) as Record<string, string | number | null>[]
/** Um segundo por tela, do começo ao fim. */
async function rush(r: Rig, v: SessionView): Promise<SessionView> {
  for (let i = 0; i < 3000 && v.screen.type !== 'summary' && v.screen.type !== 'paused'; i++) {
    r.clock.advance(1000)
    const s = v.screen
    v = s.type === 'item' && s.item.mode !== 'exposure' && !(s.item.timedReading && !s.item.passageHidden) ? must(submit(r.app, v, { text: right(r.app, s.item) }))
      : s.type === 'feedback' ? must(r.app.engine.nextItem(cmd(v))) : await step(r.app, r.clock, v)
  }
  return v
}

test('sem próxima atividade no meio do treino: encerra com resumo, sem inventar tempo, cobertura nem sequência', async t => {
  const r = rig()
  t.after(() => r.dispose())
  await day(r.app, r.clock)
  for (const ordinal of [2, 3]) {
    tomorrow(r.clock)
    const v = await rush(r, begin(r.app))
    assert.equal(v.screen.type, 'summary', JSON.stringify(v.screen).slice(0, 200))
    assert.ok(v.screen.type === 'summary')
    const s = all(r, 'SELECT * FROM sessions WHERE id=?', v.sessionId)[0]!, state = JSON.parse(String(s.state)) as { did: object }
    assert.ok(Number(s.activeMs) < Number(s.budgetMs) * 0.75, 'acabou o conteúdo, não o tempo')
    assert.deepEqual([s.ordinal, s.status, s.stopReason, state.did], [ordinal, 'COMPLETED', 'exhausted', { READ: true, WRITE: true }])
    assert.match(v.screen.summary.subtitle, /atividades de hoje acabaram/)
    assert.doesNotMatch(v.screen.summary.subtitle, /Tempo de hoje/)
    assert.equal(all(r, "SELECT 1 FROM change_log WHERE type='content-exhausted' AND sessionId=?", v.sessionId).length, 1)
  }
  tomorrow(r.clock)
  const today = must(r.app.engine.getToday())
  assert.deepEqual([today.ordinal, today.track], [4, 'normal'], 'dois treinos assim não levam ao intensivo')
})

test('sem conteúdo e sem ter lido e escrito: continua erro recuperável, e retomar funciona quando o conteúdo volta', async t => {
  const r = rig()
  t.after(() => r.dispose())
  await day(r.app, r.clock)
  tomorrow(r.clock)
  const { content } = r.app.ctx, kept = { ...content }
  Object.assign(content, { practice: () => [], extra: () => [], review: () => null, messages: () => null, longReads: () => null, ladders: () => [], check: () => [] })
  let v = await play(r.app, r.clock, begin(r.app))
  assert.deepEqual([v.screen.type, v.status], ['paused', 'PAUSED'])
  assert.equal(all(r, 'SELECT status FROM sessions WHERE ordinal=2')[0]!.status, 'PAUSED')
  Object.assign(content, kept)
  v = await play(r.app, r.clock, must(r.app.engine.resume(cmd(v))))
  assert.equal(v.screen.type, 'summary')
})

test('treino que já estava preso nesse ponto encerra ao retomar', async t => {
  const r = rig()
  t.after(() => r.dispose())
  Object.assign(r.app.ctx.content, { ladders: () => [], check: () => [] })
  await day(r.app, r.clock)
  tomorrow(r.clock)
  const did = () => (JSON.parse(String(all(r, 'SELECT state FROM sessions WHERE ordinal=2')[0]!.state)) as { did: Record<string, boolean> }).did
  let v = await play(r.app, r.clock, begin(r.app), { until: x => x.screen.type === 'feedback' && did().READ! && did().WRITE! })
  // Como a versão anterior deixava: pausado, sem atividade na tela.
  r.app.ctx.db.prepare("UPDATE sessions SET status='PAUSED', state=json_set(state,'$.pid',NULL,'$.aid',NULL,'$.screen','next') WHERE id=?").run(v.sessionId)
  Object.assign(r.app.ctx.content, { practice: () => [], extra: () => [], review: () => null, longReads: () => null })
  v = await play(r.app, r.clock, must(r.app.engine.resume(cmd(must(r.app.engine.getSession({ sessionId: v.sessionId }))))))
  assert.equal(v.screen.type, 'summary')
  assert.equal(all(r, 'SELECT stopReason FROM sessions WHERE ordinal=2')[0]!.stopReason, 'exhausted')
})

test('quem só marca “Ainda não sei”: quando o material acaba, o treino encerra e o seguinte abre', async t => {
  const r = rig({ ai: true, vocab: createVocab() })
  t.after(() => r.dispose())
  for (let i = 0; i < 12; i++) {
    const v = await play(r.app, r.clock, begin(r.app), { answer: () => ({ text: '', unknown: true }), seconds: () => 40 })
    // Sem nenhuma escrita, o dia ainda pede uma no dia seguinte; o que não pode é ficar sem saída.
    assert.doesNotMatch(JSON.stringify(v.screen), /Não encontramos/)
    tomorrow(r.clock)
  }
  assert.deepEqual(all(r, 'SELECT status, stopReason FROM sessions WHERE ordinal=2'), [{ status: 'COMPLETED', stopReason: 'exhausted' }])
  assert.equal(all(r, "SELECT 1 FROM change_log WHERE type='content-missing'").length, 0)
})
