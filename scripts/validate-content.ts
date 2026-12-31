// Validação do conteúdo: `node scripts/validate-content.ts [--audit]`. Nunca imprime chave de prova.
import { writeFileSync } from 'node:fs'
import Ajv2020 from 'ajv/dist/2020.js'
import type { CatalogItem, Evidence, Item } from '../src/domain/types.ts'
import { EXAM_DAYS } from '../src/domain/budget.ts'
import { gradeClosed, normalize } from '../src/domain/grading.ts'
import { combos, generatedRead, generatedWrite, model, type DayCtx } from '../src/content/build.ts'
import schema from '../src/content/data/item.schema.json' with { type: 'json' }
import { chunks, chunksIn } from '../src/content/chunks.ts'
import { days } from '../src/content/days/index.ts'
import { dayMarks, longMarks } from '../src/content/evidence.ts'
import { createContent } from '../src/content/index.ts'
import { gloss } from '../src/content/gloss.ts'
import { coverage } from './cobertura-vocabulario.ts'
import { inventory } from './explicacoes.ts'
import { skillRows, skillsFrom } from '../src/content/import.ts'
import { longs, longReads } from '../src/content/long/index.ts'
import { CHECK_WORDS, CHECKS } from '../src/content/ladders/index.ts'
import { letters } from '../src/content/letters/index.ts'
import { message, messageLength } from '../src/content/messages.ts'
import { senseSkills } from '../src/content/senses.ts'
import { timed } from '../src/content/timed.ts'
import { expand, sentences, words } from '../src/content/util.ts'
import { typed } from '../src/main/session/pick.ts'
import { createVocab } from '../src/content/vocab/index.ts'
import { casual, SLANG } from '../src/content/vocab/casual.ts'
import { readings } from '../src/content/vocab/readings.ts'

export type Report = { problems: string[]; summary: string[] }
const AjvClass = (Ajv2020 as unknown as { default?: typeof Ajv2020 }).default ?? Ajv2020
const plain = (s: string) => ` ${expand(s.replace(/[’‘]/g, "'")).toLowerCase().replace(/[^\p{L}\p{N}'$ ]+/gu, ' ').replace(/\s+/g, ' ').trim()} `
const grams = (s: string, n: number) => { const w = plain(s).trim().split(' '), r = new Set<string>(); for (let i = 0; i + n <= w.length; i++) r.add(w.slice(i, i + n).join(' ')); return r }
const overlap = (a: Set<string>, b: Set<string>) => { let k = 0; for (const g of a) if (b.has(g)) k++; return k / Math.max(1, Math.min(a.size, b.size)) }

