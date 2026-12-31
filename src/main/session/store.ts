// Linhas, estado persistido e consultas compartilhadas pelos módulos da sessão.
import { createHash } from 'node:crypto'
import type { SQLInputValue, StatementSync } from 'node:sqlite'
import type { ErrorCode, PlanBlock, SessionStatus, SummaryView } from '../../shared/api.ts'
import type { Assistance, AssessmentItem, CatalogItem, Evidence, Item, ItemKind, Modality, Outcome, Track, Verdict } from '../../domain/types.ts'
import { localDate } from '../../domain/calendar.ts'
import { mastery, type MasteryEvidence } from '../../domain/mastery.ts'
import { contradictions, LEGACY_RUBRIC, omissions } from '../../domain/grading.ts'
import type { SkillStatus } from '../../domain/plan.ts'
import { nextDifficulty } from '../../domain/select.ts'
import type { Ctx } from '../ports.ts'

export const MIN = 60_000
export const DAY = 86_400_000

export class Fail extends Error {
  code: ErrorCode
  retryable: boolean
  current: unknown
  constructor(code: ErrorCode, message: string, retryable = false, current?: unknown) {
    super(message)
    this.code = code
    this.retryable = retryable
    this.current = current
  }
}

export type Repair = { skillId: string; modality: Modality; familyId: string; seq: number; activeMs: number }
/** at e ms em tempo ativo da sessão; solved e misses são só registro. */
export type GameRecord = { id: string; kind: 'robot' | 'cafe' | 'detective'; missions: string[]; at: number; ms: number; solved: number; misses: number; skipped: boolean }
/** Estado interno da sessão. Nunca sai do processo principal. */
export type State = {
  phase: 'exam' | 'practice'
  screen: 'item' | 'feedback' | 'waiting' | 'group' | 'fatigue' | 'words' | 'game' | 'next'
  pid: string | null
  aid: string | null
  /** Exemplo na tela; a resposta só abre depois que ele some. */
  exposing: boolean
  reconstructing: boolean
  idle: boolean
  waitingAt: string | null
  pauseReason: string
  /** Data local em que a retomada está vedada (limite atingido). */
  blockedDate: string | null
  /** Orçamento esgotado com tarefa obrigatória faltando: só o faltante. */
  overtime: boolean
  breakAt: string | null
  breakMinutes: number
  block: number
  blockStartMs: number
  practiceStartMs: number
  /** Atividades de treino já servidas por modalidade, para o ciclo de quatro vagas. */
  cycle: Record<Modality, number>
  extraReviewUsed: Modality[]
  did: Record<Modality, boolean>
  repairs: Repair[]
  assistedGroups: string[]
  reading: { group: string } | null
  /** Itens da prova trocados por um equivalente da reserva técnica. */
  swapped: string[]
  unknownRun: number
  fatigue: { stage: 'none' | 'controls' | 'ask' | 'done'; skillId: string; controls: string[]; confirmed: boolean }
  easier: boolean
  softStopMs: number | null
  extraN: number
  newTargets: string[]
  /** Primeira verificação de um par: a correção só aparece depois da resposta à segunda (`partner`). */
  held: { pid: string; aid: string; partner: string | null } | null
  /** null = ainda não abriu; ausente em sessões gravadas antes das palavras. */
  words?: { queue: { id: string; step: 'present' | 'meaning' | 'recall'; again?: true }[]; at: number; startMs: number; answer: { correct: boolean } | null; done: boolean; limitMs?: number; spentMs?: number } | null
  /** Parte de `budgetMs` que é das palavras: previsão até elas fecharem, tempo real depois. */
  wordsMs?: number
  /** Jogos do treino. Ausente em sessões gravadas antes deles, que seguem sem jogo. */
  games?: { list: GameRecord[]; open: GameRecord | null }
}
export const freshState = (phase: State['phase']): State => ({
  phase, screen: 'next', pid: null, aid: null, exposing: false, reconstructing: false, idle: false, waitingAt: null, pauseReason: '', blockedDate: null,
  overtime: false, breakAt: null, breakMinutes: 5, block: 0, blockStartMs: 0, practiceStartMs: 0, cycle: { READ: 0, WRITE: 0 }, extraReviewUsed: [],
  did: { READ: false, WRITE: false }, repairs: [], assistedGroups: [], reading: null, swapped: [], unknownRun: 0,
  fatigue: { stage: 'none', skillId: '', controls: [], confirmed: false }, easier: false, softStopMs: null, extraN: 0, newTargets: [], held: null, words: null, wordsMs: 0, games: { list: [], open: null },
})

