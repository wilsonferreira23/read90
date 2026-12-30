export function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13
  return h >>> 0
}
export function shuffle<T>(xs: readonly T[], key: string): T[] {
  return xs.map((x, i) => ({ x, k: hash(`${key}#${i}`) })).sort((a, b) => a.k - b.k).map((e) => e.x)
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
/** n-ésimo elemento de uma permutação de 0..total-1 definida por key: percorre tudo antes de repetir. */
export function permute(n: number, total: number, key: string): number {
  // Passo perto da razão áurea: os primeiros itens já se espalham por todo o intervalo.
  let step = Math.floor(total * (0.55 + (hash(`${key}/s`) % 100) / 700)) || 1
  while (gcd(step, total) !== 1) step++
  return Number((BigInt(hash(`${key}/o`)) + BigInt(n) * BigInt(step)) % BigInt(total))
}
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

const PAIRS: [string, string][] = [
  ['I am', "I'm"], ['you are', "you're"], ['we are', "we're"], ['they are', "they're"], ['he is', "he's"], ['she is', "she's"], ['it is', "it's"],
  ['there is', "there's"], ['that is', "that's"], ['what is', "what's"],
  ['do not', "don't"], ['does not', "doesn't"], ['did not', "didn't"], ['is not', "isn't"], ['are not', "aren't"], ['was not', "wasn't"], ['were not', "weren't"],
  ['cannot', "can't"], ['could not', "couldn't"], ['should not', "shouldn't"], ['must not', "mustn't"], ['would not', "wouldn't"], ['has not', "hasn't"], ['have not', "haven't"],
  ['I will', "I'll"], ['you will', "you'll"], ['we will', "we'll"], ['they will', "they'll"], ['it will', "it'll"], ['he will', "he'll"], ['she will', "she'll"], ['will not', "won't"],
]
// have/would só expandem: "I've a car" e "I'd" ambíguo não são equivalentes seguros no sentido inverso.
const EXPAND: [string, string][] = [['I have', "I've"], ['we have', "we've"], ['they have', "they've"], ['you have', "you've"], ['I would', "I'd"], ['we would', "we'd"], ['let us', "let's"]]
const swap = (s: string, from: string, to: string) =>
  s.replace(new RegExp(`\\b${from}(?=[ .,?!])`, 'g'), to).replace(new RegExp(`\\b${cap(from)}(?=[ .,?!])`, 'g'), cap(to))
export function expand(en: string): string {
  // “He's never eaten” é has, e não is.
  let full = en.replace(/\b(he|she|it)'s (?=(?:(?:never|already|just|always) )?(?:been|had|eaten|done|seen|gone|lost|worked|lived|\w+ since)\b)/gi, '$1 has ')
  for (const [f, s] of [...PAIRS, ...EXPAND]) full = swap(full, s, f)
  return full
}
/** A frase e suas formas contraída e por extenso. */
export function variants(en: string): string[] {
  const full = expand(en)
  let short = en
  for (const [f, s] of PAIRS) short = short.replace(new RegExp(`\\b(${f}|${cap(f)})(?= [a-zA-Z])`, 'g'), (m) => (m[0] === m[0]!.toUpperCase() ? cap(s) : s))
  return [...new Set([en, full, short])]
}
export const sentences = (s: string) => s.split(/(?<=[.!?][”"']?)(?<!\b(?:Mr|Mrs|Ms|Dr)\.)\s+/).filter(Boolean)
export const words = (s: string) => s.match(/[\p{L}\p{N}$%]+(?:['’.:,-][\p{L}\p{N}]+)*/gu) ?? []
