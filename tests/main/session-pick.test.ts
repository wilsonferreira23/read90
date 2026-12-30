// Seleção do treino (docs/ESCRITA.md): tarefas inteiras, limites de repetição e digitação no lugar das opções.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { CatalogItem } from '../../src/domain/types.ts'
import { createContent } from '../../src/content/index.ts'
import { typed } from '../../src/main/session/pick.ts'
import { rig } from '../fixtures/app.ts'
import { day, right, tomorrow, wrong } from '../fixtures/student.ts'

type Row = { o: number; slot: string; skill: string; mode: string; id: string; hints: number; ms: number; content: string }

test('dez treinos com um erro em cada quatro: escrita livre, uma mensagem por dia, irmã após sete dias e reparo limitado', async t => {
  const r = rig({ ai: true })
  t.after(() => r.dispose())
  let n = 0
  for (let i = 0; i < 10; i++) {
    await day(r.app, r.clock, { answer: item => ({ text: ++n % 4 === 0 ? wrong(r.app, item) : right(r.app, item) }) })
    tomorrow(r.clock)
  }
  const rows = r.app.ctx.db.prepare(`SELECT s.ordinal o, p.slot, p.skillId skill, p.modality mode, p.itemId id, p.hintsShown hints, p.activeMs ms, p.content
    FROM presentations p JOIN sessions s ON s.id=p.sessionId WHERE p.usage='practice' ORDER BY s.ordinal, p.seq`).all() as Row[]
  const count = (xs: Row[], key: (x: Row) => string) => Object.entries(Object.groupBy(xs, key)).map(([k, v]) => [k, v!.length] as const)

  for (const [k, c] of count(rows.filter(x => x.slot === 'repair'), x => `${x.o}|${x.skill}|${x.mode}`)) assert.ok(c <= 2, `reparo ${k}: ${c}`)
  const main = rows.filter(x => x.slot === 'message'), later = rows.filter(x => x.slot === 'message-later')
  assert.ok(main.length >= 7, `mensagens: ${main.length}`)
  for (const [k, c] of [...count(main, x => String(x.o)), ...count(later, x => String(x.o))]) assert.equal(c, 1, `treino ${k}`)
  assert.ok(later.length >= 1, 'a situação parecida aparece')
  for (const x of later) {
    const m = main.find(y => y.id === x.id.replace('sister', 'main'))
    assert.ok(m && x.o - m.o >= 7, x.id)
    assert.equal(x.hints, 0)
  }
  const write = rows.filter(x => x.mode === 'WRITE'), sum = (xs: Row[]) => xs.reduce((a, x) => a + x.ms, 0)
  const free = write.filter(x => ['compose', 'transfer'].includes((JSON.parse(x.content) as CatalogItem).item.kind))
  assert.ok(sum(free) >= sum(write) * 0.2, `livre ${sum(free) / sum(write)}`)
})

test('versão digitada: tira as opções e o enunciado que falava delas, ou não existe', () => {
  const content = createContent()
  const items = content.skills.flatMap(k => (['READ', 'WRITE'] as const).flatMap(m => Array.from({ length: 6 }, (_, i) => content.review(k.id, m, '1', i)))).filter(c => c !== null)
  const made = items.map(typed).filter(c => c !== null)
  assert.ok(made.some(c => c.item.modality === 'WRITE'))
  for (const { item } of made) {
    assert.equal(item.public.options.length, 0)
    assert.doesNotMatch(item.public.instructionPt, /escolh|opç/i)
    assert.equal(item.private.exhaustive, false)
  }
})
