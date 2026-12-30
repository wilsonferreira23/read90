import { named } from '../../src/content/names.ts'
import { days } from '../../src/content/days/index.ts'
import { spokenParts } from '../../src/content/spoken.ts'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { validateContent } from '../../scripts/validate-content.ts'
import { curriculumCsv, sensesCsv } from '../../src/content/data/csv.ts'
import { curriculumFrom, parseCsv, sensesFrom, skillRows, skillsFrom } from '../../src/content/import.ts'
import { createContent } from '../../src/content/index.ts'
import { parse } from '../../src/content/moldes/index.ts'
import { reservedTexts } from '../../src/content/near.ts'
import { expand } from '../../src/content/util.ts'
import { createVocab } from '../../src/content/vocab/index.ts'
import { gradeClosed } from '../../src/domain/grading.ts'
import type { CatalogItem } from '../../src/domain/types.ts'

const report = validateContent()
const root = new URL('../../', import.meta.url)
const content = createContent()
const ORDINALS = [1, 7, 14, 21, 30, 45, 60, 75, 90, 'followup'] as const
const everyPractice = (seed: string): CatalogItem[] => Array.from({ length: 89 }, (_, i) => content.practice(i + 1, seed)).flat()

describe('importação', () => {
  it('AC32 cópias embutidas são iguais aos arquivos originais', () => {
    assert.equal(curriculumCsv, readFileSync(new URL('curriculo-90-dias.csv', root), 'utf8'))
    for (const [copy, original] of [['habilidades.json', 'material/habilidades.json'], ['provas-reservadas.json', 'material/provas-reservadas.json'], ['casos-reservados.json', 'material/casos-reservados.json'], ['fontes-externas.json', 'material/fontes-externas.json']]) {
      assert.deepEqual(JSON.parse(readFileSync(new URL(`src/content/data/${copy}`, root), 'utf8')), JSON.parse(readFileSync(new URL(original!, root), 'utf8')), copy)
    }
  })
  it('CSV com BOM, vírgula e aspas dentro do campo', () => {
    assert.deepEqual(parseCsv('\uFEFFa,b\r\n"x, y","diz ""oi"""\r\n'), [{ a: 'x, y', b: 'diz "oi"' }])
    assert.equal(curriculumFrom()[2]!.goal, 'Usar a, an e plurais')
    assert.throws(() => parseCsv('a,b\n1\n'), /linha 2/)
  })
  it('AC32 falha indica arquivo, ID e campo', () => {
    assert.throws(() => curriculumFrom(curriculumCsv.replace('\r\n5,T,', '\r\n5,X,')), /curriculo-90-dias\.csv · dia 5 · tipo/)
    assert.throws(() => skillsFrom(skillRows.map((r) => (r.day === 9 ? { ...r, goal: '' } : r))), new RegExp(`habilidades\\.json · ${skillRows[8]!.id} · goal`))
    assert.throws(() => sensesFrom(sensesCsv.replace('get.arrive', 'get.change')), /sentidos\.csv · get\.change · id/)
  })
  it('AC32 ciclo ou pré-requisito inexistente é recusado', () => {
    const cycle = skillRows.map((r) => (r.day === 3 ? { ...r, prerequisites: [skillRows[7]!.id] } : r))
    assert.throws(() => skillsFrom(cycle), /habilidades\.json · .* · prerequisites/)
  })
})

