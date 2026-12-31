import type { CatalogItem, Evidence, Item, ItemKind, ItemRole, Skill } from '../domain/types.ts'
import type { C, Day, Form, GenRead, GenWrite, Q, Slots, Text, Timed, W } from './authoring.ts'
import { dayNote, ruleOf } from './explain/index.ts'
import { evidenceOf } from './evidence.ts'
import { starts } from './starts.ts'
import { cap, hash, permute, sentences, shuffle, variants, words } from './util.ts'

export type SkillSource = { day: number; id: string; practice?: { model: string; instructionPt: string; exampleEn: string; explanationPt: string } }
export type DayCtx = { day: Day; skill: Skill; practice: NonNullable<SkillSource['practice']> }

export const difficultyOf = (day: number) => (day <= 15 ? 1 : day <= 30 ? 2 : day <= 45 ? 3 : day <= 75 ? 4 : 5)
/** Faixa de extensão do PRD §5.1: referência de trabalho, nunca nota. */
export function lengthOf(day: number): [number, number] | null {
  return day < 8 ? null : day <= 15 ? [20, 50] : day <= 30 ? [50, 100] : day <= 45 ? [80, 150] : day <= 60 ? [100, 180] : day <= 75 ? [120, 220] : [150, 300]
}
const readSeconds = (en: string) => Math.round(words(en).length * 0.6)

type Spec = {
  id: string; family: string; skillId: string; day: number; modality: Item['modality']; kind: ItemKind; role: ItemRole; seconds: number; context: string
  instruction: string; passage?: string | null; stimulus?: string | null; locale: Item['public']['responseLocale']; options?: string[]
  rubric: Item['private']['rubric']; target: string; examples: string[]; facts: string[]; critical?: boolean; exhaustive: boolean; hints: string[]; errors?: string[]
  explanation: string; group?: string | null; model?: CatalogItem['model']; micro: string; source?: CatalogItem['source']; evidence?: Evidence
}
export function make(s: Spec): CatalogItem {
  return {
    item: {
      version: '1', id: s.id, day: s.day, usage: 'practice', familyId: s.family, skillId: s.skillId, modality: s.modality, difficulty: difficultyOf(s.day), kind: s.kind,
      public: { instructionPt: s.instruction, passageEn: s.passage ?? null, stimulus: s.stimulus ?? null, responseLocale: s.locale, options: s.options ? shuffle(s.options, s.id) : [] },
      private: {
        rubric: s.rubric, target: s.target, examples: [...new Set(s.examples)], facts: s.facts.map((f, i) => ({ id: `f${i + 1}`, meaningPt: f.replace(/^\?/, ''), critical: !f.startsWith('?') && (s.critical ?? true) })),
        exhaustive: s.exhaustive, hints: s.hints, criticalErrors: s.errors ?? ['Inverter ou negar o sentido', 'Trocar pessoa, número ou prazo informado'],
      },
    },
    role: s.role, seconds: s.seconds, microTarget: `${s.skillId}/${s.micro}`, model: s.model ?? null, explanationPt: s.explanation,
    passageGroup: s.group ?? null, context: s.context, source: s.source ?? null, evidence: s.evidence ?? evidenceOf(s.id, s.rubric, s.micro.split('.').at(-1)!),
  }
}

