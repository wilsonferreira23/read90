// Teto da data: uma escrita, nova tentativa ou reconstrução só começa se couber no tempo real da pessoa.
import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import type { PublicItem, SessionView } from '../../src/shared/api.ts'
import { paceOf, tellsPace } from '../../src/main/session/pick.ts'
import { type Rig, rig } from '../fixtures/app.ts'
import { spend } from '../fixtures/clock.ts'
import { begin, cmd, day, must, play, right, submit, tomorrow, wrong } from '../fixtures/student.ts'

const all = (r: Rig, sql: string, ...p: string[]) => r.app.ctx.db.prepare(sql).all(...p) as Record<string, string | number>[]
const FREE = ['compose', 'transfer']
const row = (r: Rig, i: PublicItem) => all(r, 'SELECT slot, content FROM presentations WHERE id=?', i.presentationId)[0]!
/** Deixa `seconds` até os 110 minutos da data, sem mexer no orçamento do treino. */
function leave(r: Rig, v: SessionView, seconds: number): void {
  const used = Number(all(r, 'SELECT SUM(activeMs) n FROM activity_segments WHERE sessionId=? AND localDate=(SELECT MAX(localDate) FROM activity_segments)', v.sessionId)[0]!.n)
  r.app.ctx.db.prepare('UPDATE activity_segments SET activeMs=activeMs+? WHERE rowid=(SELECT MAX(rowid) FROM activity_segments WHERE sessionId=?)').run(110 * 60_000 - used - seconds * 1000, v.sessionId)
}
async function toFree(t: TestContext, message: boolean): Promise<{ r: Rig; v: SessionView; item: PublicItem }> {
  const r = rig({ ai: true })
  t.after(() => r.dispose())
  await day(r.app, r.clock)
  tomorrow(r.clock)
  const v = await play(r.app, r.clock, begin(r.app), { until: x => x.screen.type === 'item' && FREE.includes(x.screen.item.kind) && row(r, x.screen.item).slot !== 'check' && (row(r, x.screen.item).slot === 'message') === message })
  assert.ok(v.screen.type === 'item')
  return { r, v, item: v.screen.item }
}
async function answer(r: Rig, v: SessionView, a: { text: string; unknown?: boolean }): Promise<SessionView> {
  spend(r.app, r.clock, 300_000, v.sessionId)
  v = must(submit(r.app, must(r.app.engine.getSession({ sessionId: v.sessionId })), a))
  return v.screen.type === 'waiting' ? play(r.app, r.clock, v, { until: x => x.screen.type === 'feedback' }) : v
}
const feedback = (v: SessionView) => { assert.ok(v.screen.type === 'feedback', v.screen.type); return v.screen.feedback }

for (const [name, blank, full] of [['errada', false, 'retry'], ['em branco', true, 'reconstruct']] as const) {
  test(`escrita livre ${name}, feita em 5 min: com 9 min na data depois dela, tenta de novo; com 3, mostra o modelo e o dia fecha`, async t => {
    for (const [left, next] of [[840, full], [480, 'advance']] as const) {
      const { r, v: open, item } = await toFree(t, false)
      leave(r, open, left)
      const v = await answer(r, open, blank ? { text: '', unknown: true } : { text: wrong(r.app, item) })
      assert.equal(feedback(v).next, next)
      if (next !== 'advance') continue
      assert.ok(feedback(v).suggestionEn, 'mostra o modelo')
      const end = await play(r.app, r.clock, must(r.app.engine.nextItem(cmd(v))))
      assert.equal(end.screen.type, 'summary')
      assert.equal(all(r, 'SELECT 1 FROM attempts WHERE presentationId=?', item.presentationId).length, 1)
    }
  })
}

test('mensagem certa em 5 min: com 3 min na data, a reescrita fica para o treino seguinte', async t => {
  const { r, v: open, item } = await toFree(t, true)
  leave(r, open, 480)
  const text = right(r.app, item), v = await answer(r, open, { text })
  assert.equal(feedback(v).next, 'advance')
  assert.equal((await play(r.app, r.clock, must(r.app.engine.nextItem(cmd(v))))).screen.type, 'summary')
  tomorrow(r.clock)
  // O treino seguinte também respeita o tempo da pessoa.
  const later = await play(r.app, r.clock, begin(r.app), { until: x => x.screen.type === 'item' && row(r, x.screen.item).slot === 'rewrite' })
  assert.ok(later.screen.type === 'item')
  assert.equal(later.screen.item.draft, text)
})

test('“Ainda não sei” em segundos não faz a pessoa parecer rápida: a reconstrução só começa se couber no tempo previsto do texto', async t => {
  for (const [left, next] of [[600, 'reconstruct'], [100, 'advance']] as const) {
    const { r, v: open } = await toFree(t, false)
    leave(r, open, left)
    spend(r.app, r.clock, 5000, open.sessionId)
    const v = must(submit(r.app, must(r.app.engine.getSession({ sessionId: open.sessionId })), { text: '', unknown: true }))
    assert.equal(feedback(v).next, next)
  }
})

test('ritmo da escrita: em branco antes do tempo previsto não mede nada; em branco demorado e resposta escrita medem', () => {
  const t = (kind: string, ms: number) => ({ kind, ms, seconds: 200 })
  const slow = [t('answer', 400_000), t('answer', 420_000)], hasty = Array.from({ length: 6 }, () => t('unknown', 5000))
  assert.equal(paceOf([...hasty, ...slow].filter(tellsPace)), 2.1)
  assert.equal(paceOf(hasty.filter(tellsPace)), 1, 'sem medida, o tempo previsto')
  assert.equal(paceOf([t('unknown', 500_000), t('unknown', 500_000)].filter(tellsPace)), 2.5)
  assert.equal(paceOf([t('answer', 100_000), t('answer', 100_000)].filter(tellsPace)), 1, 'nunca abaixo do previsto')
})

test('pessoa três vezes mais lenta na escrita, com o dia quase cheio: nenhuma escrita passa para outra data', async t => {
  const r = rig({ ai: true })
  t.after(() => r.dispose())
  let n = 0
  const secs = (i: PublicItem) => { const s = (JSON.parse(String(row(r, i).content)) as { seconds: number }).seconds; return FREE.includes(i.kind) ? s * 3 : 60 }
  for (let d = 0; d < 12; d++) {
    let seen = 0
    // Tempo já gasto na data fora deste treino, de 30 a 63 min.
    const v = await play(r.app, r.clock, begin(r.app), { until: x => x.screen.type === 'item' && ++seen > 1 })
    if (d) leave(r, v, (80 - d * 3) * 60)
    await play(r.app, r.clock, v, { seconds: d ? secs : () => 30, answer: i => FREE.includes(i.kind) ? (++n % 2 ? { text: '', unknown: true } : { text: wrong(r.app, i) }) : { text: right(r.app, i) } })
    tomorrow(r.clock)
  }
  // O teto artificial pode cair num exercício curto; escrita livre nunca atravessa a data.
  const writing = all(r, "SELECT s.ordinal, p.presentedAt, a.submittedAt FROM presentations p JOIN sessions s ON s.id=p.sessionId JOIN attempts a ON a.presentationId=p.id WHERE json_extract(p.content,'$.item.kind') IN ('compose','transfer') AND p.usage='practice'")
  assert.ok(writing.length > 20, `${writing.length} escritas`)
  assert.deepEqual(writing.filter(x => String(x.presentedAt).slice(0, 10) !== String(x.submittedAt).slice(0, 10)), [])
})
