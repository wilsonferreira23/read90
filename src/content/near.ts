import provas from './data/provas-reservadas.json' with { type: 'json' }
import casos from './data/casos-reservados.json' with { type: 'json' }
import fontes from './data/fontes-externas.json' with { type: 'json' }
import { spareCore, spareCases } from './spare.ts'
import { tasks } from './tasks.ts'
import { expand, sentences } from './util.ts'

const NUM = new Set('one two three four five six seven eight nine ten eleven twelve noon'.split(' '))
function norm(s: string): string[] {
  return expand(s.replace(/[’‘]/g, "'")).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/)
    .filter(Boolean).map((w) => (NUM.has(w) || /\d/.test(w) ? '#' : w))
}
const grams = (t: string[], n: number) => { const r = new Set<string>(); for (let i = 0; i + n <= t.length; i++) r.add(t.slice(i, i + n).join(' ')); return r }

/** Todo o texto reservado em inglês. Nunca sai do processo principal nem vai à IA. */
export const reservedTexts: string[] = [
  ...provas.flatMap((f) => f.items.flatMap((i) => [i.public.source, i.private.exampleEn])),
  ...spareCore.flatMap((f) => f.flatMap((i) => [i.source, i.exampleEn])),
  ...[...casos, ...spareCases].flatMap((c) => [c.readPublic.passage, c.private.sampleAnswer]),
  ...fontes.filter((f) => f.usage === 'holdout').flatMap((f) => [f.passage, f.private.sampleAnswer]),
  ...Object.values(tasks).flat().flatMap((t) => [t.passage, t.sample]),
].filter((s): s is string => !!s)

const reserved = reservedTexts.flatMap((t) => sentences(t).map(norm))
const exact = new Set(reserved.filter((t) => t.length >= 3).map((t) => t.join(' ')))
const long = new Set(reserved.flatMap((t) => [...grams(t, 7)]))
const byBigram = reserved.filter((t) => t.length >= 5).map((t) => grams(t, 2))

function nearSentence(s: string): boolean {
  const t = norm(s)
  if (t.length >= 3 && exact.has(t.join(' '))) return true
  for (const g of grams(t, 7)) if (long.has(g)) return true
  if (t.length < 5) return false
  const b = grams(t, 2)
  return byBigram.some((r) => { let k = 0; for (const g of b) if (r.has(g)) k++; return (2 * k) / (b.size + r.size) >= 0.7 })
}
const seen = new Map<string, boolean>()
/** 7-grama em comum, frase curta idêntica ou bigramas com Dice ≥ 0,7. */
export function nearReserved(text: string): boolean {
  return sentences(text).some((s) => {
    let v = seen.get(s)
    if (v === undefined) {
      // shortcut: o cache é esvaziado ao encher, trocar por LRU se a IA gerar volume grande.
      if (seen.size > 50_000) seen.clear()
      seen.set(s, v = nearSentence(s))
    }
    return v
  })
}
