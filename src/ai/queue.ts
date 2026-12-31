// Fila de IA sobre jobs/usage/generated_items (PRD §§14–15). Uma execução por vez; pareceres só entram pelo engine.
import { createHash } from 'node:crypto'
import { localDate } from '../domain/calendar.ts'
import { gradeClosed, gradeVerdict, LEGACY_RUBRIC } from '../domain/grading.ts'
import type { AiErrorCode, AiMeta, AiProvider, AiResult, GradeRequest, Item, ItemKind, Modality, PracticeRequest, ReaderProvider, TutorProvider, Verdict } from '../domain/types.ts'
import type { SettingsView } from '../shared/api.ts'
import { tx } from '../main/db/open.ts'
import type { AiService, Ctx, Engine } from '../main/ports.ts'
import { EFFORT, MODEL } from './args.ts'
import { CONTRADICTORY } from './claude-cli.ts'
import { PROMPT_VERSION } from './prompts.ts'
import { checkEasy } from './reader.ts'
import type { Tutor } from './tutor.ts'
import { checkItem, fingerprint, undecided } from './validate.ts'

type JobType = 'grade' | 'second' | 'dispute' | 'generate' | 'tutor' | 'easy'
type Job = { id: string; type: JobType; status: string; priority: number; attemptCount: number; inputRef: string }
type Profile = { mode: 'local' | 'subscription'; execPath: string | null; consentAt: string | null; limit: number; timezone: string; interests: string }
type Prefetch = Parameters<AiService['prefetch']>[0]
/** Trabalho do tipo generate: sem `check` cria um lote; com `check` confere a chave de um item dele. */
type Generation = Prefetch & { check?: { id: string; answer?: string } }
type Suspension = { code: AiErrorCode; detail: string }
type AiSettings = SettingsView['ai']

const PRIORITY = { current: 0, dispute: 5, pending: 10, solve: 12, tutor: 15, easy: 18, generate: 20 } as const
/** Correções: têm preferência sobre tudo e são as únicas que podem usar o último quinto do teto. */
const FIXES = "type IN ('grade','second','dispute')"
/** Item que passou nas regras locais e espera a conferência da chave. Só vira ready depois dela. */
const UNSOLVED = 'chave a conferir'
/** Motivos que param tudo até o usuário retomar. */
const SUSPENDS: AiErrorCode[] = ['limit', 'auth', 'unsupported', 'substituted']
export const SUSPENDED = 'ai.suspended'

const KINDS: Record<Modality, { kind: ItemKind; seconds: number }[]> = {
  READ: [{ kind: 'read_fact', seconds: 60 }, { kind: 'read_meaning', seconds: 75 }, { kind: 'read_infer', seconds: 90 }],
  WRITE: [{ kind: 'translate', seconds: 60 }, { kind: 'compose', seconds: 100 }, { kind: 'transfer', seconds: 90 }],
}
const CONTEXTS = ['Pedido em uma loja', 'Viagem e transporte', 'Mensagem de trabalho', 'Rotina de casa', 'Evento ou show', 'Consulta e bem-estar',
  'Restaurante e comida', 'Conversa com amigos', 'Curso ou estudo', 'Atendimento a um cliente', 'Uso de um aplicativo', 'Serviços da cidade']
const TECHNICAL = 'Uso de um aplicativo'
const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** Três temas por lote: até dois de interesse e sempre ao menos um de fora, não técnico, em posição que gira (§5.2). */
function contextsFor(interests: string[], lot: number): string[] {
  const own = [...new Set(interests.map((i) => i.replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, 40).trim()).filter(Boolean))]
  const turn = <T,>(list: T[], from: number, n: number) => Array.from({ length: Math.min(n, list.length) }, (_, i) => list[(from + i) % list.length]!)
  if (!own.length) return turn(CONTEXTS, lot * 3, 3)
  const liked = turn(own, lot * 2, 2)
  const free = CONTEXTS.filter((c) => c !== TECHNICAL && !own.some((o) => plain(c).includes(plain(o)) || plain(o).includes(plain(c))))
  const out = turn(free, lot, 3 - liked.length)
  const all = [...liked, ...out]
  return all.map((_, i) => all[(i + lot) % all.length]!)
}

export type QueueOptions = { /** Professor; sem ele, nenhuma análise é feita. */ tutor?: Tutor; retryDelaysMs?: number[]; /** Estado da conta ou da fila mudou. */ onChange?: () => void }

