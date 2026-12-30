// AC22: os dias pedidos, jogados pelo caminho real com seus números, provas e casos.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { budgetFor, isExam } from '../../src/domain/budget.ts'
import { rig } from '../fixtures/app.ts'
import { day, tomorrow } from '../fixtures/student.ts'
import { fakeVocab } from '../fixtures/vocab.ts'

test('AC22 dias 21, 30, 45, 60 e 75 jogados do começo ao resumo', async t => {
  const r = rig({ vocab: fakeVocab() }), { db } = r.app.ctx
  t.after(() => r.dispose())
  const n = (sql: string, ...p: string[]) => (db.prepare(sql).get(...p) as { n: number }).n
  for (let ordinal = 1; ordinal <= 75; ordinal++) {
    const v = await day(r.app, r.clock)
    assert.equal(v.screen.type, 'summary', `dia ${ordinal}: ${JSON.stringify(v.screen).slice(0, 200)}`)
    assert.equal(v.ordinal, ordinal)
    if ([21, 30, 45, 60, 75].includes(ordinal)) {
      const exam = isExam(v.track), core = n("SELECT COUNT(*) n FROM presentations WHERE sessionId=? AND slot='core'", v.sessionId)
      const cases = n("SELECT COUNT(*) n FROM presentations WHERE sessionId=? AND slot LIKE 'case-%'", v.sessionId)
      const modes = (db.prepare("SELECT DISTINCT modality m FROM presentations WHERE sessionId=? AND state='DONE' ORDER BY 1").all(v.sessionId) as { m: string }[]).map(x => x.m)
      t.diagnostic(`dia ${ordinal}: ${v.track}, ${Math.round(v.activeMs / 60_000)} min, núcleo ${core}, casos ${cases / 2}`)
      assert.equal(core, exam ? 12 : 0)
      assert.equal(cases / 2, [30, 60].includes(ordinal) ? 4 : 0)
      assert.deepEqual(modes, ['READ', 'WRITE'])
      // As palavras somam até 18 min ao treino.
      assert.ok(v.activeMs <= Math.min(110, budgetFor(v.track).active + 19) * 60_000)
    }
    tomorrow(r.clock)
  }
  assert.equal(n("SELECT COUNT(*) n FROM change_log WHERE type='content-missing'"), 0)
  assert.equal(n("SELECT COUNT(*) n FROM (SELECT contentHash FROM presentations WHERE usage='practice' AND slot NOT IN ('review','ladder-back') GROUP BY contentHash HAVING COUNT(*)>1)"), 0)
})
