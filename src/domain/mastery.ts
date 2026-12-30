// Estado por habilidade e modalidade (§7.1). Paridade com `retained` de referencia/motor.ts.
import type { Modality, Outcome } from './types.ts'

export type MasteryState = 'unseen' | 'practice' | 'independent' | 'retained' | 'review'
export type MasteryEvidence = {
  /** ID da apresentação: vale a maior revisão. */
  key: string
  skill: string
  mode: Modality
  family: string
  /** Instante da resposta, ms UTC. */
  time: number
  state: Outcome
  /** Primeira tentativa do alvo primário. */
  primary: boolean
  guided: boolean
  revision: number
  selectionOnly?: boolean
}

const DAY = 86_400_000

export function mastery(evidence: readonly MasteryEvidence[], skillId: string, modality: Modality): MasteryState {
  const byId = new Map<string, MasteryEvidence>()
  for (const x of evidence) if (x.revision > (byId.get(x.key)?.revision ?? -1)) byId.set(x.key, x)
  let streak: MasteryEvidence[] = []
  let independent: number | null = null
  let lastGuided: number | null = null
  let status: MasteryState = 'unseen'
  for (const x of [...byId.values()].sort((a, b) => a.time - b.time || (a.key < b.key ? -1 : a.key === b.key ? 0 : 1))) {
    if (x.mode !== modality || x.skill !== skillId || x.state === 'invalid') continue
    if (x.guided) lastGuided = x.time
    if (!x.primary || x.state === 'pending') continue
    if (x.state !== 'pass' || x.guided) {
      streak = []
      independent = null
      status = 'review'
      continue
    }
    if (independent !== null && !x.selectionOnly && x.time - Math.max(independent, lastGuided ?? independent) >= 7 * DAY
      && !streak.some(y => y.family === x.family)) status = 'retained'
    if (independent === null && streak.some(y => y.family !== x.family && (!y.selectionOnly || !x.selectionOnly) && x.time - y.time >= DAY)) {
      independent = x.time
      status = 'independent'
    } else if (independent === null) status = 'practice'
    streak.push(x)
  }
  return status
}
