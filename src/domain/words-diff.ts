// Compara a resposta, palavra por palavra, com a frase aceita mais parecida (docs/ESCADA.md).
import { normalize } from './grading.ts'

export type Edit = { type: 'sub'; said: string; key: string } | { type: 'missing'; key: string } | { type: 'extra'; said: string }
/** ok: fica. fix: a pessoa reescreve ou apaga; texto vazio = falta palavra. */
export type Piece = { text: string; state: 'ok' | 'fix' }
export type Diff = { pieces: Piece[]; edits: Edit[]; /** Parte das palavras certas, de 0 a 1. */ share: number }

const bare = (w: string) => normalize(w, 'en-US').replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
const split = (s: string) => s.replace(/[‘’]/g, "'").split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w))

function against(said: string[], own: string[], key: string[]): Diff & { cost: number } {
  const n = own.length, m = key.length, d = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i ? j ? 0 : i : j) as number))
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) d[i]![j] = own[i - 1] === key[j - 1] ? d[i - 1]![j - 1]! : 1 + Math.min(d[i - 1]![j - 1]!, d[i - 1]![j]!, d[i]![j - 1]!)
  const edits: Edit[] = [], back: Piece[] = []
  let ok = 0
  for (let i = n, j = m; i || j;) {
    const at = d[i]![j]!
    if (i && j && own[i - 1] === key[j - 1] && at === d[i - 1]![j - 1]) { back.push({ text: said[--i]!, state: 'ok' }); j--; ok++ }
    else if (i && j && at === d[i - 1]![j - 1]! + 1) { edits.push({ type: 'sub', said: own[--i]!, key: key[--j]! }); back.push({ text: said[i]!, state: 'fix' }) }
    else if (j && at === d[i]![j - 1]! + 1) { edits.push({ type: 'missing', key: key[--j]! }); back.push({ text: '', state: 'fix' }) }
    else { edits.push({ type: 'extra', said: own[--i]! }); back.push({ text: said[i]!, state: 'fix' }) }
  }
  // Trechos vizinhos viram um só.
  const pieces = back.reverse().reduce<Piece[]>((xs, p) => {
    const last = xs.at(-1)
    if (last?.state === p.state) xs[xs.length - 1] = { text: `${last.text} ${p.text}`.trim(), state: p.state }
    else xs.push(p)
    return xs
  }, [])
  return { pieces, edits: edits.reverse(), share: ok / Math.max(1, n, m), cost: d[n]![m]! }
}

export function diff(text: string, keys: string[]): Diff {
  const said = split(text), own = said.map(bare)
  let best: ReturnType<typeof against> | null = null
  for (const k of keys) { const x = against(said, own, split(k).map(bare)); if (!best || x.cost < best.cost) best = x }
  return best!
}

const SMALL = new Set("a an the to do does did don't doesn't didn't not am is are was were be i you he she it we they in on at of for from with by and but".split(' '))
const BE = new Set(['am', 'is', 'are', 'was', 'were', 'be'])
/** Letras trocadas, a mais ou a menos entre duas palavras. */
function letters(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) row = row.reduce<number[]>((next, up, j) => [...next, j ? Math.min(up + 1, next[j - 1]! + 1, row[j - 1]! + Number(a[i - 1] !== b[j - 1])) : i], [])
  return row[b.length]!
}

export type Lexicon = { /** Existe em inglês, até onde o app sabe. */ known(w: string): boolean; /** Formas da mesma palavra: go, went. */ same(a: string, b: string): boolean }
/**
 * O erro é certo e o conserto é de uma ou poucas palavras: recado curto. null = pode ser outra forma correta, e quem decide é o Claude.
 * A grafia parecida nunca decide sozinha: a palavra precisa não existir e estar no lugar da esperada, com o resto da frase certo.
 */
export function sureMiss({ edits, share }: Diff, lex: Lexicon): string | null {
  if (!edits.length || edits.length > 3 || share < 0.5) return null
  // “He is working” no lugar de “He works” pode servir.
  if (edits.some((e) => e.type === 'extra' && BE.has(e.said)) && edits.some((e) => e.type === 'sub' && e.said.endsWith('ing'))) return null
  const article = (w: string) => w === 'a' || w === 'an'
  const typo = (e: Edit) => e.type === 'sub' && e.key.length >= 4 && !lex.known(e.said) && letters(e.said, e.key) <= 2
  const plural = (a: string, b: string) => b === `${a}s` || b === `${a}es`
  const form = (e: Edit) => e.type === 'sub' && (lex.same(e.said, e.key) || plural(e.said, e.key) || plural(e.key, e.said) || (article(e.said) && article(e.key)))
  if (!edits.every((e) => e.type === 'missing' ? SMALL.has(e.key) : e.type === 'extra' ? SMALL.has(e.said) : typo(e) || form(e))) return null
  if (edits.length > 1) return 'Conserte só as partes marcadas.'
  const [e] = edits as [Edit]
  return e.type === 'missing' ? 'Falta uma palavra.' : e.type === 'extra' ? 'Sobra uma palavra.' : typo(e) ? 'Confira como se escreve.' : 'A palavra é essa, mas em outra forma.'
}