export function createAiService(ctx: Ctx, provider: AiProvider & Partial<TutorProvider & ReaderProvider>, engine: () => Engine, opts: QueueOptions = {}): AiService {
  const { db } = ctx
  const delays = opts.retryDelaysMs ?? [3_000, 12_000]
  const iso = (ms = ctx.clock.now()) => new Date(ms).toISOString()
  const changed = () => opts.onChange?.()
  const ended = new Set<string>()
  /** Dificuldade e erro observado mais recentes por plano, habilidade e modalidade. */
  const wanted = new Map<string, string>()
  let route: { status: AiSettings['status']; detail: string } = { status: 'unchecked', detail: '' }
  let note = ''
  let busy: Promise<void> | null = null
  const clear = () => { busy = null }
  /** Explicações esperando: a fila para depois da chamada em curso. */
  let waiting = 0
  let searching: AbortController | null = null
  let running: { jobId: string | null; usageId: string; abort: AbortController } | null = null
  let halted = false
  let scheduled = false
  let timer: NodeJS.Timeout | undefined

  // ---------- Leituras ----------
  const profile = (): Profile => db.prepare('SELECT aiMode mode, aiExecPath execPath, aiConsentAt consentAt, aiDailyLimit "limit", timezone, interests FROM profiles LIMIT 1').get() as Profile
  const suspension = (): Suspension | null => {
    const row = db.prepare('SELECT value FROM meta WHERE key=?').get(SUSPENDED) as { value: string } | undefined
    return row ? JSON.parse(row.value) as Suspension : null
  }
  const suspend = (s: Suspension | null) => {
    if (!s) return void db.prepare('DELETE FROM meta WHERE key=?').run(SUSPENDED)
    db.prepare('INSERT INTO meta(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(SUSPENDED, JSON.stringify(s))
    // A resposta na tela pode estar na fila quando outro envio descobre o motivo: ela não espera a retomada.
    for (const j of db.prepare("SELECT inputRef FROM jobs WHERE status='queued' AND priority=?").all(PRIORITY.current) as { inputRef: string }[]) engine().markPending(j.inputRef, s.code)
  }
  const today = (p: Profile) => localDate(ctx.clock.now(), p.timezone)
  const used = (p: Profile) => (db.prepare("SELECT count(*) n FROM usage WHERE localDate=? AND status<>'not-sent'").get(today(p)) as { n: number }).n
  const authorized = (p: Profile) => p.mode === 'subscription' && p.consentAt !== null
  const job = (id: string) => db.prepare('SELECT id, type, status, priority, attemptCount, inputRef FROM jobs WHERE id=?').get(id) as Job | undefined
  const generationCap = (p: Profile) => p.limit - Math.ceil(p.limit / 5)

  function loadGrade(attemptId: string): GradeRequest | null {
    const row = db.prepare('SELECT a.text, p.content, p.sessionId FROM attempts a JOIN presentations p ON p.id=a.presentationId WHERE a.id=?').get(attemptId) as
      { text: string; content: string; sessionId: string } | undefined
    if (!row) return null
    const own = JSON.parse(row.content) as { item: Item; caseId?: string | null; passageGroup?: string | null; rubricVersion?: string }
    let passageEn = own.item.public.passageEn
    const [by, key] = own.caseId ? ['caseId', own.caseId] : ['passageGroup', own.passageGroup]
    if (!passageEn && key) {
      // Escrita de caso e texto contado de memória dependem do texto lido na mesma sessão.
      const sibling = db.prepare("SELECT json_extract(content,'$.item.public.passageEn') passage FROM presentations WHERE sessionId=? AND json_extract(content,'$.'||?)=? AND passage IS NOT NULL LIMIT 1")
        .get(row.sessionId, by!, key) as { passage: string } | undefined
      passageEn = sibling?.passage ?? null
    }
    return { item: own.item, attemptId, text: row.text, passageEn, rubricVersion: own.rubricVersion ?? LEGACY_RUBRIC }
  }

  // ---------- Fila ----------
  function setJob(id: string, status: string, o: { code?: string | null; retryAt?: string | null; attempts?: number; requestId?: string | null } = {}) {
    db.prepare('UPDATE jobs SET status=?, lastErrorCode=?, retryAt=?, attemptCount=coalesce(?,attemptCount), providerRequestId=coalesce(?,providerRequestId), updatedAt=? WHERE id=?')
      .run(status, o.code ?? null, o.retryAt ?? null, o.attempts ?? null, o.requestId ?? null, iso(), id)
  }
  function addJob(type: JobType, uniqueKey: string, priority: number, inputRef: string, id = ctx.newId()) {
    db.prepare("INSERT OR IGNORE INTO jobs(id,uniqueKey,type,status,priority,inputRef,createdAt,updatedAt) VALUES(?,?,?,'queued',?,?,?,?)")
      .run(id, uniqueKey, type, priority, inputRef, iso(), iso())
  }

  const programOf = (sessionId: string) => (db.prepare('SELECT programId p FROM sessions WHERE id=?').get(sessionId) as { p: string }).p
  const sessionOpen = (id: string, planId: string) => !ended.has(id)
    && !!db.prepare("SELECT 1 FROM sessions WHERE id=? AND planId=? AND status<>'COMPLETED'").get(id, planId)

  /** Próximo trabalho permitido agora, ou null. */
  function pick(): Job | null {
    if (halted) return null
    const p = profile()
    if (!authorized(p) || suspension()) return null
    const now = iso()
    const fix = db.prepare(`SELECT id, type, status, priority, attemptCount, inputRef FROM jobs WHERE status='queued' AND ${FIXES} AND (retryAt IS NULL OR retryAt<=?) ORDER BY priority, createdAt, rowid LIMIT 1`).get(now) as Job | undefined
    const n = used(p)
    if (fix) {
      if (n < p.limit) return fix
      const waiting = db.prepare(`SELECT id, inputRef FROM jobs WHERE status='queued' AND ${FIXES} AND lastErrorCode IS NOT 'budget'`).all() as { id: string; inputRef: string }[]
      for (const w of waiting) {
        db.prepare("UPDATE jobs SET lastErrorCode='budget' WHERE id=?").run(w.id)
        engine().markPending(w.inputRef, 'budget')
      }
      return null
    }
    // O professor só trabalha sem correção à espera; interrompido, só volta fora do treino.
    const calm = !db.prepare(`SELECT 1 FROM jobs WHERE status='queued' AND ${FIXES}`).get()
    const training = !!db.prepare("SELECT 1 FROM sessions WHERE status IN ('ACTIVE','BREAK','CLOSING')").get()
    for (;;) {
      // Conferências na ordem do lote; das gerações, a pedida por último.
      const g = db.prepare(`SELECT id, type, status, priority, attemptCount, inputRef FROM jobs WHERE status='queued' AND (type='generate' OR (type='easy' AND NOT ?) OR (type='tutor' AND ? AND NOT (? AND lastErrorCode IS 'interrupted'))) AND (retryAt IS NULL OR retryAt<=?)
        ORDER BY priority, CASE WHEN priority=${PRIORITY.solve} THEN rowid ELSE -rowid END LIMIT 1`).get(Number(training), Number(calm), Number(training), now) as Job | undefined
      if (!g || n >= generationCap(p)) break
      if (g.type === 'easy') return g
      if (g.type === 'tutor') {
        if (opts.tutor?.begin(g.inputRef)) return g
      } else {
        const req = JSON.parse(g.inputRef) as Generation
        if (sessionOpen(req.sessionId, req.planId) && current(req)) return g
        if (req.check) shelve(req.check.id, 'discarded', 'stale')
      }
      setJob(g.id, 'cancelled', { code: 'stale' })
    }
    const next = db.prepare("SELECT min(retryAt) at FROM jobs WHERE status='queued' AND retryAt>?").get(now) as { at: string | null }
    clearTimeout(timer)
    if (next.at) timer = setTimeout(kick, Math.max(10, Date.parse(next.at) - ctx.clock.now())).unref()
    return null
  }

  function kick(): void {
    halted = false
    if (scheduled) return
    scheduled = true
    // Fora da pilha do chamador, que pode ainda estar numa transação.
    setImmediate(() => { scheduled = false; if (db.isOpen) yieldTutor(); if (!busy && db.isOpen) busy = pump().finally(() => { busy = null }) })
  }
  /** Correção que já pode ser enviada não espera o professor nem a versão fácil. O envio interrompido continua contado em usage. */
  function yieldTutor(): void {
    const j = running?.jobId ? job(running.jobId) : undefined
    if ((j?.type !== 'tutor' && j?.type !== 'easy') || j.status !== 'running') return
    const p = profile()
    if (used(p) >= p.limit || !db.prepare(`SELECT 1 FROM jobs WHERE status='queued' AND ${FIXES} AND (retryAt IS NULL OR retryAt<=?)`).get(iso())) return
    const off = j.type === 'easy' && !db.prepare('SELECT 1 FROM profiles WHERE newsEnabled=1').get()
    setJob(j.id, off ? 'cancelled' : 'queued', { code: 'interrupted', attempts: j.attemptCount - 1 })
    running!.abort.abort()
  }
  async function pump() {
    try {
      for (let j = pick(); j; j = db.isOpen && !waiting ? pick() : null) await execute(j)
    } catch (e) {
      // Só o tipo: mensagens de erro podem carregar conteúdo.
      if (db.isOpen) console.error('[ia] fila interrompida:', e instanceof Error ? e.name : 'erro')
    }
  }

  /** Registra a invocação antes de iniciar o processo e a conclui depois; queda no meio deixa rastro de possível uso. */
  async function invoke<T>(type: string, jobId: string | null, call: (signal: AbortSignal) => Promise<AiResult<T>>): Promise<AiResult<T>> {
    const usageId = ctx.newId()
    const abort = new AbortController()
    tx(db, () => {
      if (jobId) db.prepare("UPDATE jobs SET status='running', attemptCount=attemptCount+1, retryAt=NULL, updatedAt=? WHERE id=?").run(iso(), jobId)
      db.prepare("INSERT INTO usage(id,localDate,type,status,requestedModel,requestedEffort,createdAt) VALUES(?,?,?,'sent',?,?,?)")
        .run(usageId, today(profile()), type, MODEL, EFFORT, iso())
    })
    running = { jobId, usageId, abort }
    let r: AiResult<T>
    try { r = await call(abort.signal) } catch { r = { ok: false, code: 'crashed', retryAfterMs: null, uncertain: true, detail: '', meta: null } }
    running = null
    if (db.isOpen) {
      const unsent = !r.ok && !r.meta && !r.uncertain
      db.prepare('UPDATE usage SET status=?, effectiveModel=?, durationMs=?, errorCode=? WHERE id=?')
        .run(r.ok ? 'ok' : unsent ? 'not-sent' : r.uncertain ? 'uncertain' : 'error', r.meta?.effectiveModel ?? null, r.meta?.durationMs ?? null, r.ok ? null : r.code === 'malformed' ? `malformed: ${r.detail}` : r.code, usageId)
    }
    return r
  }

  async function execute(j: Job): Promise<void> {
    if (j.type === 'tutor') return review(j)
    if (j.type === 'easy') return simplify(j)
    if (j.type === 'generate') return (JSON.parse(j.inputRef) as Generation).check ? solve(j) : generate(j)
    const attemptId = j.inputRef
    const req = loadGrade(attemptId)
    const judged = db.prepare("SELECT 1 FROM grades WHERE attemptId=? AND current=1 AND status='judged'").get(attemptId)
    if (!req || (judged && j.type !== 'dispute')) return setJob(j.id, 'cancelled', { code: 'stale' })
    const r = await invoke(j.type, j.id, (s) => (j.type === 'grade' ? provider.gradeOpenAnswer(req, s) : provider.reviewDispute(req, s)))
    if (!db.isOpen || job(j.id)?.status !== 'running') return
    try {
      tx(db, () => (r.ok ? settle(j, req, r.value, r.meta) : failed(j, r)))
    } catch (e) {
      // O engine recusou o parecer ou o banco falhou: nada foi gravado, a resposta segue pendente.
      setJob(j.id, 'failed', { code: 'malformed' })
      engine().markPending(attemptId, 'malformed')
      console.error('[ia] parecer não aplicado:', e instanceof Error ? e.name : 'erro')
    }
    await afterCall(r)
  }
  async function afterCall(r: AiResult<unknown>): Promise<void> {
    if (!r.ok && ['auth', 'unsupported', 'substituted'].includes(r.code)) await verify()
    changed()
  }

  function second(j: Job) {
    setJob(j.id, 'done')
    addJob('second', `second:${j.inputRef}`, j.priority, j.inputRef)
  }

  function settle(j: Job, req: GradeRequest, v: Verdict, meta: AiMeta) {
    const open = undecided(req.item, v, req)
    if (open && j.type === 'grade') return second(j)
    setJob(j.id, 'done', { requestId: meta.requestId })
    const before = j.type === 'dispute'
      ? db.prepare('SELECT pass FROM grades WHERE attemptId=? AND pass IS NOT NULL ORDER BY revision DESC LIMIT 1').get(req.attemptId) as { pass: number } | undefined
      : undefined
    if (open || (before && !!before.pass !== gradeVerdict(req.item, v, req).pass)) return engine().markInconclusive(req.attemptId)
    // O modelo gravado é o solicitado; o informado pela CLI fica em usage.
    engine().applyVerdict(req.attemptId, v, j.type === 'dispute' ? 'dispute' : 'ai', { model: meta.requestedModel, promptVersion: PROMPT_VERSION })
  }

  function failed(j: Job, r: Extract<AiResult<unknown>, { ok: false }>) {
    const grading = j.type !== 'generate' && j.type !== 'tutor'
    const attempts = job(j.id)!.attemptCount
    if (SUSPENDS.includes(r.code)) {
      suspend({ code: r.code, detail: r.detail })
      // Volta para a fila sem gastar tentativa: a retomada é decisão do usuário.
      setJob(j.id, grading ? 'queued' : 'cancelled', { code: r.code, attempts: attempts - 1 })
    } else if (r.code === 'malformed' && r.detail === CONTRADICTORY && j.type === 'grade') {
      return second(j)
    } else {
      const tries = r.uncertain ? 0 : r.code === 'malformed' ? 2 : r.code === 'offline' || r.code === 'crashed' ? 3 : 0
      if (attempts < tries) {
        const wait = Math.max(r.retryAfterMs ?? 0, delays[attempts - 1] ?? delays.at(-1) ?? 0)
        return setJob(j.id, 'queued', { code: r.code, retryAt: iso(ctx.clock.now() + wait) })
      }
      setJob(j.id, 'failed', { code: r.code })
    }
    if (grading) engine().markPending(j.inputRef, r.code)
  }

  // ---------- Prática gerada ----------
  const targetKey = (r: Pick<Prefetch, 'planId' | 'skillId' | 'modality'>) => `${r.planId}|${r.skillId}|${r.modality}`
  const signalKey = (r: Prefetch) => `${r.difficulty}|${r.priorSignal ? `${r.priorSignal.code}:${r.priorSignal.status}` : '-'}`
  const current = (r: Prefetch) => (wanted.get(targetKey(r)) ?? signalKey(r)) === signalKey(r)

  function practiceRequest(r: Prefetch, jobId: string): PracticeRequest {
    const skill = ctx.content.skills.find((s) => s.id === r.skillId)
    const done = (db.prepare("SELECT count(*) n FROM jobs WHERE type='generate' AND status='done' AND json_extract(inputRef,'$.check') IS NULL").get() as { n: number }).n
    const advice = opts.tutor?.priorities(programOf(r.sessionId)).find((p) => p.skillId === r.skillId && p.modality === r.modality && p.strategyPt)
    const interests = JSON.parse(profile().interests) as string[]
    const themes = contextsFor(advice ? [advice.themePt, ...interests.slice(done % (interests.length || 1)).slice(0, 1)] : interests, done)
    return {
      version: 'practice-request.1', usage: 'practice', day: r.day, skillId: r.skillId, modality: r.modality, difficulty: r.difficulty,
      intentPt: skill ? `${skill.goal}. Forma em foco: ${skill.pattern}.${advice ? ` Estratégia sugerida para este aluno: ${advice.strategyPt}` : ''}` : r.skillId,
      // O código nasce de um parecer: só passa se tiver forma de código, nunca texto livre.
      priorSignal: r.priorSignal && /^[A-Z][A-Z0-9_]{1,39}$/.test(r.priorSignal.code) ? r.priorSignal : null,
      firstHintPt: 'Leve o aluno a notar o que a situação pede. Não cite nenhuma palavra da resposta.',
      slots: KINDS[r.modality].map(({ kind, seconds }, i) => {
        const contextPt = themes[i]!
        return { id: `ia-${jobId}-${i + 1}`, familyId: `ia.${r.skillId}.${plain(contextPt).replace(/[^a-z0-9]+/g, '-')}`, kind, contextPt, targetSeconds: seconds }
      }),
    }
  }
  function priorPrints(skillId: string): string[] {
    const rows = db.prepare(`SELECT item content FROM generated_items WHERE skillId=:s AND (status IN ('ready','served') OR reason=:u)
      UNION ALL SELECT json_extract(content,'$.item') FROM presentations WHERE skillId=:s AND usage='practice'`).all({ s: skillId, u: UNSOLVED }) as { content: string }[]
    return rows.map((r) => fingerprint(JSON.parse(r.content) as Item))
  }

  async function generate(j: Job): Promise<void> {
    const target = JSON.parse(j.inputRef) as Prefetch
    const req = practiceRequest(target, j.id)
    const r = await invoke('generate', j.id, (s) => provider.generatePractice(req, s))
    if (!db.isOpen || job(j.id)?.status !== 'running') return
    tx(db, () => {
      if (!r.ok) return failed(j, r)
      const programId = programOf(target.sessionId)
      const stale = !sessionOpen(target.sessionId, target.planId) || !current(target)
      const prior = priorPrints(target.skillId)
      let useful = stale
      for (const item of r.value) {
        const c = checkItem(item, req, prior, ctx.content.nearReserved)
        if (c.status === 'ready') prior.push(fingerprint(item))
        const [status, reason] = c.status !== 'ready' ? [c.status, c.reason] : stale ? ['discarded', 'stale'] : ['quarantine', UNSOLVED]
        const text = JSON.stringify(item)
        const id = ctx.newId()
        const { changes } = db.prepare(`INSERT OR IGNORE INTO generated_items(id,programId,sessionId,planId,skillId,modality,difficulty,familyId,promptVersion,model,contentHash,item,status,reason,createdAt)
          VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(id, programId, target.sessionId, target.planId, target.skillId, target.modality, target.difficulty, item.familyId,
          PROMPT_VERSION, MODEL, createHash('sha256').update(text).digest('hex'), text, status, reason, iso())
        if (!changes || reason !== UNSOLVED) continue
        useful = true
        addJob('generate', `solve:${id}`, PRIORITY.solve, JSON.stringify({ ...target, check: { id } } satisfies Generation))
      }
      // Lote sem nada aproveitável conta como falha: dois seguidos encerram a geração desse alvo na sessão.
      setJob(j.id, useful ? 'done' : 'failed', { code: useful ? null : 'empty', requestId: r.meta.requestId })
    })
    await afterCall(r)
  }

  const shelve = (id: string, status: 'ready' | 'quarantine' | 'discarded', reason: string) =>
    db.prepare('UPDATE generated_items SET status=?, reason=? WHERE id=? AND reason=?').run(status, reason, id, UNSOLVED)

  /**
   * Confere a chave: outra chamada resolve o item vendo só a parte pública, e a regra local compara.
   * Se a regra não decide, uma segunda chamada julga essa resposta com a rubrica do item. Uma chamada por vez, para a correção passar à frente.
   */
  async function solve(j: Job): Promise<void> {
    const target = JSON.parse(j.inputRef) as Generation
    const { id, answer } = target.check!
    const row = db.prepare('SELECT item FROM generated_items WHERE id=? AND reason=?').get(id, UNSOLVED) as { item: string } | undefined
    if (!row || !provider.solveItem) return setJob(j.id, 'cancelled', { code: 'stale' })
    const item = JSON.parse(row.item) as Item
    const end = (reason: string | null) => {
      const stale = !sessionOpen(target.sessionId, target.planId) || !current(target)
      setJob(j.id, 'done')
      if (reason) shelve(id, 'quarantine', reason)
      else shelve(id, stale ? 'discarded' : 'ready', stale ? 'stale' : signalKey(target))
    }
    const lost = (r: Extract<AiResult<unknown>, { ok: false }>) => {
      failed(j, r)
      if (job(j.id)!.status !== 'queued') shelve(id, 'quarantine', 'conferência não concluída')
    }
    if (answer === undefined) {
      const r = await invoke('solve', j.id, (s) => provider.solveItem!(item.public, s))
      if (!db.isOpen || job(j.id)?.status !== 'running') return
      tx(db, () => {
        if (!r.ok) return lost(r)
        const text = r.value.answer.trim()
        if (r.value.ambiguous || !text) return end('ambíguo na conferência')
        const local = gradeClosed(item, text)
        if (local) return end(local.pass ? null : 'chave diverge da conferência')
        db.prepare("UPDATE jobs SET inputRef=?, status='queued', attemptCount=0, updatedAt=? WHERE id=?").run(JSON.stringify({ ...target, check: { id, answer: text } } satisfies Generation), iso(), j.id)
      })
      return afterCall(r)
    }
    const r = await invoke('solve', j.id, (s) => provider.gradeOpenAnswer({ item, attemptId: `conferencia-${id}`, text: answer, passageEn: null }, s))
    if (!db.isOpen || job(j.id)?.status !== 'running') return
    tx(db, () => {
      if (!r.ok) return lost(r)
      const score = gradeVerdict(item, r.value)
      // Em respostas por fatos o alvo pode não ser observável: nulo ali não é divergência.
      const observed = item.private.rubric === 'facts' ? score.targetObserved !== false : score.targetObserved === true
      end(score.pass && observed ? null : 'chave diverge da conferência')
    })
    await afterCall(r)
  }

  // ---------- Professor ----------
  /** Uma chamada depois do treino e, se falhar, só mais uma, no treino seguinte. Interrupção por correção não gasta tentativa. */
  async function review(j: Job): Promise<void> {
    const tutor = opts.tutor!
    const dossier = tutor.buildDossier(j.inputRef)
    if (!dossier || !provider.reviewStudent) return setJob(j.id, 'cancelled', { code: 'stale' })
    const r = await invoke('tutor', j.id, (s) => provider.reviewStudent!(dossier, s))
    if (!db.isOpen || job(j.id)?.status !== 'running') return
    tx(db, () => {
      if (r.ok) {
        tutor.save(j.inputRef, dossier.weekly, r.value)
        return setJob(j.id, 'done', { requestId: r.meta.requestId })
      }
      if (SUSPENDS.includes(r.code)) {
        suspend({ code: r.code, detail: r.detail })
        return setJob(j.id, 'queued', { code: r.code, attempts: job(j.id)!.attemptCount - 1 })
      }
      setJob(j.id, 'failed', { code: r.code })
      tutor.fail(j.inputRef)
    })
    await afterCall(r)
    ctx.emit({ type: 'today-changed' })
  }
  // Estado cancelled, não failed: a análise descartada nunca é repetida, e o resultado tardio encontra o trabalho já encerrado.
  opts.tutor?.attach(() => {
    if (!running?.jobId || job(running.jobId)?.type !== 'tutor') return
    setJob(running.jobId, 'cancelled', { code: 'cancelled' })
    running.abort.abort()
  })
  function reviewLater(sessionId: string): void {
    if (!authorized(profile()) || !opts.tutor?.begin(sessionId)) return
    tx(db, () => {
      // Só o treino mais recente interessa.
      db.prepare("UPDATE jobs SET status='cancelled', lastErrorCode='stale' WHERE type='tutor' AND status IN ('queued','failed') AND inputRef<>?").run(sessionId)
      addJob('tutor', `tutor:${sessionId}`, PRIORITY.tutor, sessionId)
    })
    kick()
  }
  /** Segunda e última tentativa da revisão do treino anterior. */
  function reviewAgain(sessionId: string): void {
    db.prepare(`UPDATE jobs SET status='queued', updatedAt=? WHERE type='tutor' AND status='failed' AND attemptCount<2 AND inputRef=(
      SELECT id FROM sessions WHERE programId=(SELECT programId FROM sessions WHERE id=?) AND kind='day' AND status='COMPLETED' ORDER BY ordinal DESC LIMIT 1)`).run(iso(), sessionId)
  }

  function prefetch(r: Prefetch): void {
    if (opts.tutor) reviewAgain(r.sessionId)
    wanted.set(targetKey(r), signalKey(r))
    tx(db, () => {
      // Item pronto para outra dificuldade ou outro diagnóstico não serve mais.
      db.prepare("UPDATE generated_items SET status='discarded', reason='stale' WHERE status='ready' AND planId=? AND skillId=? AND modality=? AND reason<>?")
        .run(r.planId, r.skillId, r.modality, signalKey(r))
      const p = profile()
      if (!authorized(p) || suspension() || used(p) >= generationCap(p) || !sessionOpen(r.sessionId, r.planId)) return
      const ready = (db.prepare("SELECT count(*) n FROM generated_items WHERE status='ready' AND sessionId=? AND planId=? AND skillId=? AND modality=?")
        .get(r.sessionId, r.planId, r.skillId, r.modality) as { n: number }).n
      if (ready > 1) return
      const mine = db.prepare("SELECT status, lastErrorCode code, inputRef FROM jobs WHERE type='generate' AND json_extract(inputRef,'$.sessionId')=? ORDER BY rowid DESC").all(r.sessionId) as { status: string; code: string | null; inputRef: string }[]
      const same = (q: Prefetch) => targetKey(q) === targetKey(r) && signalKey(q) === signalKey(r)
      if (mine.some((m) => (m.status === 'queued' || m.status === 'running') && same(JSON.parse(m.inputRef) as Prefetch))) return
      // Duas falhas seguidas na sessão: o banco local assume. Lote vazio só pesa para o mesmo alvo e diagnóstico.
      const last = mine.filter((m) => m.status === 'done' || m.status === 'failed').slice(0, 2)
      if (last.length === 2 && last.every((m) => m.status === 'failed' && (m.code !== 'empty' || same(JSON.parse(m.inputRef) as Prefetch)))) return
      const id = ctx.newId()
      addJob('generate', `generate:${id}`, PRIORITY.generate, JSON.stringify(r), id)
    })
    kick()
  }

  function takeGenerated(r: Parameters<AiService['takeGenerated']>[0]): Item | null {
    if (!sessionOpen(r.sessionId, r.planId)) return null
    return tx(db, () => {
      const rows = db.prepare("SELECT id, item FROM generated_items WHERE status='ready' AND sessionId=? AND planId=? AND skillId=? AND modality=? ORDER BY createdAt, rowid")
        .all(r.sessionId, r.planId, r.skillId, r.modality) as { id: string; item: string }[]
      const shown = new Set((db.prepare("SELECT json_extract(content,'$.item') item FROM presentations WHERE skillId=? AND usage='practice'").all(r.skillId) as { item: string }[])
        .map((x) => fingerprint(JSON.parse(x.item) as Item)))
      for (const row of rows) {
        const item = JSON.parse(row.item) as Item
        const repeated = shown.has(fingerprint(item))
        db.prepare('UPDATE generated_items SET status=?, reason=? WHERE id=?').run(repeated ? 'discarded' : 'served', repeated ? 'repetido' : null, row.id)
        if (!repeated) return item
      }
      return null
    })
  }

  // ---------- Textos externos ----------
  /** Uma chamada por data, com o treino parado. Sem repetição: a versão recusada na conferência fica sem substituta naquele dia. */
  async function simplify(j: Job): Promise<void> {
    const { textId, words } = JSON.parse(j.inputRef) as { textId: string; words: { min: number; max: number } }
    const row = db.prepare("SELECT title, paragraphs FROM library_texts WHERE id=? AND origin='news' AND easyParagraphs IS NULL").get(textId) as { title: string; paragraphs: string } | undefined
    if (!row || !provider.rewriteEasy) return setJob(j.id, 'cancelled', { code: 'stale' })
    const source = { title: row.title, paragraphs: JSON.parse(row.paragraphs) as string[] }
    const r = await invoke('easy', j.id, (s) => provider.rewriteEasy!({ ...source, words }, s))
    if (!db.isOpen || job(j.id)?.status !== 'running') return
    const why = r.ok ? checkEasy(r.value, source) : null
    tx(db, () => {
      if (!r.ok) {
        if (SUSPENDS.includes(r.code)) suspend({ code: r.code, detail: r.detail })
        return setJob(j.id, 'failed', { code: r.code })
      }
      if (why) return setJob(j.id, 'failed', { code: 'malformed' })
      db.prepare('UPDATE library_texts SET easyTitle=?, easyParagraphs=?, easyAt=? WHERE id=?').run(r.value.title, JSON.stringify(r.value.paragraphs), iso(), textId)
      setJob(j.id, 'done', { requestId: r.meta.requestId })
    })
    // Só a regra que falhou, nunca o texto.
    if (why) console.error('[ia] versão fácil recusada:', why)
    await afterCall(r)
    ctx.emit({ type: 'today-changed' })
  }
  function easy(textId: string, words: { min: number; max: number }): void {
    const p = profile()
    if (!authorized(p) || suspension() || !provider.rewriteEasy) return
    if (db.prepare("SELECT 1 FROM jobs WHERE type='easy' AND status IN ('queued','running')").get()) return
    addJob('easy', `easy:${today(p)}`, PRIORITY.easy, JSON.stringify({ textId, words }))
    kick()
  }
  /** O aluno está esperando: vai assim que a chamada em curso terminar, sem passar pela fila. */
  async function direct<T extends { notePt: string }>(type: 'explain' | 'doubt', call: ((signal: AbortSignal) => Promise<AiResult<T>>) | undefined): Promise<{ status: 'unavailable'; notePt: string } | { status: 'ready' } & T> {
    const no = (notePt: string) => ({ status: 'unavailable' as const, notePt })
    const blocked = () => {
      const p = profile()
      return !authorized(p) ? 'Ligue as correções do Claude em Preferências para ter esta resposta.'
        : suspension() ? 'O Claude está indisponível agora. Veja o motivo em Preferências.'
        : used(p) >= generationCap(p) ? 'O restante do limite de hoje fica para as correções. Tente amanhã.' : null
    }
    try {
      let why = blocked()
      if (why || !call) return no(why ?? 'Esta resposta não está disponível.')
      waiting++
      try { while (busy) await busy } finally { waiting-- }
      if (!db.isOpen || (why = blocked())) return no(why ?? 'O app está fechando.')
      const run = invoke(type, null, call)
      busy = run.then(clear, clear)
      const r = await run
      if (!db.isOpen) return no('O app está fechando.')
      if (!r.ok && SUSPENDS.includes(r.code)) suspend({ code: r.code, detail: r.detail })
      await afterCall(r)
      return r.ok ? { status: 'ready', ...r.value } : no(blocked() ?? 'O Claude não respondeu agora. Tente de novo.')
    } catch (e) {
      console.error(`[ia] ${type} interrompido:`, e instanceof Error ? e.name : 'erro')
      return no('O Claude não respondeu agora. Tente de novo.')
    } finally {
      // A fila pode ter parado para dar a vez: retoma em qualquer saída.
      if (db.isOpen) kick()
    }
  }

  /** Fora da fila: a busca demora mais de um minuto e não pode atrasar uma correção. null: tente em outra abertura. */
  const search: AiService['search'] = async (input, signal) => {
    const p = profile()
    if (!provider.searchNews || !authorized(p) || suspension() || used(p) >= generationCap(p)) return null
    const id = ctx.newId()
    db.prepare("INSERT INTO usage(id,localDate,type,status,requestedModel,requestedEffort,createdAt) VALUES(?,?,'search','sent',?,?,?)").run(id, today(p), MODEL, EFFORT, iso())
    searching = new AbortController()
    let r: Awaited<ReturnType<NonNullable<typeof provider.searchNews>>>
    try { r = await provider.searchNews(input, AbortSignal.any([signal, searching.signal])) } catch { return [] }
    if (!db.isOpen) return null
    db.prepare('UPDATE usage SET status=?, effectiveModel=?, durationMs=?, errorCode=? WHERE id=?')
      .run(r.ok ? 'ok' : !r.meta && !r.uncertain ? 'not-sent' : r.uncertain ? 'uncertain' : 'error', r.meta?.effectiveModel ?? null, r.meta?.durationMs ?? null, r.ok ? null : r.code, id)
    if (!r.ok && SUSPENDS.includes(r.code)) suspend({ code: r.code, detail: r.detail })
    // null: nada foi enviado, e vale tentar de novo. Vazio: enviado e sem resultado, fica para outro dia.
    return r.ok ? r.value.articles : !r.meta && !r.uncertain ? null : []
  }

  const explain: AiService['explain'] = (input) => direct('explain', provider.explainExcerpt && ((s) => provider.explainExcerpt!(input, s)))
  const doubt: AiService['doubt'] = (input) => direct('doubt', provider.answerDoubt && ((s) => provider.answerDoubt!(input, s)))

  // ---------- Conta ----------
  async function verify(): Promise<boolean> {
    const r = await provider.checkRoute()
    route = { status: r.status, detail: r.detail }
    return r.status === 'ready'
  }

  /** Para o que está em curso. Correção interrompida fica à espera de um pedido do usuário: pode ter sido consumida. */
  function cancelAll(): void {
    halted = true
    clearTimeout(timer)
    searching?.abort()
    tx(db, () => {
      const fixes = db.prepare(`SELECT inputRef FROM jobs WHERE status='running' AND ${FIXES}`).all() as { inputRef: string }[]
      db.prepare("UPDATE jobs SET status='cancelled', lastErrorCode='cancelled', updatedAt=? WHERE type='generate' AND status IN ('queued','running')").run(iso())
      db.prepare("UPDATE jobs SET status='failed', lastErrorCode='cancelled', updatedAt=? WHERE status='running'").run(iso())
      if (running) db.prepare("UPDATE usage SET status='uncertain', errorCode='cancelled' WHERE id=?").run(running.usageId)
      for (const f of fixes) engine().markPending(f.inputRef, 'cancelled')
    })
    running?.abort.abort()
  }

  async function configure(input: Parameters<AiService['configure']>[0]): Promise<void> {
    const consent = input.mode === 'local' || input.consent === false ? null : input.consent ? iso() : profile().consentAt
    const mode = consent ? 'subscription' : 'local'
    tx(db, () => {
      db.prepare('UPDATE profiles SET aiMode=?, aiConsentAt=?').run(mode, consent)
      if (input.execPath !== undefined) db.prepare('UPDATE profiles SET aiExecPath=?').run(input.execPath)
    })
    note = input.mode === 'subscription' && !consent ? 'Autorize o envio das respostas para ligar as correções.' : ''
    if (mode === 'local') cancelAll()
    if (input.mode === 'subscription') {
      const ok = await verify()
      if (db.isOpen) suspend(ok ? null : { code: route.status === 'missing-cli' || route.status === 'unsupported' ? 'unsupported' : 'auth', detail: route.detail })
      if (ok && mode === 'subscription') kick()
    } else {
      route = { status: 'unchecked', detail: '' }
      suspend(null)
    }
    changed()
  }

  async function test(inference: boolean): Promise<void> {
    note = ''
    const ok = await verify()
    const s = suspension()
    if (ok && s && (s.code === 'auth' || s.code === 'unsupported')) suspend(null)
    if (inference && ok) {
      while (busy) await busy
      const p = profile()
      if (!authorized(p)) note = 'Autorize o envio das respostas antes do teste com uso da conta.'
      else if (used(p) >= p.limit) note = 'O limite diário de chamadas do Read90 foi atingido.'
      else {
        const run = invoke('test', null, (signal) => provider.testConnection(signal))
        busy = run.then(clear, clear)
        const r = await run
        if (!db.isOpen) return
        if (r.ok) suspend(null)
        else if (SUSPENDS.includes(r.code)) suspend({ code: r.code, detail: r.detail })
        note = r.ok ? 'Teste concluído. O Claude respondeu ao Read90.' : r.code === 'limit' ? '' : `O teste falhou. ${r.detail}`.trim()
      }
    }
    kick()
    changed()
  }

  function retry(jobId?: string): void {
    tx(db, () => {
      suspend(null)
      db.prepare("UPDATE jobs SET status='queued', attemptCount=0, retryAt=NULL, lastErrorCode=NULL, updatedAt=:at WHERE type IN ('grade','second','dispute') AND status IN ('failed','queued') AND (:id IS NULL OR id=:id)").run({ at: iso(), id: jobId ?? null })
    })
    note = ''
    kick()
    changed()
  }

  function settings(): AiSettings {
    const p = profile()
    const s = suspension()
    const count = (sql: string, ...a: string[]) => (db.prepare(sql).get(...a) as { n: number }).n
    const usedToday = used(p)
    const status: AiSettings['status'] = !s ? route.status
      : s.code === 'limit' ? 'limit'
      : s.code === 'substituted' ? 'suspended'
      : route.status !== 'unchecked' && route.status !== 'ready' ? route.status
      : s.code === 'unsupported' ? 'unsupported' : 'suspended'
    const renewsAt = s?.code === 'limit' && s.detail ? s.detail : null
    const line = note
      || (s?.code === 'limit' ? `O Claude informou que o limite do plano foi atingido${renewsAt ? `. Renova: ${renewsAt}` : ''}. As correções aguardam sua retomada.` : '')
      || (s ? `Correções suspensas. ${s.detail}` : '')
      || (!authorized(p) ? (route.status === 'unchecked' ? 'Modo local. As correções de texto aguardam conexão.' : route.detail) : '')
      || (usedToday >= p.limit ? 'Limite diário de chamadas do Read90 atingido. As correções continuam amanhã.' : '')
      || (route.status === 'unchecked' ? 'Correções ligadas. A conexão será verificada no próximo envio.' : route.detail)
    return {
      mode: p.mode, status, statusLine: line, execPath: p.execPath, consentAt: p.consentAt, requested: 'Sonnet 5.6 · Médio',
      usedToday, dailyLimit: p.limit,
      failuresToday: count("SELECT count(*) n FROM usage WHERE localDate=? AND status IN ('error','uncertain') AND NOT (type IN ('tutor','easy') AND errorCode IS 'cancelled')", today(p)),
      queue: count(`SELECT count(*) n FROM jobs WHERE ${FIXES} AND status IN ('queued','running','failed')`),
      renewsAt,
    }
  }

  // Queda do app com chamada em curso: o envio pode ter sido consumido, então nada é reenviado sozinho.
  const interrupted = db.prepare(`SELECT inputRef FROM jobs WHERE status='running' AND ${FIXES}`).all() as { inputRef: string }[]
  tx(db, () => {
    db.prepare("UPDATE jobs SET status='failed', lastErrorCode='uncertain' WHERE status='running' AND type<>'generate'").run()
    db.prepare("UPDATE jobs SET status='cancelled', lastErrorCode='stale' WHERE status IN ('running','queued') AND type='generate'").run()
    db.prepare("UPDATE usage SET status='uncertain', errorCode='uncertain' WHERE status='sent'").run()
  })
  if (interrupted.length) setImmediate(() => { if (db.isOpen) for (const i of interrupted) engine().markPending(i.inputRef, 'uncertain') })

  // Correção que falhou por resposta ilegível ou falta de rede volta sozinha; só falha de data anterior, para ser uma rodada por dia.
  const stuck = (db.prepare(`SELECT id, updatedAt FROM jobs WHERE status='failed' AND ${FIXES} AND lastErrorCode IN ('malformed','offline')
    AND EXISTS (SELECT 1 FROM grades WHERE attemptId=jobs.inputRef AND current=1 AND status IN ('pending','disputed'))`).all() as { id: string; updatedAt: string }[])
    .filter((j) => localDate(Date.parse(j.updatedAt), profile().timezone) < today(profile()))
  for (const j of stuck) db.prepare("UPDATE jobs SET status='queued', priority=?, attemptCount=0, retryAt=NULL, lastErrorCode=NULL, updatedAt=? WHERE id=?").run(PRIORITY.pending, iso(), j.id)
  // Nenhum comando precisa acontecer para a fila andar; o envio só sai depois que o engine existe.
  if (stuck.length) kick()

  return {
    enqueueGrade(attemptId, priority) {
      tx(db, () => {
        // A resposta atual é a mais recente; as anteriores passam a pendentes.
        if (priority === 'current') db.prepare("UPDATE jobs SET priority=? WHERE status='queued' AND priority=?").run(PRIORITY.pending, PRIORITY.current)
        addJob('grade', `grade:${attemptId}`, PRIORITY[priority], attemptId)
      })
    },
    enqueueDispute(attemptId) {
      const { n } = db.prepare('SELECT coalesce(max(revision),0) n FROM grades WHERE attemptId=?').get(attemptId) as { n: number }
      addJob('dispute', `dispute:${attemptId}:${n}`, PRIORITY.dispute, attemptId)
    },
    kick,
    easy,
    explain, doubt, search,
    prefetch,
    takeGenerated,
    sessionEnded(sessionId) {
      ended.add(sessionId)
      // A geração já enviada termina, mas o resultado é descartado.
      db.prepare("UPDATE jobs SET status='cancelled', lastErrorCode='stale', updatedAt=? WHERE type='generate' AND status='queued' AND json_extract(inputRef,'$.sessionId')=?").run(iso(), sessionId)
      db.prepare("UPDATE generated_items SET status='discarded', reason='stale' WHERE (status='ready' OR reason=?) AND sessionId=?").run(UNSOLVED, sessionId)
      reviewLater(sessionId)
    },
    canGrade(attemptId) {
      const p = profile()
      return authorized(p) && !suspension() && used(p) < p.limit
        && (!attemptId || !!db.prepare("SELECT 1 FROM jobs WHERE inputRef=? AND type IN ('grade','second') AND status IN ('queued','running')").get(attemptId))
    },
    settings,
    configure,
    test,
    pending() {
      const rows = db.prepare(`SELECT j.id jobId, j.type, j.status, j.lastErrorCode code, j.createdAt since, json_extract(p.content,'$.item.public.instructionPt') instruction
        FROM jobs j JOIN attempts a ON a.id=j.inputRef JOIN presentations p ON p.id=a.presentationId
        WHERE j.${FIXES} AND j.status IN ('queued','running','failed') ORDER BY j.priority, j.createdAt`).all() as
        { jobId: string; type: JobType; status: string; code: string | null; since: string; instruction: string }[]
      return rows.map(({ jobId, type, status, code, since, instruction }) => ({
        jobId, since, label: `${type === 'dispute' ? 'Revisão pedida' : 'Correção'}: ${instruction.length > 80 ? `${instruction.slice(0, 79)}…` : instruction}`,
        status: status === 'running' ? 'Em correção' : status === 'queued' ? 'Na fila' : WHY[code ?? ''] ?? 'Não concluída',
      }))
    },
    retry,
    cancelAll,
  }
}

const WHY: Record<string, string> = {
  timeout: 'Sem resposta no prazo. O envio pode ter sido contado', uncertain: 'Interrompida. O envio pode ter sido contado', cancelled: 'Interrompida',
  crashed: 'O Claude Code falhou', offline: 'Sem conexão', refused: 'O Claude recusou o pedido', malformed: 'A resposta do Claude não pôde ser usada',
}