export type Session = {
  id: string; programId: string; kind: 'day' | 'maintenance' | 'followup'; ordinal: number | null; planId: string | null; track: Track
  status: SessionStatus; budgetMs: number; activeMs: number; breakMs: number; breaksTaken: number; timezone: string; startedAt: string; startLocalDate: string
  completedAt: string | null; localCompletionDate: string | null; stopReason: SummaryView['completionReason'] | null; state: State; revision: number
}
/** No intensivo as palavras cabem nos 95 min, para sobrar no teto a leitura extra; nos outros dias somam ao treino. */
export const wordsInside = (track: Track) => track === 'intensive'
/** Blocos da prática: no intensivo, leitura e escrita cedem por igual os minutos das palavras. */
export function practiceBlocks(blocks: PlanBlock[], track: Track, words: number): PlanBlock[] {
  if (!wordsInside(track)) return blocks
  const read = Math.floor(words / 2)
  return blocks.map(b => b.kind === 'read' ? { ...b, minutes: b.minutes - read } : b.kind === 'write' ? { ...b, minutes: b.minutes - (words - read) } : b)
}
/** Tempo e orçamento do treino sem as palavras. */
export function practiceTime(s: Session): { active: number; budget: number } {
  const { words, wordsMs = 0 } = s.state
  const spent = !words || s.kind !== 'day' ? 0 : words.done ? words.spentMs ?? 0 : Math.max(0, s.activeMs - words.startMs)
  return { active: s.activeMs - spent, budget: s.budgetMs - wordsMs }
}
export type Presentation = {
  id: string; sessionId: string; seq: number; itemId: string; content: string; origin: 'local' | 'ai' | 'assessment' | 'external'; slot: string
  skillId: string; modality: Modality; familyId: string; difficulty: number; usage: 'practice' | 'assessment'; assistance: Assistance; hintsShown: number; guided: number
  state: 'OPEN' | 'SUBMITTED' | 'GRADED' | 'PENDING' | 'INVALID' | 'DONE'; draft: string; draftRevision: number; assignmentId: string | null; preRecall: number | null
  readingMs: number | null; reopened: number; invalidReason: string | null; activeMs: number; presentedAt: string; selectionReason: string
}
export type Attempt = {
  id: string; presentationId: string; attemptNo: number; submissionId: string; text: string; kind: 'answer' | 'unknown' | 'group-unknown' | 'reconstruct'
  assistanceAtSubmit: Assistance; pasted: number; hesitated: number; spentMs: number; submittedAt: string; payloadHash: string
}
export type Grade = {
  id: string; attemptId: string; revision: number; status: 'judged' | 'pending' | 'inconclusive' | 'disputed' | 'invalid'; source: string
  score: number | null; pass: number | null; result: string
}
export type Program = { id: string; profileId: string; status: 'OPEN' | 'FINISHED' | 'ARCHIVED'; seed: string; startedAt: string | null; finishedAt: string | null; curriculumVersion: string }
export type Profile = { id: string; name: string; timezone: string }

