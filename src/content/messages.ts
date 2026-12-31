import type { CatalogItem } from '../domain/types.ts'
import { writing, type DayCtx } from './build.ts'
import { chunksIn } from './chunks.ts'
import { letters, type Letter } from './letters/index.ts'

/** Faixa pedida na mensagem do dia, em palavras (docs/METODO.md). Nos dias 1 a 7 o pedido é de duas frases. */
export const messageLength = (day: number): [number, number] => day <= 7 ? [6, 20] : day <= 29 ? [20, 50] : day <= 59 ? [40, 60] : [60, 100]

function item(x: DayCtx, w: Letter, part: 'main' | 'sister'): CatalogItem {
  const d = x.day.d, main = part === 'main', [min, max] = messageLength(d)
  const c = writing(x, w, { id: `m${d}-${part}`, family: `m${d}.${part}`, role: main ? 'write' : 'transfer', kind: main ? 'compose' : 'transfer', length: false, micro: `message.${part}`, ...(main && { start: `${d}m` }) })
  c.item.public.passageEn = w.got || null
  // A tela mostra a primeira linha como pedido e as outras como lista de pontos.
  c.item.public.instructionPt = [`${c.item.public.instructionPt} ${d <= 7 ? 'Faça duas frases.' : `Use de ${min} a ${max} palavras.`}`, ...w.points, ...(w.reuse.length ? [`se couber, use: ${w.reuse.map((e) => `“${e}”`).join(', ')}`] : [])].join('\n')
  const help = chunksIn(w.x[0]!, d).map((b) => `${b.en} (${b.meaningPt.toLowerCase()})`)
  if (main) c.item.private.hints = [`Blocos que ajudam: ${help.join('; ')}.`, ...c.item.private.hints.slice(0, 2)]
  return c
}
export function message(x: DayCtx): { main: CatalogItem; sister: CatalogItem } | null {
  const m = letters.get(x.day.d)
  return m ? { main: item(x, m.main, 'main'), sister: item(x, m.sister, 'sister') } : null
}
