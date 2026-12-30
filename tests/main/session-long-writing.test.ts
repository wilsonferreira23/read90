// Redação longa é corrigida uma vez; a curta mantém as novas tentativas e a prova nunca as tem.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Attempt, Grade, Presentation } from '../../src/main/session/store.ts'
import { createContent } from '../../src/content/index.ts'
import { nextStep } from '../../src/main/session/view.ts'

test('redação longa errada segue adiante; curta pode ser refeita; prova nunca é refeita', () => {
  const pick = (day: number) => createContent().practice(day, '1').find(c => c.item.kind === 'compose' && c.role === 'write')!
  const step = (cat: object, usage: string) => nextStep(
    { usage, slot: 'focus', modality: 'WRITE', assistance: 'H0', content: JSON.stringify(cat) } as Presentation,
    [{ kind: 'answer', attemptNo: 1, assistanceAtSubmit: 'H0' } as Attempt], { status: 'judged', pass: 0, score: 40, result: '{}' } as Grade)
  const long = pick(88), short = pick(3)
  assert.ok(long.seconds >= 400 && short.seconds < 400, `${long.seconds} ${short.seconds}`)
  assert.equal(step(long, 'practice'), 'advance')
  assert.equal(step(short, 'practice'), 'retry')
  for (const cat of [long, short]) assert.equal(step(cat, 'assessment'), 'advance')
})