const quote = (s: string) => `“${s.replace(/\.$/, '')}”`
export function readHints(passage: string, evidence: string): string[] {
  const all = sentences(passage)
  const at = passage.indexOf(evidence)
  let pos = 0, n = 0
  for (const [i, s] of all.entries()) { const k = passage.indexOf(s, pos); if (k <= at) n = i; pos = k + s.length }
  if (all.length === 1) {
    const list = passage.split(' '), comma = list.findLastIndex((w) => w.endsWith(',')), half = list.slice(comma < 0 ? list.length >> 1 : comma + 1)
    return ['É uma frase só: veja quem aparece e o que vem depois.', `Olhe também a parte ${quote(half.slice(0, 3).join(' ').replace(/[.,!?]$/, '') + '…')}.`, `A resposta está neste trecho: ${quote(evidence)}.`]
  }
  const start = evidence.split(' ').slice(0, evidence.split(' ').length > 5 ? 3 : 2).join(' ')
  return [
    `A resposta está na ${n + 1}ª frase do texto.`,
    `Releia a partir de ${quote(start.replace(/[.,!?]$/, '') + '…')}.`,
    `A resposta está neste trecho: ${quote(evidence)}.`,
  ]
}
export function question(c: { id: string; family: string; day: number; skillId: string; context: string; role: ItemRole; group: string | null; micro: string; first: boolean; critical?: boolean; source?: CatalogItem['source'] }, passage: string, q: Q): CatalogItem {
  const open = q.f !== undefined
  return make({
    ...c, modality: 'READ', kind: q.i ? 'read_infer' : open ? 'read_meaning' : 'read_fact', seconds: (c.first ? readSeconds(passage) : 0) + (open ? 60 : 25),
    instruction: q.q, passage, locale: 'pt-BR', options: open ? undefined : q.o, rubric: 'facts', target: q.i ? 'Inferir com apoio do texto.' : open ? 'Explicar com as próprias palavras o que o texto diz.' : 'Localizar a informação pedida no texto.',
    examples: open ? [q.x] : [q.o[0]!], facts: open ? q.f : [q.o[0]!], exhaustive: !open, hints: readHints(passage, q.e), explanation: `O texto diz: ${quote(q.e)}`,
  })
}
function text(x: DayCtx, key: 'a' | 'b', t: Text): CatalogItem[] {
  const family = `d${x.day.d}.${key}`
  return t.q.map((q, i) => question({ id: `d${x.day.d}-${key}${i + 1}`, family, day: x.day.d, skillId: x.skill.id, context: t.c, role: 'read', group: family, micro: `read.${key}${i + 1}`, first: i === 0 }, t.p, q))
}

const analog = (x: DayCtx, form: Form | undefined, right: string) => {
  const rule = form && !form[1].test(model(x)) ? ruleOf({ day: x.day.d, right, from: null }) : null
  return rule ? `Lembre: ${rule.home}` : `Exemplo parecido: ${quote(model(x))}.`
}
/** Primeira forma do dia presente em todas as respostas dadas. */
export const formOf = (day: Day, answers: string[]): Form | undefined => day.u.find(([, seen]) => answers.every((a) => seen.test(a)))
export const model = (x: DayCtx) => x.day.model ?? x.practice.model
export function writing(x: DayCtx, w: W, o: { id: string; family: string; role: ItemRole; kind: ItemKind; length: boolean; micro: string; /** chave em starts.ts; sem ela, sem pistas */ start?: string }): CatalogItem {
  const len = o.length ? lengthOf(x.day.d) : null
  const start = o.start && starts.get(o.start)
  if (o.start && !start) throw new Error(`sem começo para ${o.start}`)
  const form = formOf(x.day, [w.x[0]!])
  return make({
    ...o, day: x.day.d, skillId: x.skill.id, modality: 'WRITE', seconds: 60 + Math.round(words(w.x[0]!).length * 4), context: w.c,
    instruction: `${w.i}${/ingl[eê]s/i.test(w.i) ? '' : ' Escreva em inglês.'}${len ? ` Cerca de ${len[0]} a ${len[1]} palavras.` : ''}`,
    stimulus: w.s ?? null, locale: 'en-US', rubric: 'writing', target: `Cumprir o pedido com clareza. Forma de apoio do dia, opcional: ${x.skill.pattern}.`,
    examples: w.x.flatMap(variants), facts: w.f, exhaustive: false,
    hints: start ? [...start, analog(x, form, w.x[0]!)] : [],
    explanation: '',
  })
}
function directed(x: DayCtx, o: { id: string; family: string; kind: ItemKind; role: ItemRole; seconds: number; instruction: string; stimulus: string | null; answers: string[]; meaning: string; options?: string[]; exhaustive?: boolean; micro: string; context: string; ask?: true }): CatalogItem {
  const answers = o.options ? o.answers : o.answers.flatMap(variants)
  const right = o.stimulus?.includes('___') ? o.stimulus.replace('___', o.answers[0]!) : o.answers[0]!
  const rule = ruleOf({ day: x.day.d, right, from: o.options || o.kind === 'correct' ? o.stimulus : null, ...o.options ? { rivals: o.options.filter((a) => a !== o.answers[0]) } : {} })
  const form = formOf(x.day, o.options && o.stimulus ? [o.stimulus.replace('___', o.answers[0]!)] : answers)
  return make({
    ...o, instruction: o.ask && form ? `${o.instruction} ${form[0]}` : o.instruction, day: x.day.d, skillId: x.skill.id, modality: 'WRITE', locale: 'en-US', rubric: 'directed',
    target: form ? `${form[0]}${x.day.u.length === 1 ? ` Padrão: ${x.skill.pattern}.` : ''}` : 'Seguir a instrução do exercício e manter o sentido.',
    examples: answers, facts: [o.meaning], exhaustive: o.exhaustive ?? false, hints: x.day.own?.[o.id] ?? (rule ? [rule.ask, x.day.h[1], `Exemplo parecido: ${quote(rule.example)}. ${rule.home}`] : [x.day.h[0], x.day.h[1], analog(x, form, o.answers[0]!)]), explanation: rule?.own ?? '',
  })
}
const DIRECTIVES = new Set([46, 47, 48, 57, 59, 61, 62, 73, 74, 75, 76, 77, 78, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89])

