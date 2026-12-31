import type { Item } from '../domain/types.ts'
import { extraGloss } from './gloss-more.ts'
import { createVocab } from './vocab/index.ts'

const vocab = createVocab()
/** Glossário EN→PT da prática e dos textos extras. Sentido mais útil da palavra; null quando desconhecida. */
export function gloss(word: string, _item?: Item): string | null {
  const w = word.trim().replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '')
  // Formas com apóstrofo (it's, can't) têm entrada própria; senão o corte do final daria o sentido errado.
  return (/['’]/.test(w) ? extraGloss(w) : null) ?? vocab.gloss(w) ?? extraGloss(w)
}
