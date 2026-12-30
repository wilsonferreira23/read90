import { familyOf } from './index.ts'

/** Abaixo desta porcentagem conhecida, a notícia original é difícil demais e entra a versão fácil (docs/METODO.md). */
export const EASY_BELOW = 95

const SPLIT: Record<string, string[]> = { "can't": ['can', 'not'], "won't": ['will', 'not'], "shan't": ['not'], "let's": ['let'], cannot: ['can', 'not'], i: [], "i'm": [], "i'd": [], "i've": [], "i'll": [] }

/**
 * Quanto do texto o aluno já conhece, de 0 a 100; null sem palavras para contar. `ids`: palavras do acervo que ele conhece.
 * Nome próprio e número não contam. Cognata do acervo conta como conhecida.
 */
export function knownShare(paragraphs: string[], ids: ReadonlySet<string>): number | null {
  const text = paragraphs.join('\n').replace(/[’‘]/g, "'"), found = [...text.matchAll(/\p{L}+(?:'\p{L}+)*/gu)]
  const starts = (i: number) => /(?:^|[.!?:\n]["“”')\]]*\s*|[\n"“(]\s*)$/.test(text.slice(Math.max(0, i - 6), i))
  /** Maiúscula no meio da frase: é nome também quando abre outra frase. */
  const names = new Set(found.filter(m => /^\p{Lu}/u.test(m[0]) && !starts(m.index) && !familyOf(m[0])).map(m => m[0].replace(/'s$/, '')))
  let known = 0, total = 0
  for (const [word] of found) {
    if (names.has(word.replace(/'s$/, ''))) continue
    const low = word.toLowerCase()
    for (const w of Object.hasOwn(SPLIT, low) ? SPLIT[low]! : low.endsWith("n't") ? [low.slice(0, -3), 'not'] : [low.replace(/'\p{L}+$/u, '')]) {
      const entry = familyOf(w)
      total++
      if (entry && (entry.cognate || ids.has(entry.id))) known++
    }
  }
  return total ? Math.round(100 * known / total) : null
}
