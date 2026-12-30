// Aplicativo inteiro (engine, conteúdo e adaptação reais) com o provedor real contra o processo falso.
import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { createApp } from '../../src/main/app.ts'
import { fakeClock, seeded } from '../fixtures/clock.ts'
import { begin, itemIn, must, play, step, submit } from '../fixtures/student.ts'
import type { Item } from '../../src/domain/types.ts'
import type { SessionView } from '../../src/shared/api.ts'
import { fake, until } from './helpers.ts'

function open(t: TestContext, script: object) {
  const f = fake(script)
  const clock = fakeClock()
  const app = createApp({ dbPath: `${f.dir}/read90.sqlite`, dataDir: f.dir, clock, random: seeded(1), provider: f.provider, emit() {} })
  t.after(() => app.close())
  const get = (sql: string, ...a: string[]) => app.ctx.db.prepare(sql).all(...a) as Record<string, unknown>[]
  return { f, clock, app, get }
}
const against = (it: Item) => ({ targetObserved: false, ...(it.private.rubric === 'writing' ? { levels: { task: 1, clarity: 2, grammar: 1, vocabulary: 2, register: 2 } } : {}) })
const openWriting = (app: ReturnType<typeof open>['app']) => (v: SessionView) =>
  v.screen.type === 'item' && v.screen.item.mode === 'answer' && !v.screen.item.assessment && v.screen.item.modality === 'WRITE'
  && !v.screen.item.options.length && !itemIn(app, v.screen.item.presentationId).private.exhaustive

test('AC25 AC27 AC71 resposta em modo local fica pendente e recebe uma única nota quando a conta é ligada', async (t) => {
  const { f, clock, app, get } = open(t, {})
  let v = await play(app, clock, begin(app), { until: openWriting(app) })
  assert.equal(v.screen.type, 'item')
  v = must(submit(app, v, { text: 'This is another way to say it, my friend.' }))
  const [a] = get("SELECT a.id FROM attempts a JOIN grades g ON g.attemptId=a.id AND g.current=1 WHERE g.status='pending' ORDER BY a.rowid DESC LIMIT 1")
  assert.ok(a, 'resposta fora do gabarito espera julgamento')
  assert.equal(f.calls().length, 0)
  const id = a.id as string
  await app.ai.configure({ mode: 'subscription', consent: true })
  await until(() => get("SELECT 1 FROM grades WHERE attemptId=? AND current=1 AND status='judged'", id).length === 1)
  await until(() => get("SELECT 1 FROM jobs WHERE status IN ('queued','running')").length === 0)
  app.ai.retry(); app.ai.kick()
  assert.equal(get("SELECT 1 FROM grades WHERE attemptId=? AND status='judged'", id).length, 1)
  assert.equal(get('SELECT 1 FROM evidence WHERE current=1 AND gradeId IN (SELECT id FROM grades WHERE attemptId=?)', id).length, 1)

  // Contestação com leitura divergente: inconclusivo, com as versões preservadas e a contagem de dias igual.
  assert.equal(get('SELECT pass FROM grades WHERE attemptId=? AND current=1', id)[0]!.pass, 1)
  const days = get("SELECT count(*) n FROM sessions WHERE status='COMPLETED'")[0]!.n
  f.script({ default: { verdict: against(itemOf(id)) } })
  must(app.engine.reviewGrade({ attemptId: id }))
  await until(() => get('SELECT status FROM grades WHERE attemptId=? AND current=1', id)[0]!.status === 'inconclusive')
  assert.ok(get('SELECT 1 FROM grades WHERE attemptId=?', id).length >= 3)
  assert.equal(get("SELECT count(*) n FROM sessions WHERE status='COMPLETED'")[0]!.n, days)
  function itemOf(attemptId: string) { return itemIn(app, get('SELECT presentationId p FROM attempts WHERE id=?', attemptId)[0]!.p as string) }
})

test('AC26 parecer real de "didn\'t went" chega como erro de forma, com dia e contagem intactos', async (t) => {
  const { f, clock, app, get } = open(t, {})
  await app.ai.configure({ mode: 'subscription', consent: true })
  const v = await play(app, clock, begin(app), { until: openWriting(app) })
  if (v.screen.type !== 'item') return assert.fail('sem escrita aberta')
  const it = itemIn(app, v.screen.item.presentationId)
  const text = "She didn't went to that place yesterday."
  f.script({ answers: { [text]: { ...against(it), issues: [{ code: 'BASE_AFTER_DID', quote: "didn't went", advicePt: 'Depois de did, use a forma base.' }] } } })
  const w = must(submit(app, v, { text }))
  await until(() => must(app.engine.getSession({ sessionId: w.sessionId })).screen.type === 'feedback')
  const s = must(app.engine.getSession({ sessionId: w.sessionId })).screen
  assert.ok(s.type === 'feedback' && s.feedback.verdict !== 'pass' && s.feedback.points[0]!.quote === "didn't went")
  assert.equal(get("SELECT 1 FROM grades WHERE source='ai' AND status='judged' AND current=1").length, 1)
})

test('AC57 AC58 item personalizado entra no treino com o engine real, como prática e só no alvo do plano', async (t) => {
  const { f, clock, app, get } = open(t, {})
  await app.ai.configure({ mode: 'subscription', consent: true })
  // O relógio do treino é falso e o processo é real: espera a chamada em curso antes de cada passo.
  let v = begin(app)
  while (v.screen.type !== 'summary' && v.screen.type !== 'paused' && !get("SELECT 1 FROM presentations WHERE origin='ai'").length) {
    v = await step(app, clock, v, { seconds: () => 45 })
    await until(() => !get("SELECT 1 FROM jobs WHERE status IN ('queued','running')").length)
  }
  const generated = get('SELECT status FROM generated_items')
  const calls = f.calls().map((c) => JSON.parse(c.stdin!) as { slots?: unknown[] }).filter((c) => c.slots)
  assert.ok(calls.length > 0 && generated.length > 0, 'houve geração antecipada')
  assert.ok(get("SELECT 1 FROM presentations WHERE origin='ai'").length > 0, 'um item foi servido')
  assert.ok(get("SELECT usage FROM presentations WHERE origin='ai'").every((p) => p.usage === 'practice'))
  t.diagnostic(`gerações ${calls.length}, itens ${generated.length}, servidos ${get("SELECT 1 FROM presentations WHERE origin='ai'").length}`)
})
