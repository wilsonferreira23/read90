import type { CatalogItem } from '../../domain/types.ts'
import { question, type DayCtx } from '../build.ts'
import l01 from './l01.ts'
import l02 from './l02.ts'
import l02b from './l02b.ts'
import l31 from './l31.ts'
import l46 from './l46.ts'
import l61 from './l61.ts'
import l76 from './l76.ts'
import t01 from './t01.ts'
import t31 from './t31.ts'
import { parseLong, type Long } from './parse.ts'

export const longs = parseLong([l01, l02, l02b, l31, l46, l61, l76, t01, t31].map((s) => s.trim()).filter(Boolean).join('\n'))

/** Textos do dia, cada um com suas perguntas em ordem. */
export function longReads(x: DayCtx): { main: CatalogItem[][]; easy: CatalogItem[][] } | null {
  const d = x.day.d, own = longs.filter((t) => t.day === d)
  if (!own.length) return null
  const items = (t: Long) => {
    const family = `l${d}.${t.part}`
    return t.q.map((q, i) => {
      const c = question({ id: `l${d}-${t.part}${i + 1}`, family, day: d, skillId: x.skill.id, context: t.genre, role: 'read', group: family, micro: `long.${t.part}${i + 1}`, first: i === 0 }, t.passage, q)
      if (t.part === 'ea') c.item.difficulty = Math.max(1, c.item.difficulty - 1)
      return c
    })
  }
  return { main: own.filter((t) => t.part !== 'ea').map(items), easy: own.filter((t) => t.part === 'ea').map(items) }
}
