import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const rows = readFileSync(join(import.meta.dirname, '../../src/content/data/ngsl-1.2-stats.csv'), 'utf8').trim().split(/\r?\n/).slice(1).map(l => l.split(','))
export const ngslLemmas = rows.map(r => r[0]!.replace(/^\uFEFF/, '').toLowerCase())
/** A NGSL soma as formas no lema; quem sabe "be" ainda não lê "was". Divisão aproximada do inglês escrito comum (suposição). */
const FORMS: Record<string, Record<string, number>> = {
  be: { is: 0.3, was: 0.24, be: 0.16, are: 0.15, were: 0.08, been: 0.05, am: 0.02 }, have: { have: 0.5, had: 0.28, has: 0.22 }, do: { do: 0.55, did: 0.25, does: 0.2 },
  he: { he: 0.5, his: 0.33, him: 0.17 }, she: { she: 0.5, her: 0.5 }, they: { they: 0.5, their: 0.3, them: 0.2 }, we: { we: 0.6, our: 0.25, us: 0.15 }, you: { you: 0.8, your: 0.2 },
  i: { i: 0.7, my: 0.2, me: 0.1 }, it: { it: 0.85, its: 0.15 }, a: { a: 0.87, an: 0.13 }, this: { this: 0.78, these: 0.22 }, that: { that: 0.9, those: 0.1 },
}
/** Frequência por milhão, para a parte de um texto comum que as palavras conhecidas cobrem. */
export const ngslWeight = new Map(rows.flatMap(r => { const l = r[0]!.toLowerCase(), f = Number(r[3]); return Object.entries(FORMS[l] ?? { [l]: 1 }).map(([w, part]) => [w, f * part] as const) }))
