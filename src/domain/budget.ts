// Orçamento (§4.3) e decisão de encerramento (§4.4). Paridade com referencia/motor.ts.
import type { Track } from './types.ts'

export const EXAM_DAYS = [1, 7, 14, 21, 30, 45, 60, 75, 90]
export const CASE_DAYS = [1, 30, 60, 90]
/** Marcos com a tarefa integrada. O reteste também tem a dele. */
export const TASK_DAYS = [30, 60, 90]
/** Teto de trabalho ativo por treino, em minutos. Vale para a sessão, não para a data. */
export const SESSION_CAP = 110

const table: Record<Track, [review: number, read: number, write: number, pause: number]> = {
  maintenance: [6, 6, 8, 0], normal: [15, 22, 33, 5], intensive: [15, 35, 45, 10], diagnostic: [30, 25, 35, 10],
  intermediate: [30, 25, 40, 10], milestone: [30, 35, 35, 10], final: [30, 30, 45, 10], followup: [30, 35, 35, 10],
}

/** Minutos. Em avaliações, `review` é o bloco do núcleo. */
export function budgetFor(track: Track): { review: number; read: number; write: number; pause: number; active: number } {
  const [review, read, write, pause] = table[track]
  return { review, read, write, pause, active: review + read + write }
}

/** regularStreak: sessões regulares seguidas, concluídas sem corte, com cobertura e sem relato de sobrecarga. */
export function trackFor(ordinal: number, regularStreak: number): Track {
  if (ordinal === 1) return 'diagnostic'
  if (ordinal === 90) return 'final'
  if (ordinal === 30 || ordinal === 60) return 'milestone'
  if (EXAM_DAYS.includes(ordinal)) return 'intermediate'
  return regularStreak >= 2 ? 'intensive' : 'normal'
}

export function isExam(track: Track): boolean {
  return track !== 'normal' && track !== 'intensive' && track !== 'maintenance'
}

/** Instantes, em ms ativos, em que uma pausa é sugerida depois da resposta em curso. */
export function breakPoints(track: Track): number[] {
  const { active, pause } = budgetFor(track)
  const ms = active * 60_000
  if (!pause) return []
  return pause === 5 ? [ms / 2] : [Math.round(ms / 3), Math.round((ms * 2) / 3)]
}

export type FinishState = {
  /** 'exam' equivale a qualquer trilha de avaliação. */
  track: Track | 'exam'
  /** Minutos ativos e orçamento efetivo em minutos. */
  active: number
  budget: number
  read: boolean
  write: boolean
  examDone: boolean
  covered: boolean
  fatigueConfirmed: boolean
}
export type FinishDecision = 'continue' | 'resume' | 'budget' | 'complete' | 'reduced' | 'maintained'

export function finish(s: FinishState): FinishDecision {
  if (s.budget <= 0 || s.budget > SESSION_CAP || s.active < 0 || !Number.isFinite(s.active + s.budget)) throw new Error('time')
  const exam = s.track === 'exam' || isExam(s.track)
  const limit = s.active >= s.budget
  if (s.track === 'maintenance') return limit ? 'maintained' : 'continue'
  if (exam && !s.examDone) return limit ? 'resume' : 'continue'
  if (!s.read || !s.write) return limit ? 'resume' : 'continue'
  if (limit) return 'budget'
  if (exam) return s.covered ? 'complete' : 'continue'
  if (s.covered && s.active >= s.budget * 0.75) return 'complete'
  if (s.active >= 30 && s.fatigueConfirmed) return 'reduced'
  return 'continue'
}
