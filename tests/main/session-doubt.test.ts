import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { SessionEngine } from '../../src/main/session/engine.ts'
import type { SessionView } from '../../src/shared/api.ts'
import { rig } from '../fixtures/app.ts'
import { begin, itemIn, must, play, tomorrow, wrong } from '../fixtures/student.ts'

test('dúvida: só na correção e no exemplo que estão na tela; nada que não esteja na tela; nunca na prova', async () => {
  const r = rig({ ai: true }), engine = r.app.engine as SessionEngine
  const ask = (presentationId: string) => engine.doubt({ presentationId, question: ' O que é artigo? ', history: [] })
  // O dia 1 começa pelo diagnóstico.
  const exam = await play(r.app, r.clock, begin(r.app), { until: v => v.screen.type === 'item' && v.screen.item.assessment })
  assert.ok(exam.screen.type === 'item')
  assert.equal(ask(exam.screen.item.presentationId).ok, false)
  let retries = 0, examples = 0
  const onView = (v: SessionView): void => {
    if (v.screen.type !== 'item' && v.screen.type !== 'feedback') return
    const { item } = v.screen
    if (item.assessment || item.reread || (v.screen.type === 'item' && item.mode === 'answer')) return assert.equal(ask(item.presentationId).ok, false)
    assert.equal(ask('outra').ok, false)
    const q = must(ask(item.presentationId))
    assert.equal(q.question, 'O que é artigo?')
    if (v.screen.type === 'item') { examples++; return assert.ok(item.model && q.example!.startsWith(item.model.en)) }
    assert.equal(q.answer, v.screen.feedback.answer)
    if (!q.canRetry) return
    retries++
    const key = itemIn(r.app, item.presentationId).private.examples[0]!
    // Depois de ver o modelo, a resposta já está na tela.
    if (!JSON.stringify(v.screen).includes(key)) assert.ok(!JSON.stringify(q).includes(key), key)
  }
  await play(r.app, r.clock, exam, { answer: i => ({ text: wrong(r.app, i) }), onView })
  tomorrow(r.clock)
  await play(r.app, r.clock, begin(r.app), { answer: i => ({ text: wrong(r.app, i) }), onView })
  assert.ok(retries > 0 && examples > 0, `${retries} ${examples}`)
})