/** Situação nova: a transferência do dia e a situação irmã de uma mensagem anterior. */
export const isTransfer = (slot: string) => slot === 'transfer' || slot === 'message-later'
/** Escada de Frases: degrau, volta do dia seguinte e volta da semana. */
export const isLadder = (slot: string) => slot.startsWith('ladder')
/** Sem ajuda nenhuma: prova e medição semanal. */
export const sealed = (p: Presentation) => p.usage === 'assessment' || p.slot === 'check'
export const iso = (ms: number) => new Date(ms).toISOString()
export const sha = (value: unknown) => createHash('sha256').update(typeof value === 'string' ? value : JSON.stringify(value)).digest('hex')
export const itemOf = (p: Presentation): Item => (JSON.parse(p.content) as { item: Item }).item
export const catalogOf = (p: Presentation) => JSON.parse(p.content) as CatalogItem
export const examOf = (p: Presentation) => JSON.parse(p.content) as AssessmentItem
export const verdictOf = (g: Grade) => JSON.parse(g.result) as Verdict
/** Regra de correção congelada quando a questão foi mostrada. */
export const rubricOf = (p: Presentation) => (JSON.parse(p.content) as { rubricVersion?: string }).rubricVersion ?? LEGACY_RUBRIC
/** O que faltou num texto livre reprovado por omissão; null quando a falha é outra. */
export function omissionNote(item: Item, v: Verdict): string | null {
  const lost = item.private.rubric === 'writing' && !contradictions(item, v).length ? omissions(item, v) : []
  return lost.length ? `Falta ${lost.map(x => x[0]!.toLowerCase() + x.slice(1)).join(' e ')}.` : null
}

