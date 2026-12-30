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
