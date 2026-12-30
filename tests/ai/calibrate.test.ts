import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { gradeInput } from '../../src/ai/prompts.ts'
import { blind, checkSplit, percentile, report, type Sample } from '../../scripts/calibrate.ts'

const samples = JSON.parse(readFileSync('qa/calibracao.json', 'utf8')) as Sample[]

test('AC47 partição 60/20 com pares inteiros e nenhum rótulo no pedido', () => {
  checkSplit(samples)
  const byPair = Map.groupBy(samples, (s) => s.id.slice(0, -1))
  for (const s of samples) {
    const sent = gradeInput(blind(s))
    const other = byPair.get(s.id.slice(0, -1))!.find((x) => x !== s)!
    assert.ok(!sent.includes(s.id) && !sent.includes(other.answer), s.id)
    for (const word of ['expectedTarget', 'dimension', 'split', 'heldout', 'development', 'examples']) assert.ok(!sent.includes(word), word)
  }
  assert.throws(() => checkSplit(samples.map((s, i) => (i === 0 ? { ...s, split: 'heldout' as const } : s))))
})

test('AC47 mensagens livres: metade cumpre o pedido, e o Claude recebe os fatos sem o rótulo', () => {
  const free = JSON.parse(readFileSync('qa/calibracao-livre.json', 'utf8')) as Sample[]
  assert.deepEqual([free.length, free.filter((s) => s.expectedTarget).length, new Set(free.map((s) => s.answer)).size], [24, 12, 24])
  for (const s of free) {
    const req = blind(s), sent = gradeInput(req)
    assert.equal(req.item.private.rubric, 'writing')
    for (const f of s.facts!) assert.ok(sent.includes(f.meaningPt), s.id)
    for (const word of [s.id, s.dimension, 'expectedTarget', 'dimension', 'split']) assert.ok(!sent.includes(word), `${s.id} ${word}`)
  }
})

test('AC51 mediana e p95 pelo posto mais próximo; sem amostra, não medido', () => {
  const v = Array.from({ length: 20 }, (_, i) => i + 1)
  assert.equal(percentile(v, 50), 10)
  assert.equal(percentile(v, 95), 19)
  assert.equal(percentile([], 95), null)
  assert.match(report({ promptVersion: 'x', model: 'm', effort: 'e', entries: [] }, false), /Mediana não medido/)
})

test('AC47 sem --consinto-consumo só há ensaio com o processo falso', () => {
  const before = existsSync('docs/calibracao-progresso.json')
  const out = execFileSync(process.execPath, ['scripts/calibrate.ts'], { encoding: 'utf8' })
  assert.match(out, /Ensaio sem consumo/)
  assert.match(out, /90 chamadas ao processo falso/)
  assert.match(readFileSync('docs/calibracao-ensaio.md', 'utf8'), /Nenhuma chamada ao Claude foi feita/)
  assert.equal(existsSync('docs/calibracao-progresso.json'), before)
})
