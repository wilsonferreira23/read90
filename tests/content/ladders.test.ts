// Escada de Frases dos dias 19 a 89 (docs/ESCADA.md): cobertura, progressão e o que não pode mudar.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { createContent } from '../../src/content/index.ts'
import { words } from '../../src/content/util.ts'
import { EXAM_DAYS } from '../../src/domain/budget.ts'
import { ladderSupport } from '../../src/domain/ladder.ts'

const content = createContent(), on = (d: number) => content.ladders!(d)
const eligible = Array.from({ length: 71 }, (_, i) => i + 19).filter(d => !EXAM_DAYS.includes(d))

test('todo treino comum do 19 ao 89 tem escada, volta próxima e volta em situação nova; prova não tem', () => {
  assert.equal(eligible.length, 66)
  assert.deepEqual(eligible.filter(d => on(d).length !== 1), [])
  assert.deepEqual(EXAM_DAYS.filter(d => on(d).length), [])
  const texts = eligible.flatMap(d => on(d).flatMap(l => [...l.rungs, l.back, l.week])).map(c => `${c.item.public.instructionPt} ${c.item.public.stimulus ?? ''}`)
  assert.equal(new Set(texts).size, texts.length, 'nenhum pedido se repete')
})

test('o apoio diminui: tradução, depois fatos, depois só a situação; e o texto cresce', () => {
  const size = (d: number) => words(on(d)[0]!.rungs.at(-1)!.item.private.examples[0]!).length
  for (const d of eligible) {
    const [l] = on(d), kinds = l!.rungs.map(c => c.item.kind)
    assert.deepEqual(kinds, d < 30 ? ['translate', 'translate', 'compose'] : d < 45 ? ['translate', 'compose', 'compose'] : ['compose', 'compose'], `dia ${d}`)
    assert.deepEqual([l!.back.item.kind, l!.week.item.kind], ['translate', 'compose'], `dia ${d}`)
    const [lo, hi] = d < 30 ? [9, 24] : d < 45 ? [22, 50] : d < 60 ? [28, 60] : [35, 70]
    assert.ok(size(d) >= lo && size(d) <= hi, `dia ${d}: ${size(d)} palavras`)
  }
})

test('as 30 escadas do começo e as 13 medições continuam iguais às da 2.9', () => {
  // `evidence` veio depois da 2.9 e não muda o que a pessoa vê.
  const hash = (x: unknown) => createHash('sha256').update(JSON.stringify(x, (k, v) => k === 'evidence' ? undefined : v)).digest('hex').slice(0, 16)
  assert.equal(hash(Array.from({ length: 18 }, (_, i) => on(i + 1))), '2fb8b494b4bd0be7')
  assert.equal(hash(Array.from({ length: 13 }, (_, i) => content.check!(i + 1, 1))), '0fcb8bc3af072fae')
})

test('apoio da escada: dois acertos sozinho em famílias e datas distintas tiram um nível; duas falhas seguidas devolvem; pendente não muda', () => {
  const run = (...xs: [family: string, date: string, outcome: string][]) => ladderSupport(50, xs.map(([family, date, outcome]) => ({ family, date, outcome })))
  assert.equal(run(), 1)
  assert.equal(run(['a', '01', 'pass']), 1)
  assert.equal(run(['a', '01', 'pass'], ['b', '01', 'pass']), 1, 'mesma data não basta')
  assert.equal(run(['a', '01', 'pass'], ['a', '02', 'pass']), 1, 'mesma família não basta')
  assert.equal(run(['a', '01', 'pass'], ['b', '02', 'pass']), 0)
  assert.equal(run(['a', '01', 'pass'], ['b', '02', 'pending'], ['c', '03', 'invalid']), 1, 'sem parecer nada muda')
  assert.equal(run(['a', '01', 'pass'], ['b', '02', 'assisted'], ['c', '03', 'pass']), 0, 'com ajuda não conta nem apaga')
  assert.equal(run(['a', '01', 'miss']), 1)
  assert.equal(run(['a', '01', 'miss'], ['b', '02', 'pass'], ['c', '03', 'miss']), 1, 'só falhas seguidas')
  assert.equal(run(['a', '01', 'miss'], ['b', '02', 'miss']), 2)
  assert.equal(run(['a', '01', 'miss'], ['b', '02', 'miss'], ['c', '03', 'miss'], ['d', '04', 'miss']), 2, 'o apoio tem teto')
  assert.equal(run(['a', '01', 'miss'], ['b', '02', 'miss'], ['c', '03', 'pass'], ['d', '04', 'pass']), 1, 'uma mudança por vez')
  assert.equal(ladderSupport(80, []), 0, 'no terceiro mês as palavras já ficam na pista')
})