describe('banco', () => {
  it('AC32 AC21 AC48 acervo inteiro passa na validação', () => {
    assert.deepEqual(report.problems, [])
  })
  it('AC32 mesma semente repete o dia e outra semente muda as variações', () => {
    const ids = (seed: string) => content.practice(17, seed).map((c) => c.item.id)
    assert.deepEqual(createContent().practice(17, 'x'), content.practice(17, 'x'))
    assert.notDeepEqual(ids('x'), ids('y'))
  })
  it('AC32 material extra não esvazia nem repete antes de esgotar as combinações', () => {
    for (let day = 1; day <= 89; day++) for (const modality of ['READ', 'WRITE'] as const) {
      const id = content.curriculum[day - 1]!.skillId, seen = new Set(content.practice(day, 's').map((c) => c.item.id))
      for (let n = 0; n < 7; n++) {
        const batch = content.extra(day, id, modality, 's', n)
        assert.ok(batch.length > 0, `dia ${day} ${modality} ${n}`)
        for (const c of batch) { assert.ok(!seen.has(c.item.id), `${c.item.id} repetido`); seen.add(c.item.id) }
      }
    }
  })
  it('AC32 revisão existe para cada habilidade praticada e cada sentido', () => {
    for (const s of content.skills.filter((k) => k.day < 90)) for (const m of ['READ', 'WRITE'] as const) {
      assert.equal(new Set([0, 1, 2, 3, 4, 5].map((n) => content.review(s.id, m, 's', n)?.item.id)).size, 6, `${s.id} ${m}`)
    }
  })
  it('AC32 cada frase pedida usa a forma que a instrução cita', () => {
    const translate = (day: number) => everyPractice('forma').filter((c) => c.item.day === day && c.item.kind === 'translate').map((c) => c.item)
    for (const i of translate(65)) for (const e of i.private.examples) {
      const form = /\b(actually|eventually|pretend)\b/.exec(i.public.instructionPt)?.[1]
      if (form) assert.match(e, new RegExp(form, 'i'), i.id)
    }
  })
  it('AC32 as oito variações do dia não repetem pergunta nem frase inteira', () => {
    for (const seed of ['n1', 'n2', 'n3']) for (let day = 1; day <= 89; day++) {
      const items = content.practice(day, seed).filter((c) => c.item.id.startsWith('g')).map((c) => c.item)
      assert.equal(items.length, 8, `dia ${day}`)
      const lines = items.flatMap((i) => i.modality === 'READ' ? [i.public.instructionPt + i.public.stimulus, ...i.public.passageEn!.split(/(?<=[.!?])(?<!\b(?:Mr|Mrs|Ms|Dr)\.) /).filter((t) => t.split(' ').length > 2)] : [i.kind === 'cloze' ? i.public.passageEn ?? i.public.stimulus! : i.private.examples[0]!])
      assert.deepEqual(lines.filter((l, n) => lines.indexOf(l) !== n), [], `dia ${day} ${seed}`)
    }
  })
  it('AC32 variação de leitura usa pronome no lugar do nome repetido', () => {
    const texts = everyPractice('nome').filter((c) => c.item.id.startsWith('g') && c.item.modality === 'READ').map((c) => c.item.public.passageEn!)
    const common = new Set(texts.join(' ').match(/(?<![\p{L}'])\p{Ll}+/gu))
    for (const t of texts) for (const [, a, b] of t.matchAll(/(?<=^|[.!?] )(?=(\p{Lu}\p{Ll}+) [^.!?]*[.!?] (\p{Lu}\p{Ll}+) )/gu)) {
      assert.ok(a !== b || common.has(a!.toLowerCase()), t)
    }
  })
  it('AC32 molde malformado é recusado com o dia', () => {
    assert.throws(() => parse('#3\nR {a}\na+b: x+y=só um'), /dia 3 · grupo incompleto/)
    assert.throws(() => parse('#3\nW Hello.'), /dia 3 · frase sem tradução/)
  })
  it('AC15 “He’s never eaten” vale por has, e não por is', () => {
    assert.equal(expand("He's never eaten sushi."), 'He has never eaten sushi.')
    assert.equal(expand("He's here."), 'He is here.')
  })
  it('AC13 resposta em português não passa em tarefa de escrita', () => {
    const item = content.practice(17, 's').find((c) => c.item.kind === 'translate' && c.item.public.stimulus)!.item
    assert.notEqual(gradeClosed(item, item.public.stimulus!)?.pass, true)
  })
  it('AC15 formas contraída e por extenso valem nas frases dirigidas', () => {
    const item = content.practice(18, 's').find((c) => c.item.private.examples.some((e) => e.includes("didn't")))!.item
    const short = item.private.examples.find((e) => e.includes("didn't"))!
    assert.equal(gradeClosed(item, short.replace("didn't", 'did not'))?.pass, true)
  })
  it('AC55 abre sem rede', () => {
    const original = globalThis.fetch
    globalThis.fetch = () => { throw new Error('rede usada') }
    try { const c = createContent(); assert.ok(c.assessment(1) && c.practice(2, 's').length > 10) } finally { globalThis.fetch = original }
  })
})

describe('provas', () => {
  it('AC22 nove provas e o reteste com doze questões e quatro casos só em 1, 30, 60, 90 e no reteste', () => {
    for (const o of ORDINALS) for (const attempt of [0, 1]) {
      const f = content.assessment(o, attempt)!
      assert.equal(f.core.length, 12, `${o}/${attempt}`)
      assert.equal(new Set(f.extended.filter((a) => a.part.startsWith('case')).map((a) => a.caseId)).size, [1, 30, 60, 90, 'followup'].includes(o) ? 4 : 0, `${o}/${attempt}`)
    }
    assert.equal(content.assessment(7, 2), null)
    assert.equal(content.assessment(8), null)
  })
  it('AC21 AC49 nada da reserva aparece na prática, e o detector reconhece a própria reserva', () => {
    const families = new Set(ORDINALS.flatMap((o) => [0, 1].flatMap((n) => { const f = content.assessment(o, n)!; return [...f.core, ...f.extended, ...f.task].map((a) => a.item.familyId) })))
    const seen = JSON.stringify(everyPractice('reserva'))
    for (const t of reservedTexts.filter((r) => r.split(' ').length > 4)) assert.ok(!seen.includes(JSON.stringify(t).slice(1, -1)))
    for (const c of everyPractice('reserva')) assert.ok(!families.has(c.item.familyId), c.item.id)
    assert.ok(reservedTexts.filter((t) => t.split(' ').length > 4).every((t) => content.nearReserved(`Hello. ${t}`)))
    assert.equal(content.nearReserved('The purple giraffe sold umbrellas to a sleepy pirate.'), false)
  })
  it('P1 tarefa integrada: uma forma e uma paralela em 30, 60, 90 e no reteste, com textos distintos, três perguntas abertas e um pedido', () => {
    const texts: string[] = []
    for (const o of ORDINALS) for (const attempt of [0, 1]) {
      const { task } = content.assessment(o, attempt)!
      if (!([30, 60, 90, 'followup'] as unknown[]).includes(o)) { assert.deepEqual(task, []); continue }
      assert.deepEqual(task.map((a) => [a.part, a.item.kind, a.item.public.responseLocale, a.item.usage]), [
        ['task-read', 'read_meaning', 'pt-BR', 'assessment'], ['task-read', 'read_meaning', 'pt-BR', 'assessment'], ['task-read', 'read_infer', 'pt-BR', 'assessment'], ['task-write', 'compose', 'en-US', 'assessment'],
      ])
      assert.equal(new Set(task.map((a) => a.item.public.passageEn)).size, 1)
      assert.equal(new Set(task.map((a) => a.item.familyId)).size, 1)
      for (const a of task) assert.ok(!a.item.public.options.length && !a.item.private.hints.length && a.item.private.facts.every((f) => f.critical))
      texts.push(task[0]!.item.public.passageEn!)
    }
    assert.equal(new Set(texts).size, 8)
    assert.doesNotMatch(texts.join(' '), /\bMB\b|export/i, 'o exemplo da auditoria não entra em prova')
  })
  it('AC49 o relatório do validador não traz gabarito de prova', () => {
    const out = [...report.problems, ...report.summary].join('\n')
    for (const o of ORDINALS) for (const a of [...content.assessment(o)!.core, ...content.assessment(o)!.task]) for (const e of a.item.private.examples) if (e.length > 8) assert.ok(!out.includes(e))
  })
  it('AC21 campos públicos não contêm chave, pistas nem fatos', () => {
    for (const c of everyPractice('p')) assert.deepEqual(Object.keys(c.item.public).sort(), ['instructionPt', 'options', 'passageEn', 'responseLocale', 'stimulus'])
  })
})

describe('fontes, pares e leitura extra', () => {
  it('AC48 oito fontes atribuídas na prática e a nona só no dia 90', () => {
    const label = (c: { source: { label: string; url: string } | null }) => c.source && `${c.source.label} ${c.source.url}`
    const used = new Set(everyPractice('f').map(label).filter(Boolean)), last = new Set(content.assessment(90)!.extended.map(label).filter(Boolean))
    assert.equal(used.size, 8)
    assert.equal(last.size, 1)
    assert.ok(![...last].some((l) => used.has(l)))
  })
  it('pares experimentais só nos dias 8 a 75 fora das provas, com durações próximas e sem repetir alvo', () => {
    for (const m of ['READ', 'WRITE'] as const) {
      const targets: string[] = [], bands = new Map<string, number>()
      for (let d = 1; d <= 90; d++) for (const p of content.methodPairs(d, m, 'z')) {
        assert.ok(d >= 8 && d <= 75 && ![14, 21, 30, 45, 60, 75].includes(d))
        bands.set(p.band, (bands.get(p.band) ?? 0) + 1)
        for (const t of [p.first, p.second]) { targets.push(t.microTarget); assert.ok(Math.abs(t.a.seconds - t.b.seconds) <= 0.2 * Math.max(t.a.seconds, t.b.seconds)); assert.notEqual(t.probe.item.familyId, t.a.item.familyId) }
        assert.equal(p.first.difficulty, p.second.difficulty)
      }
      assert.equal(new Set(targets).size, targets.length)
      for (const n of bands.values()) assert.ok(n >= 20, `${m}: ${n} pares`)
    }
  })
  it('leitura extra tem um texto por dia e quatro medições equivalentes', () => {
    const v = createVocab()
    for (let d = 1; d <= 89; d++) assert.equal(v.reading(d)?.kind, [2, 32, 62, 89].includes(d) ? 'check' : 'daily', `dia ${d}`)
    assert.equal(v.reading(90), null)
  })
  it('mensagem do dia tem irmã sem ajuda e fica fora da prática do dia', () => {
    const c = createContent()
    assert.equal(c.message?.(30), null)
    const m = c.message?.(89)
    assert.ok(m)
    assert.deepEqual([m.main.item.kind, m.main.role, m.sister.item.kind, m.sister.role], ['compose', 'write', 'transfer', 'transfer'])
    assert.match(m.main.item.private.hints[0]!, /^Blocos que ajudam: One last thing/)
    assert.deepEqual(m.sister.item.private.hints, [])
    assert.ok(!c.practice(89, 's').some((x) => x.item.id.startsWith('m89-')))
  })
  it('textos informais ficam fora do texto do dia e saem do mesmo acervo', () => {
    const v = createVocab(), list = v.casual()
    assert.equal(list.length, 30)
    assert.deepEqual([...new Set(list.map((t) => t.topic))].sort(), ['ai', 'curiosities', 'tech', 'travel'])
    for (const t of list) { assert.equal(v.readingById(t.id), t); assert.equal(t.kind, 'daily'); assert.ok(t.day >= 25) }
    assert.equal(v.reading(25)?.id, 'read-25')
    assert.equal(v.gloss('TBH'), 'para ser sincero (to be honest)')
  })
  it('glossário entende flexão, apóstrofo tipográfico e pontuação, e devolve null se não conhece', () => {
    const item = content.practice(1, 's')[0]!.item
    assert.equal(content.gloss('stairs,', item), 'escada')
    assert.equal(content.gloss('can’t', item), content.gloss("can't", item))
    assert.equal(content.gloss('Neighbor’s', item), 'vizinho, vizinha')
    assert.equal(content.gloss('zzyzx', item), null)
  })
})

it('narração: toda explicação volta igual depois de dividida, e o inglês fica marcado', () => {
  for (const d of days) {
    const parts = spokenParts(d.ex)
    assert.equal(parts.map(p => p.text).join(''), d.ex, `dia ${d.d}`)
    // Só o dia 88 não cita nada em inglês.
    assert.equal(parts.some(p => p.en), d.d !== 88, `dia ${d.d}`)
  }
  assert.deepEqual(spokenParts('Use if com had e would.').filter(p => p.en).map(p => p.text), ['if', 'had', 'would'])
  assert.deepEqual(spokenParts('Outro texto.'), [{ text: 'Outro texto.', en: false }])
})

it('clique em palavra: todo texto do acervo tem resposta, e nome de pessoa é dito como nome', () => {
  const c = createContent(), v = createVocab(), texts = new Set<string>()
  const add = (x: { item: { public: { passageEn: string | null } } }) => { if (x.item.public.passageEn) texts.add(x.item.public.passageEn) }
  for (let d = 1; d <= 90; d++) {
    for (const seed of ['a', 'b']) c.practice(d, seed).forEach(add)
    const long = c.longReads!(d)
    if (long) [...long.main, ...long.easy].flat().forEach(add)
    for (const r of [v.reading(d), ...v.easyReads!(d)]) if (r) texts.add(r.paragraphs.join('\n'))
  }
  for (const r of v.casual!()) texts.add(r.paragraphs.join('\n'))
  const mute = new Set<string>()
  for (const t of texts) for (const w of t.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)!) if (!v.gloss(w) && !named(w)) mute.add(w)
  assert.deepEqual([...mute], [])
  assert.equal(named('Otto'), 'nome de pessoa')
  assert.equal(named("Otto's"), 'nome de pessoa')
  assert.equal(named('230'), 'número')
  assert.equal(named('Quixeramobim'), 'parece nome próprio, de pessoa, lugar ou marca')
  assert.equal(named('zzyzx'), null)
  assert.match(v.gloss('Ms')!, /^senhora/)
})
