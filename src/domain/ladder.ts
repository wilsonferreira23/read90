// Apoio da Escada de Frases depois do treino 18 (docs/ESCADA.md).

/** 0: as palavras novas ficam na pista; 1: ficam na tela; 2: na tela, com a primeira pista aberta. */
export type LadderSupport = 0 | 1 | 2
/** Primeira tentativa de uma volta em situação nova, na ordem. `outcome` vem da evidência; “assisted” é acerto com ajuda. */
export type LadderReturn = { family: string; date: string; outcome: string }

/** Dois acertos sozinho, em famílias e datas distintas, tiram um nível; duas falhas seguidas devolvem um. Sem parecer, nada muda. */
export function ladderSupport(day: number, returns: LadderReturn[]): LadderSupport {
  let level = day > 75 ? 0 : 1, misses = 0, passes: LadderReturn[] = []
  for (const r of returns) {
    if (r.outcome === 'miss') { misses++; passes = [] }
    else if (r.outcome === 'assisted') misses = 0
    else if (r.outcome === 'pass') { misses = 0; if (passes.every(p => p.family !== r.family && p.date !== r.date)) passes.push(r) }
    if (misses < 2 && passes.length < 2) continue
    level = Math.min(2, Math.max(0, level + (misses === 2 ? 1 : -1)))
    misses = 0
    passes = []
  }
  return level as LadderSupport
}
