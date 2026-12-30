import pairs from '../../src/content/vocab/pairs.ts'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { nearReserved } from '../../src/content/near.ts'
import { createVocab } from '../../src/content/vocab/index.ts'
import { readings } from '../../src/content/vocab/readings.ts'

const vocab = createVocab()
const days = Array.from({ length: 89 }, (_, i) => vocab.words(i + 1))
const kind = (k: string) => days.flat().filter(w => w.id.startsWith(k))
const all = kind('v-'), grammar = kind('g-')
/** Antecipadas por DAY_OF ou acrescentadas: fora da contagem por posição no arquivo. */
const usual = all.filter(w => !w.early)
const ngsl = new Map(readFileSync(new URL('../../src/content/data/ngsl-1.2-stats.csv', import.meta.url), 'latin1').split(/\r?\n/).slice(1).filter(Boolean)
  .map(l => l.split(',')).map(([lemma, rank]) => [lemma!.toLowerCase(), Number(rank)]))
const bad = (f: (w: (typeof all)[number]) => boolean) => all.filter(f).map(w => w.id)
const count = (text: string, form: string) => (text.toLowerCase().match(/[\p{L}']+/gu) ?? []).filter(x => x === form.toLowerCase()).length

test('12 posições por dia do 1 ao 89, em ordem de frequência; as antecipadas saem do lugar e ninguém mais se move', () => {
  const file = readFileSync(new URL('./vocab-dias-2.9.json', import.meta.url), 'utf8')
  const before = JSON.parse(file) as Record<string, number>
  assert.equal(Object.keys(before).length, 12 * 89)
  // O dia de cada palavra na versão anterior continua o mesmo, com o mesmo ID.
  assert.deepEqual(usual.filter(w => before[w.id] !== w.day).map(w => w.id), [])
  assert.deepEqual(Object.keys(before).filter(id => !vocab.word(id)), [])
  assert.deepEqual(all.filter(w => w.early === 'moved' && before[w.id]! <= w.day).map(w => w.id), [], 'só se antecipa')
  assert.deepEqual(all.filter(w => (w.early === 'added') === (w.id in before)).map(w => w.id), [])
  days.forEach((d, i) => { assert.ok(d.every(w => w.day === i + 1)); assert.ok(d.filter(w => w.early).length <= 3, `dia ${i + 1}`) })
  assert.ok(usual.every((w, i) => i === 0 || w.rank > usual[i - 1]!.rank))
  for (const d of [0, 90, 1.5]) assert.deepEqual(vocab.words(d), [])
})

test('gramaticais: quatro por dia desde o primeiro, em ordem de frequência, sem repetir a trilha nem ficar sem sentido', () => {
  assert.deepEqual(days.map(d => d.filter(w => w.id.startsWith('g-')).length), Array.from({ length: 89 }, (_, i) => i < 23 ? 4 : 0))
  assert.ok(grammar.every((w, i) => i === 0 || w.rank >= grammar[i - 1]!.rank))
  assert.equal(new Set([...all, ...grammar].map(w => w.lemma)).size, all.length + grammar.length)
  const wrong = (f: (w: (typeof all)[number]) => boolean) => grammar.filter(f).map(w => w.id)
  assert.deepEqual(wrong(w => w.id !== `g-${w.lemma.toLowerCase()}` || vocab.word(w.id) !== w || w.cognate || !vocab.gloss(w.lemma)), [])
  assert.deepEqual(wrong(w => ![w.meaningPt, w.sentenceEn, w.sentencePt].every(Boolean) || count(w.sentenceEn, w.form) !== 1 || w.form.toLowerCase() !== w.lemma.toLowerCase()), [])
  assert.deepEqual(wrong(w => new Set([w.meaningPt, ...w.distractorsPt]).size !== 4), [])
  assert.deepEqual(wrong(w => nearReserved(w.sentenceEn)), [])
  const s = [...all, ...grammar].map(w => w.sentenceEn)
  assert.deepEqual(s.filter((x, i) => s.indexOf(x) !== i), [])
  // Das 100 posições mais frequentes da NGSL, nenhuma fica sem cartão.
  const taught = new Set([...all, ...grammar].map(w => w.lemma.toLowerCase()))
  assert.deepEqual([...ngsl].filter(([l, r]) => r <= 100 && !taught.has(l)).map(([l]) => l), [])
})

test('blocos, falsos cognatos e cognatos: contrato com o motor de palavras', () => {
  const blocks = kind('c-'), traps = kind('f-'), cognates = Array.from({ length: 90 }, (_, i) => vocab.cognates!(i + 1))
  const cards = [...blocks, ...traps, ...cognates.flat()]
  assert.deepEqual([blocks.length, traps.length, cognates.flat().length], [144, 42, 581])
  assert.equal(days.flat().length, all.length + grammar.length + blocks.length + traps.length)
  assert.equal(new Set([...cards, ...all, ...grammar].map(w => w.id)).size, cards.length + all.length + grammar.length)
  const wrong = (f: (w: (typeof all)[number]) => boolean) => cards.filter(f).map(w => w.id)
  assert.deepEqual(wrong(w => vocab.word(w.id) !== w || new Set([w.meaningPt, ...w.distractorsPt]).size !== 4), [])
  assert.deepEqual(wrong(w => !w.form || !w.recallForm || !w.sentenceEn.includes(w.form) || !w.recallEn.includes(w.recallForm) || /[[\]|…]/.test(w.sentenceEn + w.recallEn + w.form)), [])
  assert.deepEqual(wrong(w => nearReserved(w.sentenceEn) || nearReserved(w.recallEn)), [])
  // Passam à frente das palavras mais raras do mesmo dia.
  assert.deepEqual([...blocks, ...traps].filter(w => w.rank >= Math.max(...all.filter(x => x.day === w.day).map(x => x.rank))).map(w => w.id), [])
  assert.deepEqual(blocks.filter(w => w.lemma.includes('…') !== !!w.readOnly || w.sentenceEn === w.recallEn).map(w => w.id), [])
  assert.ok([...traps, ...cognates.flat()].every(w => w.readOnly && !all.some(x => x.lemma === w.lemma)))
  assert.ok(cognates.every((d, i) => d.length === (i < 4 || (i + 1) % 30 === 0 ? 0 : 7) && d.every(w => w.cognate && w.id.startsWith('k-'))))
  assert.equal(vocab.gloss('emergencies'), 'emergência')
  const families = [...all, ...grammar].flatMap(w => w.family ?? [])
  assert.equal(families.length, 147)
  assert.ok(vocab.word('v-improve')!.family!.some(x => x.form === 'improvement'))
})

test('as dez lacunas da auditoria: cartão cedo, escrita em outra frase e uma terceira situação sem modelo', () => {
  const by: Record<string, number> = { bread: 10, breakfast: 6, bathroom: 14, hungry: 10, tired: 5, angry: 11, coffee: 8, sorry: 25, bus: 8, sister: 2 }
  for (const [lemma, day] of Object.entries(by)) {
    const w = vocab.word(`v-${lemma}`)
    assert.ok(w, lemma)
    assert.ok(w.early && w.day <= day && !w.cognate && !w.readOnly, `${lemma}: dia ${w.day}`)
    const three = [w.sentenceEn, w.recallEn, w.again?.en]
    assert.ok(three.every(Boolean) && new Set(three).size === 3, lemma)
  }
  const extra = all.flatMap(w => w.again ? [[w, w.again] as const] : [])
  assert.deepEqual(all.filter(w => w.early === 'added' && !w.again).map(w => w.id), [])
  assert.deepEqual(extra.filter(([, a]) => count(a.en, a.form) !== 1 || a.en.split(' ').length > 15 || !a.formPt || nearReserved(a.en)).map(([w]) => w.id), [])
  assert.deepEqual(extra.filter(([w, a]) => vocab.gloss(a.form) !== w.meaningPt).map(([w]) => w.id), [])
})

test('leitura fácil: vem na ordem, fora dos dias de medição, e o texto é achado pelo id', () => {
  const easy = Array.from({ length: 90 }, (_, i) => vocab.easyReads!(i + 1))
  for (const d of [2, 30, 32, 60, 62, 89, 90]) assert.deepEqual(easy[d - 1], [], `dia ${d}`)
  for (const t of easy.flat()) { assert.equal(vocab.readingById(t.id), t); assert.deepEqual([t.kind, t.questions], ['daily', []]) }
})

test('ids e lemas únicos, posição igual à da NGSL', () => {
  assert.equal(new Set(all.map(w => w.id)).size, all.length)
  assert.equal(new Set(all.map(w => w.lemma)).size, all.length)
  // 9999: fora da NGSL, escolha editorial anotada em early.ts.
  assert.deepEqual(bad(w => (ngsl.get(w.lemma) ?? (w.early === 'added' ? 9999 : -1)) !== w.rank), [])
  assert.deepEqual(bad(w => vocab.word(w.id) !== w), [])
  assert.equal(vocab.word('v-nada'), null)
})

test('todos os campos preenchidos, e a forma aparece uma só vez em cada frase', () => {
  assert.deepEqual(bad(w => [w.meaningPt, w.sentenceEn, w.sentencePt, w.form, w.recallEn, w.recallForm, w.recallPt].some(x => !x || /[[\]|]/.test(x))), [])
  assert.deepEqual(bad(w => count(w.sentenceEn, w.form) !== 1 || count(w.recallEn, w.recallForm) !== 1), [])
  assert.deepEqual(bad(w => [w.sentenceEn, w.recallEn].some(s => s.split(' ').length > 15)), [])
})

test('três distratores distintos entre si e do sentido', () => {
  const parts = (s: string) => s.toLowerCase().replace(/\(.*?\)/g, '').split(/[,;]/).map(x => x.trim()).filter(Boolean)
  assert.deepEqual(bad(w => w.distractorsPt.length !== 3 || new Set(w.distractorsPt).size !== 3), [])
  assert.deepEqual(bad(w => w.distractorsPt.some(d => parts(d).some(x => parts(w.meaningPt).includes(x)))), [])
})

test('nenhuma frase repetida nem próxima do material reservado', () => {
  const s = all.flatMap(w => [w.sentenceEn, w.recallEn])
  assert.deepEqual(s.filter((x, i) => s.indexOf(x) !== i), [])
  assert.deepEqual(bad(w => nearReserved(w.sentenceEn) || nearReserved(w.recallEn)), [])
})

test('glossário cobre lemas, formas usadas e flexões, sem inventar', () => {
  assert.deepEqual(bad(w => vocab.gloss(w.lemma) !== w.meaningPt || !vocab.gloss(w.form) || !vocab.gloss(w.recallForm)), [])
  const of = (lemma: string) => all.find(w => w.lemma === lemma)!.meaningPt
  const forms: Record<string, string> = {
    went: 'go', Going: 'go', goes: 'go', children: 'child', stopped: 'stop', running: 'run', studies: 'study', tried: 'try', making: 'make', bigger: 'big',
    easiest: 'easy', women: 'woman', offered: 'offer', lying: 'lie', watches: 'watch', played: 'play', seen: 'see', 'friend’s': 'friend', "company's": 'company',
  }
  for (const [form, lemma] of Object.entries(forms)) assert.equal(vocab.gloss(form), of(lemma), form)
  for (const x of ['', 'goed', 'runing', 'xyz', 'constructor']) assert.equal(vocab.gloss(x), null, x)
  // Sentido próprio da forma, e calendário.
  const own = { united: 'unido', building: 'prédio, construção', buildings: 'prédio', pleased: 'contente', later: 'mais tarde, depois', used: 'usado, usou; costumava (used to)', Friday: 'sexta-feira', May: 'pode ser que; maio (May)' }
  for (const [form, sense] of Object.entries(own)) assert.equal(vocab.gloss(form), sense, form)
})

test('glossário recorre ao complemento fora da trilha; a trilha vence, salvo nas contrações', () => {
  const extra = { the: 'o, a, os, as', "it's": 'é, está', 'It’s': 'é, está', "can't": 'não poder, não conseguir' }
  for (const [form, sense] of Object.entries(extra)) assert.equal(vocab.gloss(form), sense, form)
  const forms = new Set(readings.flatMap(r => [r.title, ...r.paragraphs]).flatMap(t => t.toLowerCase().replace(/’/g, "'").match(/[a-z]+(?:'[a-z]+)*/g) ?? []))
  const known = [...forms].filter(f => vocab.gloss(f)).length
  console.log(`# formas conhecidas: ${known} de ${forms.size}`)
  assert.ok(known / forms.size > 0.9, `${known} de ${forms.size}`)
})

test('leituras vêm do acervo', () => {
  assert.equal(vocab.readingById(vocab.reading(1)!.id), vocab.reading(1))
  const r = { id: 'r1', day: 1, kind: 'daily' as const, title: 'A', paragraphs: ['Hi.'], source: null, questions: [] }
  const v = createVocab([r])
  assert.equal(v.reading(1), r); assert.equal(v.readingById('r1'), r)
  assert.equal(v.reading(2), null); assert.equal(v.readingById('r2'), null)
})

test('cartão: o par da tradução existe uma vez só na frase, e as linhas conferidas à mão apontam para cartões que existem', () => {
  const v = createVocab()
  let paired = 0, all = 0
  for (let d = 1; d <= 89; d++) for (const w of [...v.words(d), ...v.cognates!(d)]) for (const [form, sentence] of [[w.formPt, w.sentencePt], [w.recallFormPt, w.recallPt]] as const) {
    all++
    if (!form) continue
    paired++
    assert.equal([...sentence!.matchAll(new RegExp(`(?<![\\p{L}'])${form.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}'])`, 'giu'))].length, 1, `${w.id}: ${form}`)
  }
  assert.ok(paired / all > 0.99, `${paired} de ${all}`)
  for (const row of pairs.split('\n')) assert.ok(v.word(row.split(':')[0]!), row)
  const pick = (id: string) => [v.word(id)!.formPt, v.word(id)!.recallFormPt]
  assert.equal(pick('v-go')[0], 'vou')
  assert.equal(pick('v-game')[1], 'videogame')
  assert.deepEqual(pick('k-exclude'), [null, null])
})
