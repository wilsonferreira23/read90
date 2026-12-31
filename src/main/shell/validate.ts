// Validação de forma de cada comando na fronteira IPC. O tipo Commands obriga a cobrir todos.
import type { CommandName, Commands, DoubtTurn, NewsTopic, Seen } from '../../shared/api.ts'

type Check<T> = (value: unknown) => value is T
type Shape<T> = { [K in keyof T]-?: Check<T[K]> }

const text = (max: number, min = 0) => (v: unknown): v is string => typeof v === 'string' && v.length >= min && v.length <= max
const id = text(200, 1)
const answer = text(50_000)
const bool = (v: unknown): v is boolean => typeof v === 'boolean'
const int = (min: number, max: number) => (v: unknown): v is number => Number.isInteger(v) && (v as number) >= min && (v as number) <= max
const revision = int(0, Number.MAX_SAFE_INTEGER)
const oneOf = <const T extends (string | number)[]>(...values: T) => (v: unknown): v is T[number] => values.includes(v as T[number])
const optional = <T>(check: Check<T>) => (v: unknown): v is T | undefined => v === undefined || check(v)
const nullable = <T>(check: Check<T>) => (v: unknown): v is T | null => v === null || check(v)
const none = (v: unknown): v is void => v === undefined || v === null
const object = <T>(shape: Shape<T>) => (v: unknown): v is T => {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return false
  return Object.keys(v).every(k => Object.hasOwn(shape, k)) && (Object.keys(shape) as (keyof T)[]).every(k => shape[k]((v as T)[k]))
}
const list = <T>(check: Check<T>, max: number) => (v: unknown): v is T[] => Array.isArray(v) && v.length <= max && v.every(check)
const timezone = (v: unknown): v is string => {
  if (!text(60, 1)(v)) return false
  try { new Intl.DateTimeFormat('pt-BR', { timeZone: v }); return true } catch { return false }
}
const interests = list(text(80, 1), 12)
const name = (v: unknown): v is string => text(60, 1)(v) && v.trim().length > 0

const seen = list(object<Seen>({ concept: text(60, 1), ms: int(0, Number.MAX_SAFE_INTEGER), replays: int(0, 9999), more: bool, asked: bool, cut: bool }), 5)

const cmd = { commandId: id, sessionId: id, expectedRevision: revision }

export const inputs: { [K in CommandName]: Check<Commands[K]['in']> } = {
  getToday: none,
  startOrResume: object({ programId: id, ordinal: int(1, 90), kind: optional(oneOf('day', 'maintenance', 'followup')), short: optional(bool) }),
  getSession: object({ sessionId: id }),
  saveDraft: object({ presentationId: id, text: text(1_000_000), draftRevision: revision }),
  requestHint: object({ ...cmd, presentationId: id, grade: oneOf(1, 2, 3, 4) }),
  lookupWord: object({ ...cmd, presentationId: id, word: text(100, 1) }),
  finishReading: object({ ...cmd, presentationId: id }),
  reopenPassage: object({ ...cmd, presentationId: id }),
  submitAnswer: object({ ...cmd, submissionId: id, presentationId: id, text: answer, unknown: bool, pasted: bool, hesitated: bool }),
  deferGrade: object({ ...cmd, presentationId: id }),
  answerGroupUnknown: object({ ...cmd, accept: bool }),
  nextItem: object({ ...cmd, fix: optional(bool), seen: optional(seen) }),
  reportItem: object({ ...cmd, presentationId: id, reason: text(2000) }),
  pause: object({ ...cmd, reason: oneOf('user', 'exit') }),
  resume: object(cmd),
  confirmActivity: object(cmd),
  answerFatigue: object({ ...cmd, cause: oneOf('tired', 'hard', 'interrupted', 'skip') }),
  finish: object(cmd),
  answerWord: object({ ...cmd, wordId: id, text: text(200), unknown: bool }),
  endGame: object({ ...cmd, gameId: id, solved: int(0, 20), misses: int(0, 1000), skipped: bool }),
  readingChoices: none,
  startReading: (v): v is { choiceId?: string } | void => none(v) || object({ choiceId: optional(id) })(v),
  addOwnText: object({ title: text(200), text: text(20_000, 1) }),
  deleteOwnText: object({ choiceId: id }),
  saveReadingWord: object({ readingId: id, word: text(100, 1) }),
  askDoubt: (v): v is Commands['askDoubt']['in'] => {
    const turns = { question: text(300, 1), history: (h: unknown): h is DoubtTurn[] => Array.isArray(h) && h.length <= 4 && h.every(object({ question: text(300, 1), answer: text(600, 1) })) }
    return object({ presentationId: id, ...turns })(v) || object({ wordId: id, ...turns })(v)
  },
  explainExcerpt: object({ readingId: id, text: text(300, 1) }),
  rateReading: object({ readingId: id, rating: oneOf('liked', 'hard', 'boring') }),
  setNews: object({ enabled: bool, topics: (v): v is NewsTopic[] => list(oneOf('brazil', 'politics', 'tech', 'ai', 'travel', 'curiosities'), 6)(v) && new Set(v).size === v.length, query: optional(text(200)) }),
  readingBeat: object({ readingId: id }),
  readingLookup: object({ readingId: id, word: text(100, 1) }),
  endReading: object({ readingId: id }),
  answerReading: object({ readingId: id, answers: list(object({ id, option: nullable(int(0, 20)) }), 20) }),
  heartbeat: object({ sessionId: id }),
  reviewGrade: object({ attemptId: id }),
  getProgress: none,
  getEvidence: object({ sessionId: id }),
  getDecisionEvidence: object({ decisionId: id }),
  setAdaptiveEnabled: object({ value: bool, revision }),
  setTutor: object({ enabled: bool, consent: optional(bool) }),
  eraseTutorNotes: none,
  getSettings: none,
  updateSettings: object({ name: optional(name), timezone: optional(timezone), interests: optional(interests), dailyLimit: optional(int(0, 500)) }),
  configureAI: object({ mode: oneOf('local', 'subscription'), execPath: optional(nullable(text(4096, 1))), consent: optional(bool) }),
  pickExecutable: none,
  testAI: object({ inference: bool }),
  getPending: none,
  retryPending: object({ jobId: optional(id) }),
  exportReport: object({ format: oneOf('html', 'csv', 'learning') }),
  exportBackup: none,
  previewRestore: none,
  restoreBackup: object({ token: id }),
  newProgram: object({ confirm: oneOf('NOVA JORNADA') }),
  openExternal: object({ url: text(2000, 1) }),
  speak: object({ text: text(1000, 1), lang: oneOf('pt-BR', 'en-US'), voice: nullable(text(80, 1)) }),
  dictate: object({}),
  getUpdate: none,
  applyUpdate: none,
}
