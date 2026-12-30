import assert from 'node:assert/strict'
import test from 'node:test'
import { shownChoices } from '../../src/renderer/screens/choices.ts'
import type { ReadingChoice } from '../../src/shared/api.ts'

const list = (...origins: ReadingChoice['origin'][]) => origins.map((origin, i): ReadingChoice => ({ id: `${origin}${i}`, origin, title: 'T', topic: null, known: null, easy: false, sourceLabel: null, publishedAt: null, again: false }))

test('tela da leitura: só as notícias têm limite; texto do aluno e do app nunca somem', () => {
  const all = list('news', 'news', 'news', 'news', 'casual', 'casual', 'app', 'own', 'own', 'own', 'own', 'own')
  assert.deepEqual(shownChoices(all), all)
  assert.deepEqual(shownChoices(list('news', 'news', 'news', 'news', 'news', 'app')).map(c => c.id), ['news0', 'news1', 'news2', 'news3', 'app5'])
})