export type Store = ReturnType<typeof createStore>
export function createStore(ctx: Ctx) {
  const { db } = ctx
  const cache = new Map<string, StatementSync>()
  const stmt = (sql: string) => {
    let s = cache.get(sql)
    if (!s) cache.set(sql, (s = db.prepare(sql)))
    return s
  }
  const get = <T>(sql: string, ...p: SQLInputValue[]) => stmt(sql).get(...p) as T | undefined
  const all = <T>(sql: string, ...p: SQLInputValue[]) => stmt(sql).all(...p) as T[]
  const run = (sql: string, ...p: SQLInputValue[]) => { stmt(sql).run(...p) }
  const insert = (table: string, row: Record<string, SQLInputValue>) => {
    const keys = Object.keys(row)
    run(`INSERT INTO ${table}(${keys.join(',')}) VALUES (${keys.map(() => '?').join(',')})`, ...Object.values(row))
  }
  const parse = (r: Record<string, unknown> | undefined) => r ? { ...r, state: JSON.parse(r.state as string) } as unknown as Session : null
  const now = () => ctx.clock.now()

  const session = (id: string) => parse(get('SELECT * FROM sessions WHERE id=?', id))
  const openSession = (programId: string) => parse(get("SELECT * FROM sessions WHERE programId=? AND status<>'COMPLETED'", programId))
  const save = (s: Session) => run(
    'UPDATE sessions SET status=?, budgetMs=?, activeMs=?, breakMs=?, breaksTaken=?, stopReason=?, state=?, revision=? WHERE id=?',
    s.status, s.budgetMs, s.activeMs, s.breakMs, s.breaksTaken, s.stopReason, JSON.stringify(s.state), s.revision, s.id)
  const program = () => get<Program>("SELECT * FROM programs WHERE status IN ('OPEN','FINISHED') ORDER BY createdAt DESC LIMIT 1")
  const profile = () => get<Profile>('SELECT * FROM profiles LIMIT 1')
  const presentation = (id: string) => get<Presentation>('SELECT * FROM presentations WHERE id=?', id)
  const attempts = (pid: string) => all<Attempt>('SELECT * FROM attempts WHERE presentationId=? ORDER BY attemptNo', pid)
  const grade = (aid: string) => get<Grade>('SELECT * FROM grades WHERE attemptId=? AND current=1', aid)
  /** Treinos e leituras da data. Só a leitura extra depende disto. */
  const activeOn = (programId: string, date: string) =>
    get<{ n: number }>(`SELECT (SELECT COALESCE(SUM(g.activeMs),0) FROM activity_segments g JOIN sessions s ON s.id=g.sessionId WHERE s.programId=? AND g.localDate=?)
      + (SELECT COALESCE(SUM(activeMs),0) FROM readings WHERE programId=? AND localDate=?) n`, programId, date, programId, date)!.n
  const today = (s: { timezone: string }) => localDate(now(), s.timezone)
  const lastCompletion = (programId: string) =>
    get<{ d: string | null }>("SELECT MAX(localCompletionDate) d FROM sessions WHERE programId=? AND kind='day'", programId)!.d
  /** Encerramento que esbarrou no relógio atrasado: o único bloqueio por data. `blockedDate` de versões antigas, por tempo, não vale mais. */
  const clockBack = (s: Session) => s.state.blockedDate !== null && today(s) < (lastCompletion(s.programId) ?? '')
  const completed = (programId: string) =>
    get<{ n: number }>("SELECT COUNT(*) n FROM sessions WHERE programId=? AND kind='day' AND status='COMPLETED'", programId)!.n
  const log = (sessionId: string | null, type: string, reason: string, detail: unknown = {}) =>
    insert('change_log', { id: ctx.newId(), sessionId, type, reason, detail: JSON.stringify(detail), createdAt: iso(now()) })

  /** O que a resposta desta apresentação prova. Prova e exercício feito pela IA não passaram pela classificação: a pergunta de leitura deles é ambígua. */
  function evidenceOf(p: Presentation): Evidence {
    const cat = JSON.parse(p.content) as CatalogItem, { rubric } = cat.item.private
    return cat.evidence ?? ctx.content.evidenceOf?.(cat) ?? (rubric === 'directed' ? 'specific' : rubric === 'writing' ? 'optional' : 'ambiguous')
  }

  type EvidenceRow = { presentationId: string; skillId: string; modality: Modality; familyId: string; outcome: Outcome; guided: number; targetObserved: number | null; selectionOnly: number; revision: number; at: string; difficulty: number; slot: string; usage: string; ordinal: number | null; aboutSkill: number }
  /** Primeiras tentativas vigentes, em ordem de resposta. */
  const readFirstTries = (programId: string) => all<EvidenceRow>(
    `SELECT e.presentationId, e.skillId, e.modality, e.familyId, e.outcome, e.guided, e.targetObserved, e.selectionOnly, e.revision, e.occurredAt at, p.difficulty, p.slot, p.usage, s.ordinal, e.aboutSkill
     FROM evidence e JOIN presentations p ON p.id=e.presentationId JOIN sessions s ON s.id=p.sessionId WHERE e.programId=? AND e.current=1 AND e.firstTry=1 ORDER BY e.occurredAt, e.presentationId`, programId)
  // Toda mudança em evidence insere uma linha com ID novo; o último ID diz se a leitura anterior ainda vale, mesmo após rollback.
  let tries: { key: string; rows: EvidenceRow[] } | null = null
  function firstTries(programId: string): EvidenceRow[] {
    const key = `${programId}/${get<{ id: string }>('SELECT id FROM evidence ORDER BY rowid DESC LIMIT 1')?.id}`
    if (tries?.key !== key) tries = { key, rows: readFirstTries(programId) }
    return tries.rows
  }

  /** Situação de cada habilidade já vista (§7.1), com falhas recentes e vencimento. */
  function skillStatus(programId: string): (SkillStatus & { firstMissAt: number | null; lastAt: number; families: string[]; last: Outcome })[] {
    const groups = new Map<string, EvidenceRow[]>()
    for (const e of firstTries(programId)) {
      if (!e.aboutSkill) continue
      const key = `${e.skillId}|${e.modality}`
      const list = groups.get(key)
      if (list) list.push(e)
      else groups.set(key, [e])
    }
    const exposed = new Map<string, MasteryEvidence[]>()
    for (const x of all<{ id: string; skillId: string; modality: Modality; familyId: string; presentedAt: string }>(
      `SELECT p.id, p.skillId, p.modality, p.familyId, p.presentedAt FROM presentations p JOIN sessions s ON s.id=p.sessionId
       WHERE s.programId=? AND (p.guided=1 OR p.assistance IN ('H3','H4'))`, programId)) {
      const key = `${x.skillId}|${x.modality}`
      const e: MasteryEvidence = { key: x.id + '/x', skill: x.skillId, mode: x.modality, family: x.familyId, time: Date.parse(x.presentedAt), state: 'assisted', primary: false, guided: true, revision: 1 }
      exposed.set(key, [...(exposed.get(key) ?? []), e])
    }
    const due = new Map(all<{ skillId: string; modality: Modality; dueAt: string }>('SELECT skillId, modality, dueAt FROM cards WHERE programId=?', programId).map(c => [`${c.skillId}|${c.modality}`, Date.parse(c.dueAt)]))
    return [...groups].map(([key, rows]) => {
      const { skillId, modality } = rows[0]!
      const evidence = rows.map((e): MasteryEvidence => ({
        key: e.presentationId, skill: skillId, mode: modality, family: e.familyId, time: Date.parse(e.at), primary: true, guided: !!e.guided, revision: e.revision, selectionOnly: !!e.selectionOnly,
        // Acerto que contornou o alvo comunica, mas não demonstra a estrutura.
        state: e.outcome === 'pass' && e.targetObserved === 0 ? 'invalid' : e.outcome,
      }))
      const judged = rows.filter(e => e.outcome !== 'pending' && e.outcome !== 'invalid')
      const miss = judged.find(e => e.outcome !== 'pass')
      return {
        skillId, modality, state: mastery([...evidence, ...(exposed.get(key) ?? [])], skillId, modality), misses: judged.slice(-10).filter(e => e.outcome === 'miss').length,
        dueAt: due.get(key) ?? null, firstMissAt: miss ? Date.parse(miss.at) : null, lastAt: Date.parse(rows.at(-1)!.at), families: rows.map(r => r.familyId), last: judged.at(-1)?.outcome ?? 'pending',
      }
    })
  }

  /** Dificuldade vigente da modalidade (§8.3), ajustada pelas oito últimas oportunidades comparáveis. */
  function difficulty(programId: string, modality: Modality, start: number): number {
    const key = `difficulty:${programId}:${modality}`
    const row = get<{ value: string }>('SELECT value FROM meta WHERE key=?', key)
    const cur = row ? JSON.parse(row.value) as { value: number; at: string } : { value: start, at: '' }
    const judged = firstTries(programId).filter(e => e.modality === modality && e.usage === 'practice' && !e.guided && e.outcome !== 'pending' && e.outcome !== 'invalid')
    const next = nextDifficulty(cur.value, judged.map(e => ({ pass: e.outcome === 'pass', transfer: isTransfer(e.slot) })), judged.filter(e => e.at > cur.at).length)
    if (next !== cur.value || !row) {
      run('INSERT INTO meta(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', key, JSON.stringify({ value: next, at: next === cur.value ? '' : iso(now()) }))
      if (row) log(null, 'difficulty', `${modality}: ${cur.value} → ${next}`)
    }
    return next
  }

  /** Mediana do tempo ativo por formato, quando já há cinco medidas; em segundos. */
  function costs(programId: string): Map<ItemKind, number> {
    const by = new Map<ItemKind, number[]>()
    for (const r of all<{ kind: ItemKind; ms: number }>(
      `SELECT json_extract(p.content,'$.item.kind') kind, p.activeMs ms FROM presentations p JOIN sessions s ON s.id=p.sessionId
       WHERE s.programId=? AND p.state='DONE' AND p.activeMs>0 AND p.slot NOT IN ('demo','rewrite') ORDER BY p.presentedAt DESC LIMIT 120`, programId)) by.set(r.kind, [...(by.get(r.kind) ?? []), r.ms / 1000])
    return new Map([...by].filter(([, v]) => v.length >= 5).map(([k, v]) => [k, v.sort((a, b) => a - b)[v.length >> 1]!]))
  }

  return {
    ctx, db, get, all, run, insert, now, session, openSession, save, program, profile, presentation, attempts, grade, activeOn, clockBack, today, lastCompletion, completed, log,
    evidenceOf, firstTries, skillStatus, difficulty, costs,
  }
}
