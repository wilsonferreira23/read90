// Encontra o conceito que explica uma frase e monta a explicação. Nada aqui dá nota nem fala com o Claude.
import type { Example, Explanation, SpokenPart } from '../../shared/api.ts'
import { type Change, type Drawing, type Level, type Place, alike, buildFrames, changes, markSentence, plainFrame } from '../../domain/explain.ts'
import { contractions } from '../../domain/grading.ts'
import { inflections } from '../vocab/inflect.ts'
import { familyOf } from '../vocab/index.ts'
import { gloss } from '../gloss.ts'
import { c01 } from './c01.ts'
import { c22 } from './c22.ts'
import { c46 } from './c46.ts'
import type { Concept } from './parts.ts'
import { sentences, words } from '../util.ts'
import { pieces } from './pieces.ts'

export type { Concept }
/** Sobe quando o texto ou a cena de algum conceito muda, para a medição não misturar versões. */
export const EXPLAIN_VERSION = 'explain-1'
export const concepts: Concept[] = [...c01, ...c22, ...c46]
const finders = new Map(concepts.map((c) => [c, new RegExp(c.when.source, 'dg')]))
export const conceptsOf = (day: number) => concepts.filter((c) => c.days.includes(day))
/** O exemplo do dia mostra no máximo três ideias, uma de cada vez. */
const taught = (day: number) => conceptsOf(day).slice(0, 3)

type Range = [number, number]
type Hit = { concept: Concept; t: Range; clue: Range | null; vars: { t: string; c: string; b: string | null } }

const SELF: Record<string, string> = { has: 'have', had: 'have', been: 'be', does: 'do', is: 'be', are: 'be', was: 'is', were: 'are' }
export function baseOf(word: string): string | null {
  const w = word.toLowerCase(), found = SELF[w] ?? familyOf(w)?.lemma.toLowerCase()
  if (found) return found === w ? null : found
  // Fora do acervo de cartões: tira a terminação e confere no glossário.
  return [[/ies$/, 'y'], [/s$/, ''], [/es$/, ''], [/ed$/, ''], [/d$/, ''], [/(.)\1ed$/, '$1'], [/ied$/, 'y'], [/er$/, ''], [/ier$/, 'y']].map(([end, to]) => w.replace(end as RegExp, to as string)).find((b) => b !== w && gloss(b) && inflections(b).includes(w)) ?? null
}
const hits = (c: Concept, sentence: string): Hit[] => [...sentence.matchAll(finders.get(c)!)].map((m) => {
  const at = m.indices!, t = at.groups?.t ?? at[0]!, clue = at.groups?.c ?? null, text = sentence.slice(...t)
  return { concept: c, t, clue, vars: { t: text, c: clue ? sentence.slice(...clue) : '', b: baseOf(text) } }
})
const touch = (a: Range, b: Range) => a[0] < b[1] && b[0] < a[1]

export type Case = {
  day: number
  right: string
  /** A frase de onde se parte: a do aluno, a do enunciado ou a que tem a lacuna. null: só há a frase certa. */
  from: string | null
  /** Só na lacuna: as opções que não servem, a escolhida primeiro. */
  rivals?: string[]
  /** Só na lacuna: a opção errada que a pessoa escolheu. */
  said?: string | undefined
  /** O enunciado manda transformar `from`, que não tem erro. */
  sound?: boolean
}
/** O conceito que explica a mudança; sem mudança, um conceito do dia presente na frase. */
export function findConcept({ day, right, from, rivals }: Case, edits: Change[]): Hit | null {
  const own = conceptsOf(day), all = [...own, ...concepts.filter((c) => !c.days.includes(day))]
  if (!edits.length) return from ? null : own.toSorted((a, b) => rivals ? Number(b.over?.source === '.') - Number(a.over?.source === '.') : 0).flatMap((c) => hits(c, right)).at(0) ?? null
  const tries = (list: Concept[], wrong: ((e: Change) => string[]) | null) => {
    for (const c of list) {
      if (c.moved && !rivals && !edits.some((e) => e.kind === 'moved')) continue
      for (const h of hits(c, right)) for (const e of edits) if (touch(h.t, e.at) && (!wrong || !c.over || wrong(e).some((r) => c.over!.test(r)))) return h
    }
    return null
  }
  // A opção escolhida explica melhor que as outras; por fim, o conceito do dia mesmo sem reconhecer a forma errada.
  return (rivals ? tries(all, () => rivals.slice(0, 1)) ?? tries(all, () => rivals) : tries(all, (e) => [e.said])) ?? tries(own, null)
}

