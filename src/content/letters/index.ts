// Mensagens em texto simples. `@dia.main contexto` abre a mensagem do dia; `@dia.sister contexto`, a situação irmã.
// `> ` é a mensagem recebida (opcional), depois o pedido em uma linha, `- ` os pontos a cobrir (vão para a tela), `= ` os fatos exigidos (com `?` na frente, detalhe que não reprova quando falta), `~ ` as expressões do texto do dia a reaproveitar (vão para a tela) e `+ ` cada exemplo.
import type { W } from '../authoring.ts'
import m01 from './m01.ts'
import m31 from './m31.ts'
import m61 from './m61.ts'
import n01 from './n01.ts'
import n31 from './n31.ts'
import n61 from './n61.ts'
import s01 from './s01.ts'

export type Letter = W & { got: string; points: string[]; reuse: string[] }

export function parseLetters(text: string): Map<number, { main: Letter; sister: Letter }> {
  const days = new Map<number, { main: Letter; sister: Letter }>()
  for (const block of text.trim().split(/\n(?=@)/).filter(Boolean)) {
    const [head, ...lines] = block.trim().split('\n') as [string, ...string[]], m = /^@(\d+)\.(main|sister) (.+)$/.exec(head)
    const pick = (mark: string) => lines.filter((l) => l.startsWith(`${mark} `)).map((l) => l.slice(2)), ask = lines.filter((l) => l && !/^[>\-=+~] /.test(l))
    if (!m || ask.length !== 1 || pick('=').length !== 1 || !pick('+').length) throw new Error(`mensagens · bloco inválido: “${head}”`)
    const letter: Letter = { c: m[3]!, i: ask[0]!, got: pick('>').join('\n'), points: pick('-'), reuse: pick('~')[0]?.split(' | ') ?? [], f: pick('=')[0]!.split('; '), x: pick('+') }
    days.set(Number(m[1]), { ...days.get(Number(m[1])), [m[2]!]: letter } as { main: Letter; sister: Letter })
  }
  return days
}
export const letters = parseLetters([s01, m01, m31, m61, n01, n31, n61].join('\n'))
