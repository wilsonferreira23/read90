// Cobertura do vocabulário por palavra e sentido, só da prática: provas e medições ficam de fora (docs/VOCABULARIO.md).
// Uso: node scripts/cobertura-vocabulario.ts [pasta]
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createContent } from '../src/content/index.ts'
import { gloss } from '../src/content/gloss.ts'
import { missing, needsOf, withWords } from '../src/content/needs.ts'
import type { CatalogItem, ContentStore } from '../src/domain/types.ts'
import { createVocab, familyOf } from '../src/content/vocab/index.ts'

export type Row = {
  lemma: string; sense: string; kind: string; card: string; cardDay: number | null; contact: number | null; required: number | null; optional: number | null
  uses: number; contexts: number; requiredTimes: number; treatment: string
}
/** Exigência obrigatória antes do cartão, com o que a tarefa oferece no lugar dele. `none` é falha do acervo. */
export type Early = { day: number; item: string; lemma: string; cardDay: number | null; treatment: 'pista' | 'glossário da escada' | 'none' }

const vocab = createVocab()
const NUMBER = /^(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\w+teen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand)$/
const CALENDAR = /^(?:(?:mon|tues|wednes|thurs|fri|satur|sun)days?|january|february|april|june|july|august|september|october|november|december)$/
const TYPES: Record<string, string> = { g: 'funcional', c: 'bloco', f: 'falso cognato', k: 'cognato' }

export function coverage(content: ContentStore, dayOf = (id: string) => vocab.word(id)?.day ?? null): { rows: Row[]; early: Early[] } {
  const rows = new Map<string, Row & { places: Set<string> }>(), early: Early[] = []
  const cards = new Map(Array.from({ length: 89 }, (_, i) => [...vocab.words(i + 1), ...vocab.cognates!(i + 1)]).flat().map(w => [w.lemma.toLowerCase(), w]))
  const at = (raw: string): (Row & { places: Set<string> }) | null => {
    const w = raw.toLowerCase(), card = familyOf(w) ?? cards.get(w), sense = card?.meaningPt ?? gloss(w, null as never)
    if (!sense) return null
    const lemma = card?.lemma ?? w
    let r = rows.get(lemma)
    if (!r) rows.set(lemma, r = {
      lemma, sense, kind: w.includes("'") ? 'contração' : NUMBER.test(w) ? 'número' : CALENDAR.test(w) ? 'calendário' : TYPES[card?.id[0] ?? ''] ?? 'conteúdo', card: card?.id ?? '', cardDay: card ? dayOf(card.id) : null,
      contact: null, required: null, optional: null, uses: 0, contexts: 0, requiredTimes: 0, treatment: '', places: new Set(),
    })
    return r
  }
  const min = (a: number | null, b: number) => a === null ? b : Math.min(a, b)
  const read = (text: string | null | undefined, day: number, place: string, field: 'contact' | 'optional' = 'contact') => {
    for (const [i, m] of [...(text ?? '').replace(/[’‘]/g, "'").matchAll(/[a-z]+(?:'[a-z]+)*/gi)].entries()) {
      // Nome próprio: maiúscula no meio da frase e sem sentido no acervo.
      if (i && /^[A-Z]/.test(m[0]) && !familyOf(m[0])) continue
      const r = at(m[0])
      if (!r) continue
      r[field] = min(r[field], day); r.uses++; r.places.add(place)
    }
  }
  const taught = (day: number) => (id: string) => { const d = dayOf(id); return d !== null && d <= day }
  const item = (c: CatalogItem, day: number) => {
    const { public: p, private: k } = c.item, place = c.context || c.item.familyId
    read(p.passageEn, day, place); read(c.model?.en, day, place)
    if (p.responseLocale === 'en-US') read(p.stimulus, day, place)
    if (k.rubric === 'writing') read(k.examples[0], day, place, 'optional')
    const hint = withWords(c, taught(day)).item.private.hints[0] ?? '', given = new Set(c.ladder?.gloss.flatMap(g => g.en.toLowerCase().split(/\s+/)))
    for (const n of needsOf(c.item)) {
      const r = at(n.en)
      if (n.only && r) { r.required = min(r.required, day); r.requiredTimes++ }
    }
    for (const n of missing(c.item, taught(day))) if (n.only) {
      const how = given.has(n.en.toLowerCase()) ? 'glossário da escada' : hint.includes(`${n.en} = ${n.pt}`) ? 'pista' : 'none'
      early.push({ day, item: c.item.id, lemma: n.en, cardDay: n.id ? dayOf(n.id) : null, treatment: how })
    }
  }
  for (let d = 1; d <= 89; d++) {
    for (const c of content.practice(d, 'cobertura')) item(c, d)
    for (const l of content.ladders?.(d) ?? []) for (const c of [...l.rungs, l.back, l.week]) item(c, d)
    const m = content.message?.(d)
    for (const c of m ? [m.main, m.sister] : []) if (c) item(c, d)
    const long = content.longReads?.(d)
    for (const c of [...long?.main ?? [], ...long?.easy ?? []].flat()) read(c.item.public.passageEn, d, c.item.familyId)
    for (const t of [vocab.reading(d), ...vocab.easyReads!(d)]) if (t && t.kind !== 'check') read(t.paragraphs.join('\n'), d, t.id)
  }
  for (const r of rows.values()) {
    const own = early.filter(e => e.lemma.toLowerCase() === r.lemma.toLowerCase())
    r.treatment = own.length ? [...new Set(own.map(e => e.treatment))].join(' e ') : r.required !== null ? 'cartão antes' : r.card ? 'cartão' : 'só glossário'
  }
  return { rows: [...rows.values()].map(({ places, ...r }) => ({ ...r, contexts: places.size })).sort((a, b) => (a.required ?? 99) - (b.required ?? 99) || b.uses - a.uses), early }
}

if (import.meta.main) {
  const { rows, early } = coverage(createContent())
  const head: (keyof Row)[] = ['lemma', 'sense', 'kind', 'card', 'cardDay', 'contact', 'required', 'optional', 'uses', 'contexts', 'requiredTimes', 'treatment']
  const csv = <T extends object>(keys: (keyof T)[], xs: T[]) => `${[keys, ...xs.map(x => keys.map(k => String(x[k] ?? '')))].map(l => l.map(v => /[",]/.test(String(v)) ? `"${String(v).replaceAll('"', '""')}"` : v).join(',')).join('\n')}\n`
  if (process.argv[2]) {
    writeFileSync(join(process.argv[2], 'cobertura-vocabulario.csv'), csv(head, rows))
    writeFileSync(join(process.argv[2], 'exigencias-antes-do-cartao.csv'), csv(['day', 'item', 'lemma', 'cardDay', 'treatment'], early))
  }
  const by = (k: (e: Early) => string) => Object.entries(Object.groupBy(early, k)).map(([n, x]) => `${n}: ${x!.length}`).join('; ')
  console.log(`${rows.length} palavras; ${rows.filter(r => r.required !== null).length} exigidas em alguma tarefa dirigida, ${rows.filter(r => r.required !== null && r.card).length} delas com cartão.`)
  console.log(`Exigências antes do cartão: ${early.length} (${by(e => e.treatment)}), de ${new Set(early.map(e => e.lemma)).size} palavras.`)
}