// ---------- Texto ----------
/** No meio do recado, a palavra perde a maiúscula que só tinha por abrir a frase. */
const STARTS = /^(?:the|this|that|these|those|my|your|his|her|our|their|an?|he|she|it|we|they|you|is|are|am|was|were|do|does|did|can|could|would|should|will|every|everyone|everybody|someone|nobody|no|not|only|both|many|much|people|before|after|if|unless|when|where|who|what|which|how|there|please|to|in|on|at|by|with|without|two|three|make|keep|turn)\b/i
export function noteOf(h: Hit): string {
  const { concept: c, vars } = h
  // Sem a forma básica conhecida, a outra redação diz o mesmo sem citá-la.
  if (c.note.includes('$b') && !vars.b) return c.again
  const text = c.note.replace(/\$([tcb])/g, (_, k: 't' | 'c' | 'b') => { const v = vars[k] ?? ''; return STARTS.test(v) ? v[0]!.toLowerCase() + v.slice(1) : v })
  return text.replace(/^`\p{Ll}/u, (m) => m.toUpperCase())
}
/** `inglês` entre crases vira trecho para a voz inglesa. */
export const spokenNote = (note: string): SpokenPart[] => note.split('`').map((text, i) => ({ text, en: i % 2 === 1 })).filter((p) => p.text)
const plain = (note: string) => note.replaceAll('`', '')
const example = (line: string): Example => { const at = line.indexOf(' = '); return { en: buildFrames([line.slice(0, at)])[0]!, pt: line.slice(at + 3) } }
/** A frase que representa o conceito: o fim da cena ou, sem cena, a primeira linha em que ele aparece. */
export const lastOf = (c: Concept) => { const en = c.lines.map((l) => l.split(' = ')[0]!); return c.show?.at(-1) ?? en.find((l) => hits(c, plainFrame(l)).length) ?? en[0]! }
/** O conceito na frase do próprio exemplo. */
export const homeOf = (c: Concept): Hit => {
  const s = plainFrame(lastOf(c)), h = hits(c, s).at(-1)
  return h ?? { concept: c, t: [0, s.length], clue: null, vars: { t: '', c: '', b: null } }
}
export const homeNote = (c: Concept) => noteOf(homeOf(c))
/** A regra do dia em texto corrido, para a pista, o histórico e a dúvida ao Claude. */
export const dayNote = (day: number) => taught(day).map((c) => plain(homeNote(c))).join(' ')

/** Da correção de um texto, só a frase que mudou. `quote`: trecho marcado pelo corretor. */
export function changedSentence(text: string, fixed: string, quote: string | null): { from: string | null; right: string } | null {
  const own = sentences(text), now = sentences(fixed)
  if (now.length <= 2 && words(fixed).length <= 16) return { from: alike(text, fixed) ? text : null, right: fixed }
  const from = (quote && own.find((s) => s.includes(quote))) || own.find((s) => !now.includes(s))
  const right = from && now.filter((s) => s !== from && alike(from, s)).toSorted((a, b) => changes(from, a).length - changes(from, b).length)[0]
  return right ? { from, right } : null
}

// ---------- Cena ----------
/** O desenho só entra quando mostra o lugar de que a frase fala: na mesa é em cima; na parede, encostado de lado; “on the bus” fica sem. */
const PLACES: [Place, RegExp][] = [
  ['wall', /^on (?:[a-z]+ ){1,2}(?:wall|window|door|fridge)\b/i],
  ['on', /^on (?:[a-z]+ ){1,2}(?:table|desk|box|roof|seat|stove|shelves|ground|floor|chair|bed)\b/i],
  ['in', /^in (?:[a-z]+ ){0,2}(?:bag|box|bottle|suitcase|pocket|cup|pot|fridge|kitchen|room|classroom|office|garage|car|building|mailbox|trash|blender|drawer)\b/i],
  ['at', /^at (?:[a-z]+ ){0,2}(?:home|work|school|door|entrance|station|stop|airport|park|beach|office|bank|hotel|museum|library|theater|house|gate)\b/i],
  ['under', /^under (?:[a-z]+ ){1,2}(?:table|desk|bed|chair)\b/i],
  ['between', /^between the\b/i], ['behind', /^behind /i], ['next to', /^next to /i],
]
const drawOf = (h: Hit, sentence: string): Drawing | null => h.concept.draw ?? (h.concept.id.startsWith('place.') ? PLACES.find(([, r]) => r.test(sentence.slice(h.t[0])))?.[0] ?? null : null)
const homeDraw = (c: Concept) => drawOf(homeOf(c), plainFrame(lastOf(c)))
const more = (c: Concept, used: boolean): Explanation['more'] => ({ frames: c.show && !used ? buildFrames(c.show) : [], lines: c.lines.map(example), note: spokenNote(c.again), draw: homeDraw(c) })
/** As ideias do dia, para o exemplo antes da prática. */
export const dayScenes = (day: number): Explanation[] => taught(day).map((c) => ({
  concept: c.id, level: 2, frames: c.show ? buildFrames(c.show) : [], before: null, after: plainFrame(lastOf(c)), covers: false,
  note: spokenNote(homeNote(c)), lines: c.show ? [] : c.lines.map(example), draw: homeDraw(c), more: c.show ? more(c, true) : null,
}))

const distance = (a: string, b: string): number => {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) row = row.reduce<number[]>((next, up, j) => [...next, j ? Math.min(up + 1, next[j - 1]! + 1, row[j - 1]! + Number(a[i - 1] !== b[j - 1])) : i], [])
  return row[b.length]!
}
/** Sem conceito no catálogo: diz só o que mudou. */
function plainNote(right: string, edits: Change[], blank: boolean): string | null {
  const [e] = edits
  if (!e) return null
  if (edits.length > 1) return edits.some((x) => x.kind === 'moved') ? 'As palavras são essas. Muda a ordem.' : null
  const now = right.slice(...e.at).replace(/[.,!?;:]+$/, ''), sense = now.includes(' ') || !blank ? null : gloss(now)
  if (blank) return sense ? `Aqui cabe \`${now}\`: “${sense}”.` : `Aqui cabe \`${now}\`.`
  if (e.kind === 'extra') return `\`${e.said}\` sobra nesta frase.`
  if (e.kind === 'missing') return `Faltava \`${now}\`.`
  if (now.length > 3 && !e.said.includes(' ') && !now.includes(' ') && !familyOf(e.said) && distance(e.said, now.toLowerCase()) <= 2) return `É só a escrita: \`${now}\`.`
  if (baseOf(e.said) === now.toLowerCase() || baseOf(now) === e.said || (baseOf(now) && baseOf(now) === baseOf(e.said))) return `A palavra é essa, em outra forma: \`${now}\`.`
  return `Aqui, use \`${now}\`.`
}

/** null: as frases são diferentes demais para uma explicar a outra, ou não há nada a explicar. */
export function explain(k: Case, level: (concept: string | null) => Level): Explanation | null {
  // "Qual frase…? ___": a resposta é a frase inteira, e a pergunta não faz parte dela.
  if (/[?”] ___$/.test(k.from ?? '')) return explain({ ...k, right: k.right.slice(k.from!.length - 3), from: null }, level)
  const blank = k.from?.includes('___') ?? false
  const from = blank ? k.from!.replace('___', '_') : k.from
  // `I will` e `I'll` são a mesma coisa: não é erro nem mudança.
  const edits = from ? changes(from, k.right).filter((e) => contractions(e.said) !== contractions(k.right.slice(...e.at).toLowerCase().replace(/[.,!?;:]+$/, ''))) : []
  if (edits.length > 4) return explain({ ...k, from: null }, level)
  const hit = findConcept(k, edits), note = hit ? noteOf(hit) : plainNote(k.right, edits, blank)
  if (!note) return null
  const swaps = edits.filter((e) => e.kind !== 'extra').map((e) => ({ at: e.at, from: blank ? k.said?.toLowerCase() ?? '' : e.said }))
  const news = swaps.length ? swaps : hit ? [{ at: hit.t, from: '' }] : []
  const right = markSentence(k.right, news, hit?.clue ?? null)
  const c = hit?.concept, lv = level(c?.id ?? null)
  // Tudo acontece na frase da questão: parte da frase da pessoa ou, na questão de completar, do traço no lugar do que falta.
  // A opção errada não entra na cena: ela já está na folha. A demonstração do conceito só entra quando termina nesta frase.
  const start = !blank && from ? from : blank || lv === 2 ? plainFrame(right.replace(/\{[^}]*\}(?:\s*\{[^}]*\})*/g, '_')) : k.right
  // A demonstração já não bastou: agora, exemplos lado a lado e a outra redação. A cena fica para “Ainda não entendi”.
  const other = !!c && lv === 3, draw = hit && drawOf(hit, k.right)
  const demo = lv === 2 && c?.show && plainFrame(c.show.at(-1)!) === k.right ? c.show : null
  return {
    concept: c?.id ?? null, level: lv, frames: buildFrames(demo ?? (start !== k.right ? [start, right] : [right])), before: !demo && !blank && !k.sound ? from : null, after: k.right, covers: !!hit && edits.length === 1 && !!from,
    note: spokenNote(other ? c.again : note), lines: other ? c.lines.map(example) : c && lv === 2 && !demo && !draw ? c.lines.slice(0, 2).map(example) : [], draw,
    more: !c ? null : other ? { frames: c.show ? buildFrames(c.show) : [], lines: [], note: spokenNote(note), draw: homeDraw(c) } : more(c, !!demo),
  }
}
/** Até aqui a resposta inteira cabe numa cena; maior que isso, as partes ficam lado a lado, paradas. */
const SHORT = 16
/** Escrita com várias partes: cada pedaço do pedido ligado ao pedaço da resposta, uma ideia por vez. null: a resposta não está na tabela. */
export function explainParts(k: { day: number; id: string; right: string; asks: string[] }, level: (concept: string | null) => Level): Explanation | null {
  const texts = pieces[k.id]?.split(' | ') ?? []
  const rows = k.asks.flatMap((pt, i) => { const en = texts[i]; return en && en !== '-' ? [{ pt, en, at: k.right.indexOf(en) }] : [] })
  if (texts.length !== k.asks.length || rows.length < 2 || rows.some((r) => r.at < 0)) return null
  const all = conceptsOf(k.day).flatMap((c) => hits(c, k.right))
  // Um destaque por trecho: só o primeiro conceito do dia que aparece nele.
  const inside = (r: typeof rows[number]) => all.filter((h) => h.t[0] >= r.at && h.t[1] <= r.at + r.en.length).filter((h, _, own) => h.concept === own[0]!.concept)
  const news = (list: Hit[], by = 0) => list.map((h) => ({ at: [h.t[0] - by, h.t[1] - by] as Range, from: h.vars.b && h.vars.t.toLowerCase().startsWith(h.vars.b.slice(0, -1)) ? h.vars.b : '' }))
  const clue = (list: Hit[], by = 0): Range | null => { const c = list.find((h) => h.clue)?.clue; return c ? [c[0] - by, c[1] - by] : null }
  const moving = words(k.right).length <= SHORT && rows.every((r, i) => !i || r.at > rows[i - 1]!.at)
  // A linha final fala do último trecho que entrou, que é o que está em destaque.
  const last = inside(rows.at(-1)!)[0], hit = (moving && last) || rows.flatMap(inside).toSorted((a, b) => all.indexOf(a) - all.indexOf(b))[0], c = hit?.concept
  const scene = rows.map((r, i) => markSentence(i === rows.length - 1 ? k.right : k.right.slice(0, r.at + r.en.length), news(inside(r)), clue(inside(r)), [r.at, r.at + r.en.length]))
  if (hit && !last) scene.push(markSentence(k.right, news([hit]), hit.clue))
  return {
    concept: c?.id ?? null, level: Math.max(1, level(c?.id ?? null)) as Level, frames: moving ? buildFrames(scene) : [], asks: rows.map((r) => r.pt), before: null, after: k.right, covers: false,
    note: hit ? spokenNote(noteOf(hit)) : [], lines: rows.map((r) => ({ pt: r.pt, en: buildFrames([markSentence(r.en, news(inside(r), r.at), clue(inside(r).filter((h) => h.clue && h.clue[0] >= r.at && h.clue[1] <= r.at + r.en.length), r.at))])[0]! })),
    draw: null, more: c ? more(c, false) : null,
  }
}
/** O que o exercício pede, antes da resposta: a pergunta que aponta a pista, um exemplo de outra frase e a regra. */
export function ruleOf(k: Case): { ask: string; example: string; home: string; own: string } | null {
  if (/[?”] ___$/.test(k.from ?? '')) return ruleOf({ ...k, right: k.right.slice(k.from!.length - 3), from: null })
  const h = findConcept(k, k.from ? changes(k.from.replace('___', '_'), k.right) : []), c = h?.concept
  if (!c) return null
  const shown = [c.show?.at(-1), ...c.lines.map((l) => l.split(' = ')[0]!)].filter((s) => s !== undefined).map(plainFrame)
  return { ask: plain(c.ask), example: shown.find((s) => !k.right.includes(s)) ?? shown[0]!, home: plain(homeNote(c)), own: plain(noteOf(h)) }
}
