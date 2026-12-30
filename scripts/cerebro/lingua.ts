// Troca o inglês por uma língua inventada: mesma estrutura, palavras sem ligação com nenhuma conhecida.
// Quem faz a prova só entende o que estiver na memória do aluno. O retorno para o inglês é exato, para corrigir a escrita.
import { createHash } from 'node:crypto'
import { createVocab } from '../../src/content/vocab/index.ts'
import { inflections } from '../../src/content/vocab/inflect.ts'
import { isName, partsOf } from './cerebro.ts'

const HEAD = ['b', 'd', 'f', 'g', 'k', 'l', 'm', 'n', 'p', 'r', 's', 't', 'v', 'z', 'br', 'dr', 'gl', 'kr', 'pl', 'sk', 'tr', 'vl', 'zw'], BODY = ['a', 'e', 'i', 'o', 'u', 'ae', 'oi', 'uu'], TAIL = ['', '', 'k', 'l', 'm', 'n', 'p', 'r', 't', 'x']
/** Terminações regulares também mudam, sempre do mesmo jeito. */
const ENDS: Record<string, string> = { s: 'ob', ed: 'im', ing: 'ush', er: 'aft', est: 'aftem', ly: 'wen' }
const real = createVocab(), PT = new Set('com dos das nos nas por pra que seu sua tem foi era são mas nem sem sob vai vou dar dor cor tal mal sal sol gol pau meu teu boa bom fim dia mil lei rei paz voz luz pai mãe rua lua tão pão nada tudo dela dele para pelo pela'.split(' '))
const used = new Map<string, string>(), back = new Map<string, string>()
function stem(unit: string): string {
  const had = used.get(unit)
  if (had) return had
  for (let n = 0; ; n++) {
    const h = createHash('sha256').update(`vork/${unit}/${n}`).digest()
    const size = unit.length <= 3 ? 1 : unit.length <= 7 ? 2 : 3
    const out = Array.from({ length: size }, (_, i) => HEAD[h[i * 3]! % HEAD.length]! + BODY[h[i * 3 + 1]! % BODY.length]! + TAIL[h[i * 3 + 2]! % TAIL.length]!).join('')
    // Não pode coincidir com palavra de verdade: "no" e "pat" confundiriam quem faz a prova.
    if (out.length < 3 || back.has(out) || real.gloss(out) || PT.has(out)) continue
    used.set(unit, out); back.set(out, unit)
    return out
  }
}
/** Terminação regular que a forma tem em relação ao lema. */
function ending(word: string, unit: string): string {
  if (word === unit) return ''
  for (const [end, re] of [['ing', /ing$/], ['est', /est$/], ['ed', /e?d$/], ['er', /e?r$/], ['ly', /ly$/], ['s', /s$/]] as const) if (re.test(word)) return end
  return ''
}
export const word = (raw: string): string => {
  const [unit, tail] = partsOf(raw) as [string, string?]
  const low = raw.toLowerCase().replaceAll('’', "'"), bare = tail ? low.slice(0, -tail.length) : low, end = unit.includes("'") || low === "can't" ? '' : ending(bare, unit)
  const out = stem(unit) + (end ? ENDS[end]! : '') + (tail ? `-${stem(tail)}` : '')
  return /^[A-Z]/.test(raw) && !/^I\b/.test(raw) ? out[0]!.toUpperCase() + out.slice(1) : out
}
/** Terminação citada numa explicação: -ed, -s. */
export const suffix = (s: string): string => `-${ENDS[({ es: 's', d: 'ed' } as Record<string, string>)[s] ?? s] ?? s}`
export const encode = (text: string, names: readonly string[] = []): string => {
  const keep = new Set(names.flatMap(n => n.split(/\s+/)))
  return text.replace(/[A-Za-zÀ-ÿ]+(?:['’][A-Za-z]+)?/g, t => keep.has(t.replace(/['’]s$/, '')) || (!names.length && isName(t)) ? t : word(t))
}
/** Volta ao inglês. O que não existe na língua fica entre ⟨⟩. */
export const decode = (text: string): string => text.replace(/[A-Za-z]+(?:-[A-Za-z]+)?/g, t => {
  const [low, tail] = t.toLowerCase().split('-') as [string, string?], own = tail === undefined ? '' : back.get(tail) ?? `⟨${tail}⟩`
  const fit = (s: string) => own === "n't" && s === 'can' ? "can't" : s + own
  if (back.has(low)) return fit(back.get(low)!)
  for (const [end, put] of Object.entries(ENDS).sort((a, b) => b[1].length - a[1].length)) {
    const unit = low.endsWith(put) ? back.get(low.slice(0, -put.length)) : undefined
    if (!unit) continue
    const real = end === 'ly' ? `${unit}ly` : inflections(unit).find(f => f.endsWith(end === 'ed' ? 'd' : end)) ?? unit + end
    return fit(real)
  }
  return `⟨${t}⟩`
})
export { stem }
