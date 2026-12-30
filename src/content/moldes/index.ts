// Variações escritas em texto. `R`: passagem, `?`: pergunta e lacuna que responde, `W`: frase == tradução, `gap`: certa / erradas.
// Grupo de lacunas: `a+b: x+y=pt x+pt y | …`. O que está em um mesmo grupo varia junto. Sem `=`, o português repete o inglês.
import type { GenRead, GenWrite, Slots } from '../authoring.ts'
import m01 from './m01.ts'
import m22 from './m22.ts'
import m48 from './m48.ts'
import m71 from './m71.ts'

export function parse(text: string): Map<number, { r: GenRead[]; g: GenWrite[] }> {
  const all = new Map<number, { r: GenRead[]; g: GenWrite[] }>()
  let day = 0, now: { r: GenRead[]; g: GenWrite[] } | undefined, s: Slots = [], read: GenRead | undefined, write: GenWrite | undefined
  for (const line of text.split('\n').filter(Boolean)) {
    const wrong = (why: string): never => { throw new Error(`moldes · dia ${day} · ${why}: “${line.slice(0, 80)}”`) }
    if (line.startsWith('#')) { day = Number(line.slice(1)); if (!day || all.has(day)) wrong('dia inválido ou repetido'); all.set(day, now = { r: [], g: [] }) }
    else if (!now) wrong('texto antes do primeiro dia')
    else if (line.startsWith('R ')) now.r.push(read = { p: line.slice(2), s: s = [], q: [] })
    else if (line.startsWith('W ')) { const [en, pt] = line.slice(2).split(' == '); if (!en || !pt) wrong('frase sem tradução'); now.g.push(write = { en: en!, pt: pt!, s: s = [], gap: [] }) }
    else if (line.startsWith('gap ')) write!.gap = line.slice(4).split(' / ')
    else if (line.startsWith('? ')) { const at = line.indexOf(': '); read!.q.push([line.slice(2, at), line.slice(at + 2)]) }
    else {
      const at = line.indexOf(': '), keys = line.slice(0, at).split('+')
      s.push({ keys, rows: line.slice(at + 2).split(' | ').map((row) => {
        const [en, pt = en] = row.split('=') as [string, string?], a = en.split('+'), b = pt!.split('+')
        if (a.length !== keys.length || b.length !== keys.length) wrong(`grupo incompleto em “${row}”`)
        return a.map((x, i): [string, string] => [x, b[i]!])
      }) })
    }
  }
  return all
}
export const variations = parse([m01, m22, m48, m71].join('\n'))