export function validateContent(): Report {
  const problems: string[] = [], summary: string[] = []
  const bad = (where: string, field: string, why: string) => { problems.push(`${where} · ${field}: ${why}`) }
  const check: { (x: unknown): boolean; errors?: { instancePath: string; message?: string }[] | null } = new AjvClass({ allErrors: true, strict: false }).compile(schema)
  const content = createContent()
  const seen = new Map<string, string>()
  const isolated = new Map<string, boolean>()
  const near = (t: string) => { let v = isolated.get(t); if (v === undefined) isolated.set(t, v = content.nearReserved(t)); return v }

  const explained = inventory()
  problems.push(...explained.problems)
  summary.push(...explained.lines)

  const schemaOf = (item: Item) => {
    if (!check(item)) for (const e of check.errors ?? []) bad(item.id, e.instancePath || '/', e.message ?? 'esquema')
    const text = JSON.stringify({ ...item, day: item.usage === 'assessment' ? 0 : item.day }), before = seen.get(item.id)
    if (before !== undefined && before !== text) bad(item.id, 'id', 'mesmo ID com conteúdo diferente')
    seen.set(item.id, text)
  }
  const practice = (c: CatalogItem) => {
    const { item } = c, { public: pub, private: key } = item
    schemaOf(item)
    if (item.usage !== 'practice') bad(item.id, 'usage', 'item de prova na prática')
    if (/em inglês.*Escreva em inglês\.$/s.test(item.public.instructionPt)) bad(item.id, 'instructionPt', 'pede inglês duas vezes')
    // Fonte externa atribuída é prática declarada; o texto dela não é nosso.
    for (const [field, t] of [['passageEn', pub.passageEn], ['stimulus', pub.responseLocale === 'en-US' ? pub.stimulus : null], ['model', c.model?.en], ...key.examples.map((e) => ['examples', pub.responseLocale === 'en-US' ? e : null] as const)] as const) {
      if (t && near(t)) bad(item.id, field, 'próximo de material reservado')
    }
    if (c.role !== 'demo' && key.examples.length) {
      const first = key.hints[0] ? plain(key.hints[0]) : ''
      for (const e of key.examples) {
        const p = plain(e)
        if (first.includes(p) && p.trim().length > 2) bad(item.id, 'hints[0]', 'revela a resposta')
        if (pub.responseLocale === 'en-US' && !pub.options.length && item.kind !== 'reconstruct' && [pub.instructionPt, pub.stimulus ?? ''].some((t) => plain(t).includes(p))) bad(item.id, 'instructionPt', 'revela a resposta')
        if (pub.responseLocale === 'pt-BR' && plain(pub.instructionPt).includes(p) && p.trim().split(' ').length > 1) bad(item.id, 'instructionPt', 'revela a resposta')
      }
    }
    if (pub.options.length) {
      if (new Set(pub.options.map((o) => normalize(o, pub.responseLocale))).size !== pub.options.length) bad(item.id, 'options', 'opções repetidas')
      for (const o of pub.options) {
        const g = gradeClosed(item, o), right = key.examples.includes(o)
        if (!g || g.pass !== right) bad(item.id, 'options', `a correção local não confere com a chave em “${o}”`)
      }
      if (key.examples.length !== 1 || !pub.options.includes(key.examples[0]!)) bad(item.id, 'options', 'a chave não está entre as opções')
    } else for (const e of key.examples) if (gradeClosed(item, e)?.pass !== true) bad(item.id, 'examples', `a própria chave não passa: “${e}”`)
    if (item.kind === 'cloze' && !pub.stimulus?.includes('___')) bad(item.id, 'stimulus', 'sem lacuna')
    if (item.kind === 'cloze' && item.id.startsWith('g')) {
      const right = key.examples[0]!
      if (plain(pub.stimulus!.replace('___', ' ')).includes(` ${right.toLowerCase()} `)) bad(item.id, 'stimulus', `a palavra-chave “${right}” aparece fora da lacuna`)
    }
  }

  // Importação, vínculos e ciclos: skillsFrom lança com arquivo, ID e campo.
  const nodes = skillsFrom()
  if (nodes.length !== 90) bad('habilidades.json', 'nodes', `${nodes.length} de 90`)
  if (content.skills.length !== 90 + senseSkills.length) bad('sentidos.csv', 'linhas', 'sentido sem cartão')

  // Reserva
  const families = new Set<string>(), reservedPassages: string[] = []
  let assessmentItems = 0
  for (const o of [1, 7, 14, 21, 30, 45, 60, 75, 90, 'followup'] as const) for (const attempt of [0, 1]) {
    const form = content.assessment(o, attempt)
    if (!form) { if (attempt === 0) bad(`prova ${o}`, 'form', 'ausente'); continue }
    if (form.core.length !== 12) bad(form.id, 'core', `${form.core.length} de 12`)
    const [length, reply] = o === 30 ? [[90, 130], [30, 50]] : o === 60 ? [[150, 200], [45, 70]] : [[200, 260], [70, 100]]
    if (form.task.length !== (o === 30 || o === 60 || o === 90 || o === 'followup' ? 4 : 0)) bad(form.id, 'task', `${form.task.length} partes`)
    for (const a of form.task) {
      const n = a.item.public.passageEn!.split(/\s+/).length, [min, max] = a.task!.words, sample = a.item.private.examples[0]!.split(/\s+/).length
      if (n < length![0]! || n > length![1]!) bad(a.item.id, 'passageEn', `${n} palavras, faixa ${length!.join(' a ')}`)
      if (min !== reply![0] || max !== reply![1]) bad(a.item.id, 'words', `${min} a ${max}`)
      if (a.part === 'task-write' && (sample < min || sample > max)) bad(a.item.id, 'examples', `modelo com ${sample} palavras`)
    }
    for (const a of [...form.core, ...form.extended, ...form.task]) {
      assessmentItems++
      schemaOf(a.item)
      families.add(a.item.familyId)
      if (a.item.public.passageEn) reservedPassages.push(a.item.public.passageEn)
      if (a.item.private.hints.length) bad(a.item.id, 'hints', 'prova com pista')
      if (a.item.usage !== 'assessment') bad(a.item.id, 'usage', 'prova marcada como prática')
    }
  }

  // Prática por dia
  const english = new Set<string>()
  const minutes: number[] = [], passages: { id: string; day: number; g: Set<string> }[] = [], sentencesSeen = new Map<string, string>()
  const sources = new Set<string>()
  let templates = 0, authoredCount = 0
  for (let d = 1; d <= 89; d++) {
    const list = content.practice(d, 'validacao'), day = days.find((x) => x.d === d)
    if (!day || !list.length) { bad(`dia ${d}`, 'practice', 'sem conteúdo'); continue }
    const x: DayCtx = { day, skill: nodes[d - 1]!, practice: skillRows[d - 1]!.practice! }
    for (const c of list) { practice(c); if (families.has(c.item.familyId)) bad(c.item.id, 'familyId', 'família de prova na prática'); if (c.source) sources.add(c.source.label) }
    const authored = list.filter((c) => c.item.id.startsWith(`d${d}-`))
    authoredCount += authored.length
    const of = (role: string) => authored.filter((c) => c.role === role)
    if (!of('demo').length || !of('guided').length) bad(`dia ${d}`, 'demo', 'sem demonstração guiada')
    if (new Set(of('read').map((c) => c.item.public.passageEn)).size !== 2) bad(`dia ${d}`, 'textos', 'precisa de dois textos próprios')
    if (new Set(of('read').map((c) => c.context)).size !== 2) bad(`dia ${d}`, 'contextos', 'os dois textos usam o mesmo contexto')
    if (of('closed').length < 3) bad(`dia ${d}`, 'closed', 'menos de três exercícios fechados')
    if (!authored.some((c) => c.item.kind === 'compose')) bad(`dia ${d}`, 'compose', 'sem produção própria')
    if (new Set(of('transfer').map((c) => c.item.familyId)).size !== 2) bad(`dia ${d}`, 'transfer', 'precisa de duas transferências em famílias diferentes')
    if (![day.a.c, day.b.c].some((c) => !c.startsWith('técnico'))) bad(`dia ${d}`, 'contextos', 'sem contexto não técnico')
    for (const c of authored) if (c.role !== 'demo' && c.item.private.hints.length !== 3) bad(c.item.id, 'hints', 'precisa de H1 a H3')
    if (!authored.some((c) => c.item.modality === 'READ' && c.item.public.options.length)) bad(`dia ${d}`, 'read', 'nenhuma leitura com correção local')

    for (const c of list) if (c.item.public.passageEn) english.add(c.item.public.passageEn)
    for (const t of [day.a, day.b, ...timed.filter((e) => e.d === d)]) {
      for (const q of t.q) if (!t.p.includes(q.e)) bad(`dia ${d} · ${t.c}`, 'evidência', `trecho não está no texto: “${q.e}”`)
      passages.push({ id: `dia ${d} · ${t.c}`, day: d, g: grams(t.p, 5) })
    }
    for (const c of authored) {
      if (c.role === 'demo' || c.role === 'guided') continue
      const t = c.item.public.responseLocale === 'en-US' ? c.item.private.examples[0]! : null
      if (!t || c.item.kind === 'cloze' || words(t).length < 4) continue
      const other = sentencesSeen.get(plain(t))
      if (other) bad(c.item.id, 'examples', `repete ${other}`); else sentencesSeen.set(plain(t), c.item.id)
    }
    if (near(model(x))) bad(`d${d}-demo`, 'model', 'próximo de material reservado')

    // A forma pedida na instrução tem de aparecer em todas as respostas aceitas.
    const asked = (c: CatalogItem) => {
      const { instructionPt } = c.item.public, form = day.u.filter(([ask]) => instructionPt.endsWith(ask)).sort((p, q) => q[0].length - p[0].length)[0]
      if (c.item.kind === 'translate' && !form) bad(c.item.id, 'instructionPt', 'não pede nenhuma forma do dia')
      if (form && (!c.item.private.target.startsWith(form[0]) || !c.item.private.examples.every((e) => form[1].test(e)))) bad(c.item.id, 'instructionPt', `pede “${form[0]}”, mas alguma resposta não usa essa forma`)
    }
    for (const c of authored) if (c.item.modality === 'WRITE' && c.item.private.rubric === 'directed') asked(c)

    // Português montado por lacuna: “de a”, “em o”, “para senhora” denunciam emenda malfeita.
    const patched = (c: CatalogItem) => {
      const { instructionPt, stimulus, options, responseLocale } = c.item.public
      for (const t of [instructionPt, ...(responseLocale === 'pt-BR' ? options : c.item.kind === 'translate' ? [stimulus ?? ''] : [])]) {
        const m = /(?<!\p{L})(?:(?:de|em|por) (?:os?|as?|el[ea]s?)|para senhora?|a o)(?!\p{L})/iu.exec(t)
        if (m) bad(c.item.id, 'português', `“${m[0]}” em “${t}”`)
      }
    }

    // As oito variações da prática não repetem pergunta nem frase inteira entre si.
    for (const seed of ['validacao', 's', 'a', 'b', 'gerado']) {
      const said = new Map<string, string>()
      for (const c of content.practice(d, seed)) {
        if (!c.item.id.startsWith('g')) continue
        const { passageEn, instructionPt } = c.item.public, [, gi, , way] = c.item.id.split('-')
        const en = passageEn ?? (c.item.kind === 'cloze' ? c.item.public.stimulus!.replace('___', c.item.private.examples[0]!) : c.item.private.examples[0]!)
        for (const t of [...sentences(en).filter((e) => words(e).length > 2).map(plain), ...(passageEn ? [`? ${day.r[Number(gi!.slice(1))]!.q[Number(way)]![1]}`, instructionPt] : [])]) {
          const other = said.get(t)
          if (other && other !== c.item.id) bad(`dia ${d}`, 'variações', `${other} e ${c.item.id} repetem “${t.trim()}”`)
          said.set(t, c.item.id)
        }
      }
    }
    for (const g of day.r) for (const [slot, ask] of g.q) if (new Set(g.s.find((e) => e.keys.includes(slot))?.rows.map((e) => e[g.s.find((x) => x.keys.includes(slot))!.keys.indexOf(slot)]![1])).size < 3) bad(`dia ${d}`, 'variações', `“${ask}” tem menos de três opções`)

    const r = combos(day.r), w = combos(day.g)
    if (r < 36 || w < 32) bad(`dia ${d}`, 'variações', `READ ${r}, WRITE ${w}`)
    templates += r + w
    // Item completo em até 400 combinações por dia; frases e isolamento, em todas.
    const parts = new Set<string>()
    for (let i = 0; i < r; i += 1) {
      const c = generatedRead(x, i, 'read')
      for (const t of sentences(c.item.public.passageEn!)) parts.add(t)
      if (i % Math.ceil(r / 400) === 0) { practice(c); patched(c) }
    }
    for (const t of parts) { english.add(t); if (near(t)) bad(`dia ${d}`, 'variações', `próximo de material reservado: “${t}”`) }
    for (let i = 0; i < w; i++) { const c = generatedWrite(x, i, 'write'); practice(c); asked(c); patched(c) }

    const base = list.reduce((s, c) => s + c.seconds, 0) / 60
    let fast = base * 0.5
    for (const m of ['READ', 'WRITE'] as const) for (let n = 0; n < 9; n++) {
      const e = content.extra(d, x.skill.id, m, 'validacao', n)
      if (!e.length) bad(`dia ${d}`, 'extra', `vazio em ${m}, pedido ${n}`)
      fast += e.reduce((s, c) => s + c.seconds, 0) / 120
    }
    minutes.push(base)
    // Aluno rápido (metade do tempo previsto) ainda tem o mínimo da sessão; revisões e pares entram por cima.
    if (base < 14 || base > 70) bad(`dia ${d}`, 'minutos', `${base.toFixed(0)} min de prática própria`)
    if (fast < 25) bad(`dia ${d}`, 'minutos', `só ${fast.toFixed(0)} min para um aluno rápido`)
  }

  // Mensagem do dia e blocos prontos
  const taught: number[] = []
  let answered = 0
  for (let d = 1; d <= 89; d++) {
    const m = message({ day: days.find((e) => e.d === d)!, skill: nodes[d - 1]!, practice: skillRows[d - 1]!.practice! })
    if (!m) { if (d !== 30 && d !== 60) bad(`dia ${d}`, 'message', 'sem mensagem do dia'); continue }
    const [min, max] = messageLength(d), [a, b] = [m.main, m.sister].map((c) => grams(c.item.private.examples[0]!, 4))
    if (m.main.item.familyId === m.sister.item.familyId || overlap(a!, b!) > 0.15) bad(m.sister.item.id, 'examples', 'a resposta da primeira resolve a segunda')
    if (m.main.item.public.passageEn) answered++
    // A mensagem nasce do texto do dia: as expressões oferecidas têm de estar nele.
    const { reuse } = letters.get(d)!.main, source = longs.find((t) => t.day === d && t.part === 'a')?.passage.toLowerCase() ?? ''
    if (!reuse.length || reuse.length > 3) bad(m.main.item.id, 'expressões', `${reuse.length} do texto do dia, de 1 a 3`)
    for (const e of reuse) if (!source.includes(e.toLowerCase())) bad(m.main.item.id, 'expressões', `“${e}” não está no texto do dia`)
    for (const c of [m.main, m.sister]) {
      const { id, private: key } = c.item, en = key.examples[0]!, n = words(en).length
      practice(c)
      if (families.has(c.item.familyId)) bad(id, 'familyId', 'família de prova na prática')
      if (n < min || n > max) bad(id, 'examples', `${n} palavras, pedidas de ${min} a ${max}`)
      if (key.facts.length < 2 || key.facts.length > 4) bad(id, 'facts', `${key.facts.length} informações`)
      if (!key.facts.some((f) => f.critical)) bad(id, 'facts', 'nenhuma parte obrigatória')
      if (key.hints.length !== (c === m.main ? 3 : 0)) bad(id, 'hints', 'pistas só na primeira mensagem')
      passages.push({ id, day: d, g: grams(en, 5) })
      english.add(en)
      taught.push(n)
    }
    if (!chunksIn(m.main.item.private.examples[0]!, d).length) bad(m.main.item.id, 'hints', 'nenhum bloco conhecido ajuda nesta mensagem')
  }
  if (answered < taught.length / 4) bad('mensagens', 'passageEn', `só ${answered} dias com mensagem recebida`)
  if (new Set(chunks.map((c) => c.id)).size !== chunks.length) bad('chunks.ts', 'id', 'repetido')
  for (const c of chunks) {
    english.add(c.sentenceEn)
    if (!c.meaningPt || !c.sentencePt || c.day < 1 || c.day > 89) bad(c.id, 'campos', 'incompletos')
    if (!chunksIn(c.sentenceEn, c.day).includes(c)) bad(c.id, 'sentenceEn', 'não usa o bloco')
    if (near(c.sentenceEn)) bad(c.id, 'sentenceEn', 'próximo de material reservado')
  }

  // Leitura extra
  const CHECK = [2, 32, 62, 89], size = (t: { paragraphs: string[] }) => words(t.paragraphs.join(' ')).length
  const checkSizes = readings.filter((t) => t.kind === 'check').map(size)
  if (readings.length !== 89 || new Set(readings.map((t) => t.id)).size !== 89 || readings.some((t, i) => t.day !== i + 1)) bad('readings.ts', 'day', 'precisa de um texto por dia, 1 a 89, com ID único')
  if (Math.max(...checkSizes) > Math.min(...checkSizes) * 1.05) bad('readings.ts', 'check', `extensões diferentes: ${checkSizes.join(', ')}`)
  for (const t of readings) {
    const n = size(t), expected = 80 + (t.day - 1) * 4.2
    if ((t.kind === 'check') !== CHECK.includes(t.day)) bad(t.id, 'kind', 'medição fora do dia combinado')
    if (t.kind === 'daily' && (n < expected * 0.7 || n > expected * 1.4)) bad(t.id, 'paragraphs', `${n} palavras, esperadas cerca de ${expected.toFixed(0)}`)
    for (const p of [t.title, ...t.paragraphs]) if (near(p)) bad(t.id, 'paragraphs', 'próximo de material reservado')
    passages.push({ id: t.id, day: t.day, g: grams(t.paragraphs.join(' '), 5) })
    if (t.kind === 'daily') { for (const p of t.paragraphs) english.add(p); if (t.questions.length) bad(t.id, 'questions', 'texto diário não tem pergunta'); continue }
    if (t.questions.length !== 6 || t.questions.filter((q) => q.critical).length !== 1) bad(t.id, 'questions', 'precisa de seis perguntas, uma crítica')
    if (new Set(t.questions.map((q) => q.answer)).size < 2) bad(t.id, 'answer', 'a posição da resposta certa não varia')
    for (const q of t.questions) {
      if (q.options.length !== 4 || new Set(q.options).size !== 4 || !q.options[q.answer]) bad(q.id, 'options', 'precisa de quatro opções distintas e uma chave válida')
      if (plain(q.promptPt).includes(plain(q.options[q.answer] ?? '?'))) bad(q.id, 'promptPt', 'revela a resposta')
    }
  }

  // Inglês informal: só nome próprio e apelido ficam sem sentido no glossário.
  const NAMES = new Set('OMAR Leo Nina Kevin Gary Paul Dana Omar Priya Jo Tony Kat Joan Carl Rob Ray Night Flights Jess Marcy Dan Ruth Walter Sunny'.split(' '))
  const casualGloss = createVocab().gloss
  // Leitura fácil: volume do dia somando o que já existia (docs/METODO.md) e todo texto com sentido no glossário.
  const vocab = createVocab(), easyMonths = [0, 0, 0]
  for (let d = 1; d <= 89; d++) {
    if (CHECK.includes(d) || d === 30 || d === 60) continue
    const easy = vocab.easyReads!(d), extra = easy.reduce((n, t) => n + size(t), 0), goal = d < 30 ? 400 : d < 60 ? 700 : 1000
    const have = extra + size(vocab.reading(d)!) + casual.filter((t) => t.day === d).reduce((n, t) => n + size(t), 0)
    easyMonths[Math.floor(d / 30)]! += extra
    if (have < goal * 0.85) bad(`dia ${d}`, 'easyReads', `${have} palavras de leitura extra, meta de ${goal}`)
    for (const t of easy) for (const p of [t.title, ...t.paragraphs]) { english.add(p); if (near(p)) bad(t.id, 'paragraphs', 'próximo de material reservado') }
    for (const w of [...vocab.words(d), ...vocab.cognates!(d)]) { english.add(w.sentenceEn); english.add(w.recallEn) }
  }
  const longSize = (d: number, easy: boolean): [number, number] => (easy ? (d < 60 ? [50, 90] : [90, 180]) : d < 30 ? [40, 90] : d < 60 ? [80, 180] : [150, 250])
  const choice = [[0, 0], [0, 0], [0, 0]]
  for (const t of longs) {
    const id = `l${t.day}.${t.part}`, n = words(t.passage).length, [min, max] = longSize(t.day, t.part === 'ea'), month = choice[Math.floor(t.day / 30)]!
    if (n < min || n > max) bad(id, 'passage', `${n} palavras, esperadas ${min} a ${max}`)
    if (t.q.length < 3 || t.q.length > 5) bad(id, 'q', `${t.q.length} perguntas`)
    for (const w of t.passage.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) ?? []) if (/^\p{Ll}/u.test(w) && !casualGloss(w)) bad(id, w, 'sem sentido em português')
    t.q.forEach((q, i) => {
      month[0]! += q.o ? 1 : 0; month[1]!++
      if (q.o && q.o.length !== 3) bad(id, q.q, 'precisa de três opções')
      if (!t.passage.includes(q.e)) bad(id, q.q, 'o trecho não está no texto')
      // Sem Claude, a tela mostra modelo e trecho de cada pergunta antes da seguinte.
      for (const later of t.q.slice(i + 1)) if (plain(q.e).includes(plain(later.e)) || plain(q.x ?? '').includes(plain(later.x ?? later.o![0]!))) bad(id, q.q, 'entrega a resposta de uma pergunta seguinte')
    })
  }
  const tech = longs.filter((t) => t.part === 'c').length, main = longs.filter((t) => t.part !== 'ea').length
  if (tech < main * 0.25) bad('textos corridos', 'programação', `${tech} de ${main}, meta de um quarto`)
  for (const t of longs) if (t.day % 30 === 0) bad(`l${t.day}.${t.part}`, 'day', 'dia de prova não tem texto corrido')
  choice.forEach(([o, n], i) => { if (o! / n! > [0.6, 0.45, 0.3][i]!) bad(`textos corridos, mês ${i + 1}`, 'options', `${o} de ${n} perguntas com opções`) })
  for (const { d } of days) {
    if (d % 30 === 0) continue
    const r = longReads({ day: days.find((e) => e.d === d)!, skill: nodes[d - 1]!, practice: skillRows[d - 1]!.practice! })
    const [main, easy] = [r?.main.length ?? 0, r?.easy.length ?? 0]
    if (main < (d < 30 ? 1 : 2) || easy !== (d < 30 ? 0 : 1)) bad(`dia ${d}`, 'longReads', `${main} textos e ${easy} versões fáceis`)
    for (const c of [...r?.main ?? [], ...r?.easy ?? []].flat()) practice(c)
  }
  if (casual.length !== 30 || new Set(casual.map((t) => t.id)).size !== 30) bad('casual.ts', 'id', 'precisa de 30 textos com ID único')
  casual.forEach((t, i) => {
    const n = size(t), expected = 85 + i * 8.5
    if (t.day < 25 || t.day > 89 || (i && t.day < casual[i - 1]!.day)) bad(t.id, 'day', 'fora de ordem ou antes do dia 25')
    if (n < 80 || n > 350 || n < expected * 0.75 || n > expected * 1.25) bad(t.id, 'paragraphs', `${n} palavras, esperadas cerca de ${expected.toFixed(0)}`)
    for (const p of [t.title, t.paragraphs.join(' '), ...t.paragraphs]) if (near(p)) bad(t.id, 'paragraphs', 'próximo de material reservado')
    passages.push({ id: t.id, day: t.day, g: grams(t.paragraphs.join(' '), 5) })
    // O recorte de palavra é o mesmo da tela de leitura.
    for (const p of [t.title, ...t.paragraphs]) for (const [w] of p.replace(/^[a-z0-9_]+(?=:)/, '').matchAll(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)) {
      if (/\p{L}/u.test(w) && !NAMES.has(w.replace(/['’]s$/, '')) && !casualGloss(w)) bad(t.id, w, 'sem sentido em português')
    }
  })
  for (const e of SLANG.trim().split(/;\s*/)) {
    const [w, pt] = e.split('=') as [string, string]
    if (!pt || casualGloss(w) !== pt) bad('casual.ts', w, 'explicação vazia, repetida ou encoberta por outro sentido')
  }

  // Glossário: toda palavra que aparece em minúscula fora de citação de outra língua. Nomes próprios ficam de fora.
  const lower = new Set<string>()
  for (const t of english) for (const m of t.matchAll(/(?<![\p{L}\p{N}'’-])\p{Ll}+(?:['’-]\p{L}+)*/gu)) lower.add(m[0])
  const NOT_ENGLISH = new Set(['da', 'das', 'de'])
  for (const w of lower) if (!NOT_ENGLISH.has(w) && !gloss(w, null as never)) bad('glossário', w, 'sem sentido em português')

  for (let i = 0; i < passages.length; i++) for (let j = i + 1; j < passages.length; j++) if (overlap(passages[i]!.g, passages[j]!.g) > 0.15) bad(passages[i]!.id, 'texto', `quase duplicado de ${passages[j]!.id}`)
  for (const p of passages) for (const t of reservedPassages) if (overlap(p.g, grams(t, 5)) > 0.05) bad(p.id, 'texto', 'próximo de um caso reservado')

  // Sentidos e pares experimentais
  for (const s of senseSkills) for (const m of ['READ', 'WRITE'] as const) for (let n = 0; n < 12; n++) { const c = content.review(s.id, m, 'validacao', n); if (c) practice(c); else bad(s.id, 'review', 'vazio') }
  const micro = new Set<string>()
  let pairs = 0
  for (const seed of ['validacao', 's', 'a', 'b']) {
    micro.clear()
    // Cada programa tem uma semente só: o ID precisa ser único dentro dela.
    for (const id of seen.keys()) if (id.startsWith('mp-')) seen.delete(id)
    for (let d = 8; d <= 75; d++) for (const m of ['READ', 'WRITE'] as const) for (const p of content.methodPairs(d, m, seed)) {
      pairs++
      for (const t of [p.first, p.second]) {
        if (micro.has(t.microTarget)) bad(p.id, 'microTarget', 'reutilizado'); micro.add(t.microTarget)
        for (const c of [t.a, t.b, t.probe, t.probe30]) if (c) practice(c)
        if (Math.abs(t.a.seconds - t.b.seconds) > 0.2 * Math.max(t.a.seconds, t.b.seconds)) bad(p.id, 'seconds', 'diferença acima de 20%')
        if ([t.a, t.b].some((c) => c.item.familyId === t.probe.item.familyId)) bad(p.id, 'probe', 'mesma família do treino')
      }
    }
  }

  if (sources.size !== 8) bad('fontes-externas.json', 'prática', `${sources.size} de 8`)
  if (!content.assessment(90)?.extended.some((a) => a.source)) bad('fontes-externas.json', 'reserva', 'fonte do dia 90 sem atribuição')

  summary.push(
    `${seen.size} itens distintos conferidos no esquema: ${authoredCount} escritos dia a dia, ${templates} variações por molde, ${assessmentItems} de prova.`,
    `89 dias de prática, de ${Math.min(...minutes).toFixed(0)} a ${Math.max(...minutes).toFixed(0)} minutos previstos por dia, antes de revisões, pares e extras.`,
    `${nodes.length} habilidades sem ciclo, ${senseSkills.length} sentidos com cartão, ${pairs / 4} pares experimentais por semente, ${sources.size + 1} fontes atribuídas.`,
    `${readings.length} textos extras, sendo ${checkSizes.length} medições de ${Math.min(...checkSizes)} a ${Math.max(...checkSizes)} palavras. ${lower.size} formas em inglês com sentido no glossário.`,
    `${longs.length} textos corridos, com ${longs.reduce((n, t) => n + t.q.length, 0)} perguntas; com opções, ${choice.map(([o, n]) => `${Math.round(100 * o! / n!)}%`).join(', ')} por mês.`,
    `Leitura fácil: ${easyMonths.map((n) => n.toLocaleString('pt-BR')).join(', ')} palavras por mês.`,
    `${casual.length} textos informais, de ${Math.min(...casual.map(size))} a ${Math.max(...casual.map(size))} palavras, do dia ${casual[0]!.day} ao ${casual.at(-1)!.day}.`,
    `${taught.length} tarefas da mensagem do dia, com exemplos de ${Math.min(...taught)} a ${Math.max(...taught)} palavras, ${answered} dias respondendo a alguém, e ${chunks.length} blocos prontos.`,
  )
  // Escada de Frases e medição semanal (docs/ESCADA.md).
  const trained = new Set<string>()
  let climbs = 0
  for (let d = 1; d <= 90; d++) for (const l of content.ladders?.(d) ?? []) {
    climbs++
    for (const c of [...l.rungs, l.back, l.week]) { practice(c); for (const e of c.item.private.examples) trained.add(plain(e)) }
    l.rungs.slice(1).forEach((c, i) => { if (c.item.kind !== 'translate') return; let k = 0; const before = words(plain(l.rungs[i]!.item.public.stimulus!)); for (const w of words(plain(c.item.public.stimulus!))) if (w === before[k]) k++; if (k < before.length) bad(c.item.id, 'stimulus', 'o degrau não contém o anterior') })
  }
  // Do treino 19 ao 89, todo dia comum tem uma sequência e as duas voltas. O que falta aparece pelo número do treino.
  const eligible = Array.from({ length: 71 }, (_, i) => i + 19).filter((d) => !EXAM_DAYS.includes(d)), covered: number[] = []
  let returns = 0
  for (const d of eligible) {
    const xs = content.ladders!(d), { main, sister } = content.message!(d)!
    if (!xs.length) bad(`treino ${d}`, 'escada', 'sem escada')
    else covered.push(d)
    for (const l of xs) {
      returns += 2
      const said = (c: CatalogItem) => grams(c.item.private.examples[0]!, 4), near4 = (a: CatalogItem, b: CatalogItem) => overlap(said(a), said(b)) > 0.3
      if (near4(l.week, l.rungs.at(-1)!)) bad(l.week.item.id, 'examples', 'a volta repete a escada em vez de trazer situação nova')
      for (const c of [...l.rungs, l.week]) for (const m of [main, sister]) if (near4(c, m)) bad(c.item.id, 'examples', `parecido com a mensagem ${m.item.id}`)
    }
  }
  for (let n = 1; n <= CHECKS; n++) content.check!(n, 1).forEach((c, i) => {
    practice(c)
    const [first] = c.item.private.examples
    if (i < CHECK_WORDS.length && words(first!).length !== CHECK_WORDS[i]) bad(c.item.id, 'examples', `modelo com ${words(first!).length} palavras, esperado ${CHECK_WORDS[i]}`)
    if (c.item.private.examples.some((e) => trained.has(plain(e)))) bad(c.item.id, 'examples', 'frase da medição aparece no treino')
  })
  summary.push(`escadas: ${climbs}; medições: ${CHECKS}`)
  summary.push(`escada do treino 19 ao 89: ${eligible.length} dias elegíveis, ${covered.length} cobertos, ${returns} voltas; sem escada por ser prova: ${EXAM_DAYS.filter((d) => d > 18 && d < 90).join(', ')}`)

  // Palavra que o treino manda escrever antes de ensinar (docs/VOCABULARIO.md). Aparecer em história não conta.
  const { early } = coverage(content)
  for (const e of early) if (e.treatment === 'none') bad(e.item, e.lemma, 'exigida antes do cartão, sem pista nem glossário')
  summary.push(`vocabulário: ${early.length} exigências antes do cartão, todas com pista ou glossário; ${new Set(early.map((e) => e.lemma)).size} palavras`)
  // O que cada pergunta prova (src/content/evidence.ts). Só a específica credita ou debita; a ambígua não conta nada e fica à vista aqui.
  const kinds = new Map<string, Record<Evidence, number>>(), doubts: string[] = []
  const proof = new Map<string, { families: Set<string>; typed: number }>()
  const count = (group: string, c: CatalogItem) => {
    // O exemplo é só leitura guiada: não prova nada.
    if (c.role === 'demo') return
    const { item } = c, k = c.evidence!, key = `${item.skillId}|${item.modality}`
    const row = kinds.get(group) ?? { specific: 0, general: 0, optional: 0, ambiguous: 0 }
    row[k]++
    kinds.set(group, row)
    if (k === 'ambiguous') doubts.push(item.id)
    if ((k === 'optional') !== (item.private.rubric === 'writing' && !item.id.startsWith('med'))) bad(item.id, 'evidence', `${k} não combina com a correção ${item.private.rubric}`)
    if (k !== 'specific' || c.role === 'guided') return
    const x = proof.get(key) ?? { families: new Set<string>(), typed: 0 }
    x.families.add(item.familyId.replace(/^(g\d+\.[rw]\d+)\..*/, '$1'))
    if (!item.public.options.length || typed(c)) x.typed++
    proof.set(key, x)
  }
  const fits = (id: string, letters: string | undefined, n: number) => { if (letters?.length !== n || /[^egx]/.test(letters)) bad(id, 'evidence', `${letters?.length ?? 0} classificações para ${n} perguntas`) }
  for (const day of days) {
    const d = day.d, x: DayCtx = { day, skill: nodes[d - 1]!, practice: skillRows[d - 1]!.practice! }, marks = dayMarks.get(d), t = timed.find((e) => e.d === d)
    fits(`d${d}-a`, marks?.a, day.a.q.length); fits(`d${d}-b`, marks?.b, day.b.q.length); fits(`d${d}-timed`, marks?.timed, t?.q.length ?? 0)
    for (const c of content.practice(d, 'inventario')) if (!/^(?:g|SRC|s-)/.test(c.item.id)) count(c.item.modality === 'READ' ? 'textos do dia' : c.item.private.rubric === 'writing' ? 'escrita livre' : 'exercícios de escrita', c)
      else if (c.item.id.startsWith('SRC')) count('trechos autênticos', c)
    for (const l of longs.filter((e) => e.day === d)) fits(`l${d}-${l.part}`, longMarks.get(`${d}-${l.part}`), l.q.length)
    const long = longReads(x)
    for (const c of [...long?.main.flat() ?? [], ...long?.easy.flat() ?? []]) count('textos corridos', c)
    const letter = content.message?.(d)
    for (const c of letter ? [letter.main, letter.sister] : []) count('mensagens', c)
    // Uma combinação de cada molde e lacuna basta: a classe é a mesma em todas.
    let at = 0
    for (const g of day.r) { for (let way = 0; way < g.q.length; way++) count('moldes de leitura', generatedRead(x, at + way, 'read')); at += combos([g]) }
    at = 0
    for (const g of day.g) { count('moldes de escrita', generatedWrite(x, at, 'write')); count('moldes de escrita', generatedWrite(x, at + 1, 'write')); at += combos([g]) }
    for (const l of content.ladders?.(d) ?? []) for (const c of [...l.rungs, l.back, l.week]) count('escadas e medições', c)
  }
  for (let n = 1; n <= CHECKS; n++) for (const c of content.check!(n, 1)) count('escadas e medições', c)
  for (const k of senseSkills) for (const m of ['READ', 'WRITE'] as const) for (let n = 0; n < 6; n++) count('sentidos de verbos', content.review(k.id, m, 'inventario', n)!)
  for (const k of content.skills) for (const m of ['READ', 'WRITE'] as const) {
    if (k.day === 90) continue
    const x = proof.get(`${k.id}|${m}`)
    if ((x?.families.size ?? 0) < 2) bad(k.id, m, `${x?.families.size ?? 0} situações que dependem da habilidade, mínimo 2`)
    if (!x?.typed) bad(k.id, m, 'nenhuma pergunta que dependa da habilidade pode ser respondida sem opções')
    for (let n = 0; n < 12; n++) if (content.review(k.id, m, 'inventario', n)?.evidence !== 'specific' && !(m === 'WRITE')) bad(k.id, m, 'revisão com pergunta que não mede a habilidade')
  }
  const total = (k: Evidence) => [...kinds.values()].reduce((n, r) => n + r[k], 0)
  const line = (r: Record<Evidence, number>) => `${r.specific} específicas, ${r.general} gerais, ${r.optional} opcionais, ${r.ambiguous} ambíguas`
  summary.push(
    `O que as respostas provam: ${line({ specific: total('specific'), general: total('general'), optional: total('optional'), ambiguous: total('ambiguous') })}.`,
    ...[...kinds].map(([group, r]) => `  ${group}: ${line(r)}`),
    `  ambíguas, que nunca contam: ${doubts.join(', ') || 'nenhuma'}`,
    `  cobertura: ${['READ', 'WRITE'].map((m) => { const n = [...proof].filter(([k]) => k.endsWith(m)).map(([, x]) => x.families.size); return `${n.length} habilidades em ${m === 'READ' ? 'leitura' : 'escrita'}, de ${Math.min(...n)} a ${Math.max(...n)} situações` }).join('; ')}`,
  )

  return { problems: [...new Set(problems)], summary }
}

/** Três exercícios por dia: um escrito à mão, uma variação de leitura e uma de escrita. */
export function auditSample(day: number): CatalogItem[] {
  const list = createContent().practice(day, 'auditoria')
  const own = list.filter((c) => c.item.id.startsWith(`d${day}-`) && (c.role === 'closed' || (c.role === 'write' && c.item.kind === 'translate')))
  return [own[day % own.length]!, list.find((c) => c.item.id.startsWith(`g${day}-r`))!, list.find((c) => c.item.id.startsWith(`g${day}-w`))!]
}
function audit(summary: string[]): string {
  const cell = (c: CatalogItem) => `\`${c.item.id}\` ${(c.item.public.passageEn ?? c.item.public.stimulus ?? '').slice(0, 90).replace(/\|/g, '/')}`
  const rows = Array.from({ length: 89 }, (_, i) => `| ${i + 1} | ${auditSample(i + 1).map(cell).join(' | ')} |`)
  return `# Auditoria do conteúdo

Gerado por \`node scripts/validate-content.ts --audit\`. **Nenhuma pessoa revisou este conteúdo.** A autoria e a leitura crítica foram feitas por IA (Claude Opus 5.6). Naturalidade, dificuldade e ganho de aprendizagem ainda dependem de uma pessoa fluente e do uso real.

## Conferido automaticamente em todo o acervo

${summary.map((s) => `- ${s}`).join('\n')}
- Esquema de cada item, IDs únicos, vínculos e ciclos entre habilidades.
- Cobertura por dia: demonstração, prática guiada, dois textos em contextos diferentes, três ou mais exercícios fechados, produção própria, duas transferências em famílias diferentes e variações.
- Isolamento das provas: família e texto (7 palavras seguidas, frase curta igual ou pares de palavras com semelhança de 0,7 ou mais) em prática, modelos, exemplos, sentidos, pares e leitura extra.
- Frases repetidas e textos quase duplicados. Nas oito variações da prática, nenhuma pergunta ou frase inteira se repete em cinco sementes.
- Forma pedida presente em todas as respostas aceitas.
- Resposta revelada no enunciado ou na primeira pista.
- Textos corridos: extensão por mês, proporção de perguntas com opções, trecho literal, três opções, e nenhuma resposta-modelo ou trecho que entregue a pergunta seguinte.
- Leitura fácil: volume do dia, todas as palavras com sentido no glossário e distância do material reservado.
- Mensagem do dia: extensão do exemplo dentro da faixa pedida, duas a quatro informações, um bloco de apoio já apresentado e situação irmã com resposta diferente.
- Trecho de apoio presente no texto, em todas as perguntas escritas à mão.
- Chaves fechadas corrigidas pelo próprio corretor do aplicativo, inclusive as opções erradas.
- Minutos previstos por dia e volume para quem responde na metade do tempo.
- Fontes autênticas com atribuição, medições de leitura com a mesma extensão e glossário das passagens.

## Lido pela IA

As 8 variações da prática e as 6 primeiras extras de cada um dos 89 dias (1.246 exercícios), uma a uma, em uma semente fixa. As frases traduzidas, os consertos e as reescritas escritos à mão, com a instrução e a primeira resposta, e todas as lacunas escritas à mão. O programa real sorteia outra semente: usa os mesmos moldes e palavras, mas em outras combinações, que só passaram pela conferência automática.

O que essa leitura mudou na versão 2.2.1:

- Instrução: cada frase pede só a forma que a resposta usa. Antes, todas repetiam a instrução geral do dia. O validador recusa um item em que alguma resposta aceita não use a forma pedida.
- Variações: 356 moldes novos no lugar dos 178 antigos, dois de leitura e dois de escrita por dia. As oito da prática alternam molde, pessoa, assunto e pergunta.
- Nome repetido: pronome a partir da segunda frase.
- Combinações sem lógica: palavras que dependem uma da outra variam juntas ("roses" só com "sold any").
- Português artificial e traduções trocadas ("banco" para table).
- Opções: 33 lacunas escritas à mão tinham opção absurda ou mais de uma resposta possível.

O que mudou na versão 2.3:

- Textos corridos, mensagens do dia, blocos, falsos cognatos e cognatos: redigidos por Claude Sonnet 5.6 a partir de um padrão aprovado e lidos inteiros por Claude Opus 5.6, que corrigiu fatos, fusos, opções e pedidos que dependiam de um texto fora da tela.
- Leitura fácil: redigida por Sonnet, com revisão cruzada entre dois redatores. O Opus leu só uma amostra, cerca de um terço dos 223 textos. Depois, cinco revisores de IA que não escreveram o conteúdo leram inteiros os textos fáceis, as mensagens e os textos corridos: 381 apontamentos, quase todos aceitos, em geral palavra da lista forçada ou calque do português.

Ainda há combinações corretas, mas pouco prováveis na vida real. O aluno pode relatar uma questão na própria tela.

## Limites conhecidos

- O isolamento compara palavras e não ideias. Um texto com o mesmo tema e outras palavras passa.
- As perguntas das quatro medições de leitura não têm trecho de apoio registrado. A equivalência entre elas é de extensão, estrutura e tipo de pergunta, sem calibração com leitores.
- Leitura fácil: nas duas primeiras semanas, 95% de palavras conhecidas é impossível com um acervo que ainda está no começo. O critério usado na escrita foi de 75% nos dias 6 a 14, 85% nos dias 15 a 30, 92% no segundo mês e 95% no terceiro, contando como conhecida a palavra já apresentada, a cognata e a que apareceu em três dias anteriores. Nos dias 1 a 5 não houve mínimo.
- O glossário traz um sentido por palavra, o mais usado nos textos. Não leva em conta a frase.

## Amostra

| Dia | Escrito à mão | Variação de leitura | Variação de escrita |
|---|---|---|---|
${rows.join('\n')}
`
}

if (import.meta.main) {
  const { problems, summary } = validateContent()
  for (const s of summary) console.log(s)
  if (problems.length) {
    console.error(`\n${problems.length} problema(s):`)
    for (const p of problems) console.error(`- ${p}`)
    process.exitCode = 1
  } else {
    console.log('Conteúdo válido.')
    if (process.argv.includes('--audit')) writeFileSync(new URL('../docs/auditoria-conteudo.md', import.meta.url), audit(summary))
  }
}
