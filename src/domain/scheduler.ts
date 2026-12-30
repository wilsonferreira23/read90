// Adaptador FSRS. Estado serializado do cartão; relógio sempre vem de quem chama.
import { createEmptyCard, fsrs, FSRSVersion, Rating } from 'ts-fsrs'
import type { Card } from 'ts-fsrs'
import type { Outcome } from './types.ts'

export type RatingName = 'Again' | 'Hard' | 'Good' | 'Easy'

// Passos curtos desligados: a repetição dentro da sessão é pedagógica e fica fora do agendador (§7.2).
const engine = fsrs({ request_retention: 0.9, enable_fuzz: false, enable_short_term: false })
export const SCHEDULER_VERSION = `ts-fsrs-${FSRSVersion}/fsrs6/r0.90/long-term/first-of-day`

const read = (state: string): Card => {
  const c = JSON.parse(state)
  return { ...c, due: new Date(c.due), last_review: c.last_review ? new Date(c.last_review) : undefined }
}

export function newCard(at: number): { state: string; dueAt: number } {
  const card = createEmptyCard(new Date(at))
  return { state: JSON.stringify(card), dueAt: card.due.getTime() }
}

/** `state` vazio ou null cria o cartão no próprio instante da resposta. */
export function review(state: string | null, rating: RatingName, at: number): { state: string; dueAt: number } {
  const { card } = engine.next(read(state || newCard(at).state), new Date(at), Rating[rating])
  return { state: JSON.stringify(card), dueAt: card.due.getTime() }
}

/** Probabilidade de recuperação prevista no instante `at`. Congelar antes de revelar a resposta. */
export function recall(state: string, at: number): number {
  return engine.retrievability(read(state), new Date(at))
}

export type ReviewEvent = { id: string; rating: RatingName; at: number; day?: string }

/** Reconstrói um cartão a partir dos eventos vigentes, em qualquer ordem de chegada. */
export function replay(events: readonly ReviewEvent[]): { state: string; dueAt: number } | null {
  const unique = [...new Map(events.map(e => [e.id, e])).values()].sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1))
  let out: { state: string; dueAt: number } | null = null
  // Repetições no mesmo dia são treino, não recuperação espaçada: com `day`, só a primeira conta.
  const days = new Set<string>()
  for (const e of unique) {
    if (e.day && days.has(e.day)) continue
    if (e.day) days.add(e.day)
    out = review(out?.state ?? null, e.rating, e.at)
  }
  return out
}

export type RatingInput = {
  /** Resultado final da primeira recuperação da apresentação. */
  outcome: Outcome
  /** Pista, tradução, modelo ou colagem antes do primeiro acerto. */
  assisted: boolean
  hesitated: boolean
  /** Facilidade marcada explicitamente pelo aluno; false quando não há esse sinal. */
  easy: boolean
  transfer: boolean
  /** Recuperações independentes anteriores do mesmo alvo e modalidade. */
  priorIndependent: number
  /** false = resposta válida que contornou a estrutura-alvo: não agenda. */
  targetObserved?: boolean | null
  /** false = a resposta não diz nada sobre a habilidade: nem acerto nem erro agendam. */
  aboutSkill?: boolean
}

export function ratingFor(e: RatingInput): RatingName | null {
  if (e.outcome === 'pending' || e.outcome === 'invalid' || e.aboutSkill === false) return null
  if (e.outcome !== 'pass') return 'Again'
  if (e.targetObserved === false) return null
  if (e.assisted || e.hesitated) return 'Hard'
  return e.easy && e.transfer && e.priorIndependent >= 2 ? 'Easy' : 'Good'
}
