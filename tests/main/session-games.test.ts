import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createVocab } from '../../src/content/vocab/index.ts'
import type { SessionEngine } from '../../src/main/session/engine.ts'
import type { SessionView } from '../../src/shared/api.ts'
import { rig } from '../fixtures/app.ts'
import { begin, cmd, day, must, play, tomorrow } from '../fixtures/student.ts'

const vocab = createVocab()
type Seen = { day: number; kind: string; ms: number; after: string; ids: string[] }

test('jogos: até três por dia, nunca cedo, nunca no fim, nunca dois iguais seguidos e sempre com fase nova', { timeout: 120_000 }, async () => {
  const r = rig({ vocab }), seen: Seen[] = []
  for (let d = 1; d <= 12; d++) {
    let last = '', id = ''
    await day(r.app, r.clock, { onView: v => {
      if (v.screen.type === 'item' || v.screen.type === 'feedback') last = v.screen.item.modality
      if (v.screen.type !== 'game' || v.screen.game.gameId === id) return
      id = v.screen.game.gameId
      assert.equal(v.blockLabel, 'Jogo')
      assert.ok(v.budgetMs - v.activeMs >= 14 * 60_000, `dia ${d}: jogo no fim`)
      seen.push({ day: d, kind: v.screen.game.kind, ms: v.activeMs, after: last, ids: v.screen.game.kind === 'robot' ? v.screen.game.missions.map(m => m.id) : [] })
    } })
    tomorrow(r.clock)
  }
  console.log(seen.map(s => `d${s.day} ${s.kind} ${Math.round(s.ms / 60_000)}min depois de ${s.after}`).join('\n'))
  assert.ok(seen.length >= 12, `${seen.length} jogos em 12 dias`)
  assert.deepEqual(new Set(seen.map(s => s.kind)), new Set(['robot', 'cafe', 'detective']))
  for (const [i, s] of seen.entries()) {
    const prev = seen[i - 1]
    if (prev) assert.notEqual(s.kind, prev.kind)
    if (prev?.day === s.day) assert.ok(s.ms - prev.ms >= 10 * 60_000)
    assert.ok(seen.filter(x => x.day === s.day).length <= 3)
  }
  const ids = seen.flatMap(s => s.ids)
  assert.equal(new Set(ids).size, ids.length, 'fase repetida')
})

test('jogos: pausar e voltar mantém o mesmo jogo; pular segue o treino; jogo encerrado não aceita resultado de novo', async () => {
  const r = rig({ vocab }), engine = r.app.engine as SessionEngine
  const isGame = (v: SessionView) => v.screen.type === 'game'
  let v = await play(r.app, r.clock, begin(r.app), { until: isGame })
  while (!isGame(v)) { assert.equal(v.screen.type, 'summary'); tomorrow(r.clock); v = await play(r.app, r.clock, begin(r.app), { until: isGame }) }
  assert.equal(v.screen.type, 'game')
  const game = v.screen.type === 'game' ? v.screen.game : null
  v = must(engine.pause({ ...cmd(v), reason: 'user' }))
  assert.equal(engine.endGame({ ...cmd(v), gameId: game!.gameId, solved: 1, misses: 0, skipped: false }).ok, false)
  v = must(engine.resume(cmd(v)))
  assert.deepEqual(v.screen, { type: 'game', game })
  assert.equal(engine.endGame({ ...cmd(v), gameId: 'outro', solved: 1, misses: 0, skipped: false }).ok, false)
  v = must(engine.endGame({ ...cmd(v), gameId: game!.gameId, solved: 0, misses: 2, skipped: true }))
  assert.notEqual(v.screen.type, 'game')
  assert.equal(engine.endGame({ ...cmd(v), gameId: game!.gameId, solved: 1, misses: 0, skipped: false }).ok, false)
  const { list, open } = JSON.parse(r.app.ctx.db.prepare('SELECT state FROM sessions WHERE id=?').get(v.sessionId)!.state as string).games
  assert.equal(open, null)
  assert.deepEqual([list.length, list[0].skipped, list[0].misses], [1, true, 2])
})
