// AC48: nove fontes atribuídas, nenhuma em variação de molde, a do dia 90 fora da prática. Uso: node docs/evidencias/testes/fontes.ts
import assert from 'node:assert/strict'
import { createContent } from '../../../src/content/index.ts'
const c = createContent(), practice = new Set<string>(), reserved = new Set<string>()
let variations = 0
for (let d = 1; d <= 89; d++) {
  for (const i of c.practice(d, 'x')) if (i.source) { assert.ok(i.source.label && i.source.url, i.item.id); practice.add(i.source.label) }
  const skill = c.skills.find(s => s.day === d && !s.sense)!.id
  for (const m of ['READ', 'WRITE'] as const) for (let n = 0; n < 6; n++) {
    const list = [...c.extra(d, skill, m, 'x', n), c.review(skill, m, 'x', n)].filter(i => i !== null)
    assert.ok(list.length > 1, `dia ${d} sem variação em ${m}`)
    for (const i of list) { variations++; assert.equal(i.source, null, i.item.id) }
  }
}
for (const i of c.assessment(90)!.extended) if (i.source) reserved.add(i.source.label)
assert.equal(practice.size, 8)
assert.equal(reserved.size, 1)
for (const s of reserved) assert.ok(!practice.has(s), s)
console.log(`${practice.size} fontes na prática, ${reserved.size} só no dia 90, ${variations} variações sem fonte externa.`)
