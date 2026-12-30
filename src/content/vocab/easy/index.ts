// Leitura fácil em volume, em texto simples: `@dia título` abre um texto, e linha em branco separa parágrafos. A ordem do arquivo é a ordem de leitura.
import type { ReadingText } from '../../../domain/types.ts'
import e01 from './e01.ts'
import e24 from './e24.ts'
import e46 from './e46.ts'
import e68 from './e68.ts'
import e99 from './e99.ts'

export function parseEasy(text: string): ReadingText[] {
  const count = new Map<number, number>()
  return text.trim().split(/\n(?=@)/).filter(Boolean).map((block) => {
    const [head, ...lines] = block.trim().split('\n') as [string, ...string[]], m = /^@(\d+) (.+)$/.exec(head)
    if (!m || !lines.join('').trim()) throw new Error(`leitura fácil · bloco inválido: “${head}”`)
    const day = Number(m[1]), n = (count.get(day) ?? 0) + 1
    count.set(day, n)
    return { id: `easy-${day}-${n}`, day, kind: 'daily', title: m[2]!, paragraphs: lines.join('\n').trim().split(/\n\s*\n/), source: null, questions: [] }
  })
}
export const easy = parseEasy([e01, e24, e46, e68, e99].join('\n'))