function closed(x: DayCtx, c: C, i: number): CatalogItem {
  const base = { id: `d${x.day.d}-c${i + 1}`, family: `d${x.day.d}.c${i + 1}`, role: 'closed' as const, micro: `closed.${i + 1}`, context: 'exercício' }
  if (c[0] === 'gap') {
    const [, stimulus, right, ...wrong] = c
    return directed(x, { ...base, kind: 'cloze', seconds: 25, instruction: 'Escolha a opção que completa a frase.', stimulus, answers: [right], options: [right, ...wrong], exhaustive: true, meaning: `A frase completa é ${quote(stimulus.replace('___', right))}` })
  }
  if (c[0] === 'fix') return directed(x, { ...base, kind: 'correct', seconds: 45, instruction: 'A frase tem um erro. Reescreva a frase inteira em inglês, corrigida.', stimulus: c[1], answers: c.slice(2), meaning: 'Corrigir o erro e manter o sentido da frase' })
  return directed(x, { ...base, kind: 'transform', seconds: 45, instruction: c[1], stimulus: c[2], answers: c.slice(3), meaning: `Fazer a mudança pedida (${c[1].replace(/\.$/, '').toLowerCase()}) sem alterar o resto` })
}

/** Tudo o que foi escrito à mão para o dia, em ordem didática. */
export function authored(x: DayCtx): CatalogItem[] {
  const { day: d } = x, n = d.d, m = model(x), note = dayNote(n)
  const demo = make({
    id: `d${n}-demo`, family: `d${n}.demo`, skillId: x.skill.id, day: n, modality: 'WRITE', kind: 'reconstruct', role: 'demo', seconds: 40, context: 'exemplo', micro: 'demo',
    instruction: 'Veja como funciona. Depois você escreve.', locale: 'en-US', rubric: 'directed', target: `Padrão: ${x.skill.pattern}.`,
    examples: [m], facts: ['Ler o exemplo antes de produzir'], exhaustive: false, hints: [], explanation: note, model: { en: m, notePt: note },
  })
  const dir = DIRECTIVES.has(n) && !d.guided, [intent, answer] = d.guided ?? [x.practice.instructionPt, x.practice.exampleEn]
  const guided = directed(x, {
    id: `d${n}-guided`, family: `d${n}.guided`, kind: 'translate', role: 'guided', seconds: 70, context: 'primeira aplicação', micro: 'guided',
    ask: true, instruction: dir ? `${intent} Escreva em inglês.` : 'Escreva em inglês.', stimulus: dir ? null : intent, answers: [answer], meaning: intent,
  })
  const [t1, t2] = d.t
  return [
    demo, guided, ...text(x, 'a', d.a), ...d.cl.map((c, i) => closed(x, c, i)),
    ...d.tl.map(([pt, ...en], i) => directed(x, { id: `d${n}-w${i + 1}`, family: `d${n}.w${i + 1}`, kind: 'translate', role: 'write', seconds: 60, context: 'frase dirigida', micro: `write.${i + 1}`, ask: true, instruction: 'Escreva em inglês.', stimulus: pt, answers: en, meaning: pt })),
    ...text(x, 'b', d.b),
    writing(x, d.w, { id: `d${n}-compose`, family: `d${n}.compose`, role: 'write', kind: 'compose', length: true, micro: 'compose', start: `${n}w` }),
    writing(x, t1, { id: `d${n}-t1`, family: `d${n}.t1`, role: 'transfer', kind: 'transfer', length: false, micro: 'transfer.1', start: `${n}t1` }),
    writing(x, t2, { id: `d${n}-t2`, family: `d${n}.t2`, role: 'transfer', kind: 'transfer', length: false, micro: 'transfer.2', start: `${n}t2` }),
  ]
}

