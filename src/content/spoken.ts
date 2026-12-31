// Quais trechos dos pedidos são em inglês, para a voz certa ler cada um. Os conceitos já trazem o inglês marcado (explain/).
import { looksPortuguese } from '../domain/grading.ts'
import type { SpokenPart } from '../shared/api.ts'

/** Instruções curtas dos pares de método (pairs.ts). */
const short = ['every week', 'do not|don’t', 'did not|didn’t', 'be going to', 'could you|can you', 'have to', 'should', 'have|already', 'might', 'would you mind', 'if|had|would'].map(r => r.split('|'))

/** Divide o texto na ordem dos trechos; null se algum faltar. */
function split(text: string, english: string[]): SpokenPart[] | null {
  const out: SpokenPart[] = []
  let at = 0
  for (const en of english) {
    const m = new RegExp(`(?<![\\p{L}-])${en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}-])`, 'u').exec(text.slice(at))
    if (!m) return null
    if (m.index) out.push({ text: text.slice(at, at + m.index), en: false })
    out.push({ text: en, en: true })
    at += m.index + en.length
  }
  if (at < text.length) out.push({ text: text.slice(at), en: false })
  return out
}

export function spokenParts(text: string): SpokenPart[] {
  // Do mais longo ao mais curto: "have to" antes de "have".
  return (text.startsWith('Use ') && short.map(en => split(text, en)).find(Boolean)) || [{ text, en: false }]
}

// O pedido do exercício é português com poucas formas em inglês ("Use I am ou I’m"). Uma palavra só inglesa abre o trecho, e as vizinhas do glossário entram nele.
const ENGLISH = new Set(`i am is are was were be been please could would should will might may must can can't cannot what who where when why how which whose if and or but so because before after then first with within without by since to the an instead except
  just have has had did does not don't doesn't didn't won't isn't aren't i'm i'll i've i'd you you're he she it it's we they there there's that than more much many enough already yet still although however unless though while until going get per up of
  this these those your my his her their our never always often usually too also only make let let's`.split(/\s+/))
/** Existem nas duas línguas: só contam como inglês encostadas em outra palavra inglesa. */
const BOTH = new Set(['a', 'as', 'do', 'no', 'me', 'for', 'use', 'some', 'come', 'data', 'time', 'set', 'sale', 'era', 'formal', 'final', 'total', 'hotel'])

function plain(text: string, known: (word: string) => unknown): SpokenPart[] {
  const words = [...text.matchAll(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)].map((m) => ({ at: m.index, end: m.index + m[0].length, low: m[0].toLowerCase().replace('’', "'") }))
  const en = words.map((w) => ENGLISH.has(w.low))
  const touching = (i: number) => /^\s+$/.test(text.slice(words[i]!.end, words[i + 1]?.at ?? words[i]!.end))
  for (const step of [1, -1]) {
    for (let i = step > 0 ? 1 : words.length - 2; i >= 0 && i < words.length; i += step) {
      if (en[i] || !en[i - step] || !touching(step > 0 ? i - 1 : i)) continue
      en[i] = BOTH.has(words[i]!.low) ? step > 0 && (!touching(i) || !!en[i + 1]) : !!known(words[i]!.low)
    }
  }
  // "Use find out e give up": o par antes do "e" também é inglês.
  for (let i = 2; i < words.length; i++) {
    if (en[i] && !en[i - 2] && /^(e|ou)$/.test(words[i - 1]!.low)) for (let k = i - 2; k >= 0 && !en[k] && known(words[k]!.low) && words[k]!.low !== 'use'; k--) en[k] = true
  }
  const out: SpokenPart[] = []
  let at = 0
  for (let i = 0; i < words.length; i++) {
    if (!en[i]) continue
    let last = i
    while (en[last + 1] && touching(last)) last++
    if (words[i]!.at > at) out.push({ text: text.slice(at, words[i]!.at), en: false })
    out.push({ text: text.slice(words[i]!.at, words[last]!.end), en: true })
    at = words[last]!.end
    i = last
  }
  if (at < text.length) out.push({ text: text.slice(at), en: false })
  return out
}

/** Fala citada em inglês: quase todas as palavras estão no glossário. */
function quoted(q: string, known: (word: string) => unknown): boolean {
  const all = q.toLowerCase().replaceAll('’', "'").match(/[\p{L}']+/gu) ?? []
  return looksPortuguese(q) !== 'pt' && all.filter((w) => ENGLISH.has(w) || known(w)).length >= all.length * 0.7
}

/** A situação contada em voz alta, um bloco por parágrafo. Falas citadas em inglês vão inteiras para a voz inglesa. A extensão já aparece no contador. */
export function situation(text: string, known: (word: string) => unknown): SpokenPart[][] {
  return text.replace(/\s*(Referência de extensão:|Cerca de \d+ a)[^.]*\./, '').split(/\n+/).filter((p) => p.trim()).map((p) =>
    p.split(/(“[^”]*”)/).filter(Boolean).flatMap((q) => (q[0] === '“' && quoted(q, known) ? [{ text: q, en: true }] : plain(q, known))))
}
