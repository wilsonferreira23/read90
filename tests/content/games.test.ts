import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkTray, makeCafe } from '../../src/content/games/cafe.ts'
import { makeDetective, wrongPick } from '../../src/content/games/detective.ts'
import { after, extraMission, MISSIONS, type Noun, solved, tell } from '../../src/content/games/robot.ts'

test('robô: toda fase começa por resolver, a solução escrita resolve, e a tela chega à mesma casa passo a passo', () => {
  for (const m of [...MISSIONS, ...Array.from({ length: 900 }, (_, i) => extraMission(`s${i}`, i % 90 + 1))]) {
    let h = m.start
    const said: Noun[] = []
    assert.ok(!solved(h, m.goal), m.id)
    for (const a of m.answer) {
      const r = tell(h, a, said)
      assert.deepEqual(r.steps.reduce(after, h), r.house, `${m.id}: ${a}`)
      h = r.house
    }
    assert.ok(solved(h, m.goal), `${m.id}: ${m.answer.join(' ')}`)
  }
})

test('robô: erro de inglês é explicado e não muda a casa; negação não vira ordem', () => {
  const { start } = MISSIONS.find(m => m.id === 'r06')!
  for (const [text, note] of [['open chest', /Falta “the”/], ['opening the chest', /forma básica/], ['put the book in the bed', /use “on”/], ['go kitchen', /use “to”/], ['turn on it', /turn it on/], ['open the chst', /Falta pouco/], ['I open the chest', /sem dizer quem/], ['abra o baú', /Não entendi/]] as const) {
    const r = tell(start, text)
    assert.match(r.note!, note, text)
    assert.equal(r.miss, 'english', text)
    assert.deepEqual(r.house, start, text)
  }
  for (const text of ["Don't open the chest.", 'do not open the chest']) assert.deepEqual(tell(start, text).steps, [])
})

test('robô: ordem sem o lugar pede o lugar, diz que ele pode ser repetido e não muda a casa', () => {
  const r06 = MISSIONS.find(m => m.id === 'r06')!
  const opened = tell(r06.start, 'open the chest')
  assert.equal(opened.note, null)
  for (const [text, note] of [
    ['put the book in', 'Pôr onde? Diga o lugar, mesmo que já tenha escrito: “in the chest”.'], ['put the book on', 'Pôr onde? Diga o lugar, mesmo que já tenha escrito: “on the bed”.'],
    ['put the book under', 'Pôr onde? Diga o lugar, mesmo que já tenha escrito: “under the bed”.'], ['take the book from', 'Pegar de onde? Diga o lugar, mesmo que já tenha escrito: “from the bed”.'],
    ['take the book to', 'Levar para onde? Diga o lugar, mesmo que já tenha escrito: “to the kitchen”.'], ['go to', 'Ir para onde? Diga o lugar, mesmo que já tenha escrito: “to the kitchen”.'],
    ['put in the chest', 'Pôr o quê? Diga a coisa depois do verbo.'],
  ] as const) {
    const r = tell(opened.house, text)
    assert.deepEqual([r.note, r.miss, r.house], [note, 'english', opened.house], text)
  }
  assert.ok(solved(tell(opened.house, 'put the book in the chest. close the chest').house, r06.goal))
  for (const all of ['Open the chest, put the book in it and close it.', 'Open the chest. Put the book in the chest. Close the chest.']) assert.ok(solved(tell(r06.start, all).house, r06.goal), all)
})

test('café e detetive: nos 90 dias, uma resposta só, que o jogo aceita, e a errada é explicada', () => {
  for (let day = 1; day <= 90; day++) for (let n = 0; n < 4; n++) {
    for (const o of makeCafe(`t${n}`, day).orders) {
      assert.ok(checkTray(o, o.tray).ok, o.text)
      assert.ok(!checkTray(o, {}).ok && o.soldOut.every(i => !o.tray[i]), o.text)
    }
    for (const c of makeDetective(`t${n}`, day).cases) {
      assert.equal(wrongPick(c, c.answer), '')
      for (const p of c.scene) if (p !== c.answer) assert.match(wrongPick(c, p), /“.+”/, c.clues.join(' '))
    }
  }
})