export function timedItems(x: DayCtx, t: Timed): CatalogItem[] {
  const family = `d${t.d}.timed`
  return [
    ...t.q.map((q, i) => question({ id: `d${t.d}-timed${i + 1}`, family, day: t.d, skillId: x.skill.id, context: t.c, role: 'timed-read', group: family, micro: `timed.${i + 1}`, first: i === 0, critical: i === 0 }, t.p, q)),
    writing(x, t.w, { id: `d${t.d}-timedw`, family: `d${t.d}.timedw`, role: 'timed-write', kind: 'compose', length: false, micro: 'timed.write', start: `${t.d}k` }),
  ]
}

// ---------- Variações por molde ----------
const HE = new Set('Abel Adão Adriel Artur Ayrton Baltasar Bento Bernardo Breno Caio Cássio Ciro Davi Dimas Domingos Edgar Edson Fábio Félix Fred Gustavo Hassan Hugo Igor Ivan Joel Jonas Júnior Leandro Leo Luan Marcos Miguel Milton Moacir Nilo Noel Nuno Otto Raul Ravi Renan Ricardo Tales Tim Tomás Wagner Zeca'.split(' '))
const SHE = new Set('Helena Joana Yara Alba Aline Alma Amélia Aurora Beatriz Cecília Celeste Clara Dalva Dirce Dora Ester Eunice Gabi Gláucia Ingrid Irma Judite Kátia Lara Laura Leandra Lígia Lívia Lorena Marisa Mirela Moema Nadia Nair Noemi Olívia Otávia Rosa Selma Sílvia Sônia Sueli Suzana Tarsila Teresa Valéria Wanda Zélia Zuleica'.split(' '))
type Values = Record<string, [en: string, pt: string]>
const size = (s: Slots) => s.reduce((n, g) => n * g.rows.length, 1)
/** Escolhe uma linha de cada grupo. {he}, {him} e {his} seguem a pessoa de {n}. */
function pick(s: Slots, combo: number): { v: Values; rows: number[] } {
  const v: Values = {}, rows: number[] = []
  for (const g of s) { const i = combo % g.rows.length; combo = Math.floor(combo / g.rows.length); rows.push(i); g.keys.forEach((k, j) => { v[k] = g.rows[i]![j]! }) }
  const name = v.n?.[0] ?? '', she = /^(Mrs|Ms)\./.test(name) || SHE.has(name)
  if (she || name.startsWith('Mr.') || HE.has(name)) for (const [k, m, f] of [['he', 'he', 'she'], ['him', 'him', 'her'], ['his', 'his', 'her']] as const) v[k] ??= [she ? f : m, '']
  return { v, rows }
}
const put = (t: string, v: Values, lang: 0 | 1) => t.replace(/\{(\w+)\}/g, (_, k: string) => { const p = v[k]?.[lang]; if (!p) throw new Error(`lacuna sem valor: {${k}} em “${t}”`); return p })
// Duas passadas: um valor pode citar {n} ou {his}.
const fill = (t: string, v: Values, lang: 0 | 1) => put(put(t, v, lang), v, lang).replace(/(^|[.!?]\s+(?:— )?)(\p{Ll})/gu, (m) => m.toUpperCase())
const columnOf = (s: Slots, k: string) => { const g = s.find((x) => x.keys.includes(k))!, j = g.keys.indexOf(k); return g.rows.map((r) => r[j]!) }
/** Outras duas opções da mesma lacuna, distintas da correta. */
const others = (s: Slots, k: string, right: string, key: string, v: Values) => shuffle([...new Set(columnOf(s, k).map((o) => fill(o[1], v, 1)))].filter((o) => o !== right), key).slice(0, 2)

/** Cada passagem rende um item por pergunta; cada frase, um de completar e um de produzir. */
const each = (g: GenRead | GenWrite) => ('q' in g ? g.q.length : 2)
export const combos = (gens: (GenRead | GenWrite)[]) => gens.reduce((n, g) => n + size(g.s) * each(g), 0)
function locate<G extends GenRead | GenWrite>(gens: G[], index: number): { g: G; gi: number; combo: number; way: number } {
  for (const [gi, g] of gens.entries()) { const t = size(g.s) * each(g); if (index < t) return { g, gi, combo: Math.floor(index / each(g)), way: index % each(g) }; index -= t }
  throw new Error('combinação fora do intervalo')
}
/** Ordem de uso das variações: a próxima é sempre a que menos repete o que já saiu. As perguntas que medem a habilidade vêm antes; com `only`, só elas. */
export function arrange(gens: (GenRead | GenWrite)[], key: string, measures?: (g: GenRead, gi: number, way: number) => boolean, only = false): (n: number) => number {
  const general = (index: number) => { const { g, gi, way } = locate(gens, index); return !!measures && 'q' in g && !measures(g, gi, way) }
  const own = only ? Array.from({ length: combos(gens) }, (_, i) => i).filter((i) => !general(i)) : null
  const total = own?.length ?? combos(gens), pool = Math.min(total, 240), used = new Map<string, number>(), order: number[] = []
  const drawn = (n: number) => { const i = permute(n, total, key); return own ? own[i]! : i }
  // Repetir uma frase inteira ou uma pergunta incomoda mais do que repetir uma palavra.
  const weights = Array.from({ length: pool }, (_, n) => {
    const index = drawn(n), { g, gi, combo, way } = locate(gens, index), { v, rows } = pick(g.s, combo)
    const traits: [string, number][] = [[`${gi}`, 3], [`${gi}?${way}`, 40], ...rows.map((r, i): [string, number] => [`${gi}/${i}/${r}`, 1])]
    for (const t of sentences(fill('q' in g ? g.p : g.en, v, 0))) if (words(t).length > 2) traits.push([t, 20])
    // Menos que uma frase repetida: sem outra pergunta nova da habilidade, entra uma geral.
    return { index, traits, late: general(index) ? 10 : 0 }
  })
  // Só até a posição pedida: um treino usa poucas, e ordenar as 240 de cada dia anterior parava a tela por 1 s.
  const extend = () => {
    let best = 0, least = Infinity
    for (const [i, c] of weights.entries()) { const score = c.traits.reduce((n, [t, w]) => n + w * (used.get(t) ?? 0), c.late); if (score < least) { least = score; best = i } }
    const [next] = weights.splice(best, 1)
    order.push(next!.index)
    for (const [t] of next!.traits) used.set(t, (used.get(t) ?? 0) + 1)
  }
  return (n) => {
    if (n % total >= pool) return drawn(n)
    while (order.length <= n % total) extend()
    return order[n % total]!
  }
}
export function generatedRead(x: DayCtx, index: number, role: ItemRole): CatalogItem {
  const { g, gi, combo, way } = locate(x.day.r, index)
  const { v } = pick(g.s, combo), n = x.day.d, id = `g${n}-r${gi}-${combo}-${way}`
  const passage = fill(g.p, v, 0), [slot, ask] = g.q[way]!, right = fill(v[slot]![1], v, 1)
  const evidence = sentences(passage)[sentences(fill(`${g.p.slice(0, g.p.indexOf(`{${slot}}`))}x`, v, 0)).length - 1]!
  return make({
    id, family: `g${n}.r${gi}.${combo % g.s[0]!.rows.length}`, day: n, skillId: x.skill.id, modality: 'READ', kind: 'read_fact', role, seconds: readSeconds(passage) + 25, context: 'variação',
    instruction: fill(ask, v, 1), passage, locale: 'pt-BR', options: [right, ...others(g.s, slot, right, id, v)].map(cap), rubric: 'facts', target: 'Localizar a informação pedida no texto.',
    examples: [cap(right)], facts: [cap(right)], exhaustive: true, hints: readHints(passage, evidence), explanation: `O texto diz: ${quote(evidence)}`, micro: `gen.r${gi}.${slot}`,
  })
}
export function generatedWrite(x: DayCtx, index: number, role: ItemRole): CatalogItem {
  const { g, gi, combo, way } = locate(x.day.g, index)
  const { v } = pick(g.s, combo), n = x.day.d, id = `g${n}-w${gi}-${combo}-${way}`
  const en = fill(g.en, v, 0), pt = fill(g.pt, v, 1)
  const base = { id, family: `g${n}.w${gi}.${combo % g.s[0]!.rows.length}`, role, micro: `gen.w${gi}`, context: 'variação' }
  if (way === 0) {
    const [right, ...wrong] = g.gap as [string, ...string[]]
    const stimulus = en.replace(new RegExp(`(?<![\\p{L}'])${right}(?![\\p{L}'])`, 'u'), '___')
    return directed(x, { ...base, kind: 'cloze', seconds: 30, instruction: `Escolha a opção que completa a frase com este sentido: ${quote(pt)}`, stimulus, answers: [right], options: [right, ...wrong], exhaustive: true, meaning: pt })
  }
  if (hash(id) % 2 && sentences(en).length === 1 && words(en).length <= 12) {
    const parts = en.replace(/[.?!]$/, '').split(' '), slot = v[/^\{(\w+)\}/.exec(g.en)?.[1] ?? '']?.[0] ?? ''
    // A maiúscula entregaria o começo da frase; nome próprio e I ficam como são.
    if (!/^I(?:'|$)/.test(parts[0]!) && (!/^\p{Lu}/u.test(slot) || /^(?:the|an?|my|our|your|his|her|their|some|all|every|everyone|on|yesterday,|last|gas|internet|fish|save|wash|turn|write|take|ask|lock|cut|paint|cook|draw|fill|read|count|check|taste)$/i.test(parts[0]!))) parts[0] = parts[0]!.toLowerCase()
    return directed(x, { ...base, kind: 'reconstruct', seconds: 45, instruction: `Monte em inglês, com todas as palavras: ${quote(pt)}`, stimulus: shuffle(parts, id).join(' / '), answers: [en], meaning: pt })
  }
  return directed(x, { ...base, kind: 'translate', seconds: 60, ask: true, instruction: 'Escreva em inglês.', stimulus: pt, answers: [en], meaning: pt })
}
