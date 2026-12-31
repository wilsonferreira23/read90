// Máquina de estados da sessão (§4). Cada comando é uma transação curta; nada espera a rede com ela aberta.
import { budgetFor, breakPoints, finish, isExam, SESSION_CAP } from '../../domain/budget.ts'
import { addDays, localDate } from '../../domain/calendar.ts'
import { gradeClosed, looksPortuguese, normalize, unknownScore } from '../../domain/grading.ts'
import { diff, sureMiss } from '../../domain/words-diff.ts'
import { POLICY_VERSION } from '../../domain/plan.ts'
import { EXPLAIN_VERSION } from '../../content/explain/index.ts'
import { named } from '../../content/names.ts'
import type { Tutor } from '../../ai/tutor.ts'
import type { DoubtRequest, Item, Score, VocabStore } from '../../domain/types.ts'
import { MAX_ANSWER, type Commands, type Explanation, type Result, type Seen, type SessionView } from '../../shared/api.ts'
import { tx } from '../db/open.ts'
import type { Adaptive, AiService, Ctx, Engine, News } from '../ports.ts'
import { createGrades, localVerdict } from './grades.ts'
import { createRewrite } from './message.ts'
import { createPicker, TURN } from './pick.ts'
import { createReading, type ReadingRecord } from './reading.ts'
import { createSummaries } from './summary.ts'
import { type Attempt, catalogOf, createStore, Fail, freshState, iso, itemOf, MIN, practiceTime, isLadder, sealed, wordsInside, type Presentation, type Session, sha } from './store.ts'
import { createTimer } from './time.ts'
import { createToday } from './today.ts'
import { createViews, hintsOf, nextStep } from './view.ts'
import { createGames } from './games.ts'
import { createWords } from './words.ts'

const PROTOCOL = 'parallel.2'
const said = (e: Explanation) => [e.note.map(n => n.text).join(''), ...e.lines.map(l => `${l.en.map(t => t.parts.map(p => p.text).join('')).join(' ')} = ${l.pt}`)]
/** O rascunho aceita mais que o envio: quem passou do limite pausa e volta sem perder o texto. */
const MAX_DRAFT = 1_000_000
const OPEN_COLLECTION = "SELECT 1 FROM assessments WHERE sessionId=? AND status='open'"
type Cmd = { commandId: string; sessionId: string; expectedRevision: number }

type Extra = 'answerWord' | 'endGame' | 'startReading' | 'readingBeat' | 'readingLookup' | 'endReading' | 'answerReading'
  | 'readingChoices' | 'addOwnText' | 'deleteOwnText' | 'saveReadingWord' | 'rateReading'
export type SessionEngine = Engine & { [K in Extra]: (input: Commands[K]['in']) => Result<Commands[K]['out']> } & {
  /** O trecho e a frase em volta: é tudo que sai do Mac em explainExcerpt. */
  /** O que está na tela e a pergunta: é tudo que sai do Mac em askDoubt. */
  doubt(input: Commands['askDoubt']['in']): Result<DoubtRequest>
  readingExcerpt(input: Commands['explainExcerpt']['in']): Result<{ text: string; context: string }>
  readingHistory(): ReadingRecord[]
}

export function createEngine(ctx: Ctx, deps: { adaptive: Adaptive; ai: AiService; vocab?: VocabStore | null; tutor?: Pick<Tutor, 'priorities' | 'message'>; news?: Pick<News, 'known' | 'settings' | 'refresh'> }): SessionEngine {
  const { adaptive, ai, vocab = null, tutor, news } = deps
  const st = createStore(ctx)
  const timer = createTimer(st, adaptive)
  const grades = createGrades(st, adaptive)
  const summaries = createSummaries(st, grades, vocab)
  const picker = createPicker(st, grades, adaptive, ai, tutor)
  const rewrite = createRewrite(st, picker)
  const words = createWords(st, vocab, picker.blocks)
  const reading = createReading(st, vocab, news)
  const games = createGames(st, picker)
  const views = createViews(st, picker, summaries, words, games)
  const today = createToday(st, grades, summaries, ai, reading, words, tutor)

  // ---------- Contorno dos comandos ----------
  function guard<T>(fn: () => T): Result<T> {
    const restore = timer.snapshot(), rewind = reading.snapshot()
    try {
      return { ok: true, data: fn() }
    } catch (e) {
      restore()
      rewind()
      if (e instanceof Fail) return { ok: false, errorCode: e.code, retryable: e.retryable, message: e.message, ...(e.current === undefined ? {} : { current: e.current }) }
      const sqlite = e instanceof Error && (e as { code?: string }).code === 'ERR_SQLITE_ERROR'
      if (!sqlite) console.error('[sessão]', e)
      return sqlite
        ? { ok: false, errorCode: 'STORAGE_FAILED', retryable: true, message: 'Não foi possível gravar agora. Seu texto continua na tela; copie-o se quiser e tente de novo.' }
        : { ok: false, errorCode: 'INTERNAL', retryable: true, message: 'Algo não funcionou como esperado. Seu progresso salvo está preservado.' }
    }
  }
  const invalid = (message = 'Pedido inválido.') => new Fail('INVALID_INPUT', message)
  const isId = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 200

  function load(id: string): Session {
    const s = st.session(id)
    if (!s) throw new Fail('NOT_FOUND', 'Sessão não encontrada.')
    return s
  }

  /** Comando de sessão: idempotência, revisão, tempo, efeito e revisão nova na mesma transação. */
  function command<I extends Cmd>(name: string, input: I, fn: (s: Session, input: I) => void): Result<SessionView> {
    return guard(() => {
      if (!input || !isId(input.commandId) || !isId(input.sessionId) || !Number.isInteger(input.expectedRevision)) throw invalid()
      const { expectedRevision, commandId, ...payload } = input
      const hash = sha([name, payload])
      tx(ctx.db, () => {
        const done = st.get<{ payloadHash: string }>('SELECT payloadHash FROM commands WHERE commandId=?', commandId)
        if (done) {
          if (done.payloadHash !== hash) throw new Fail('CONFLICT', 'Este comando já foi usado com outro conteúdo.')
          return
        }
        const s = load(input.sessionId)
        if (s.revision !== expectedRevision) throw new Fail('STALE_REVISION', 'A tela estava desatualizada. Seu rascunho foi mantido.', true, views.session(s))
        timer.flush(s)
        fn(s, input)
        commit(s)
        st.insert('commands', { commandId, name, payloadHash: hash, createdAt: iso(st.now()) })
        timer.touch(s)
      })
      return settle(input.sessionId)
    })
  }
  const commit = (s: Session) => { s.revision++; st.save(s) }

  /** Depois do commit: fecha o dia se for a hora, acorda a IA e devolve o estado confirmado. */
  function settle(id: string): SessionView {
    let s = load(id)
    if (s.status === 'CLOSING') s = close(id)
    background(s)
    return views.session(s)
  }
  /** Trabalho opcional: uma falha aqui nunca desfaz o que já foi confirmado. */
  function background(s: Session): void {
    try {
      picker.prefetch(s)
      ai.kick()
    } catch (e) { console.error('[sessão] preparo em segundo plano:', e instanceof Error ? e.name : 'erro') }
  }
  /** Emite depois que a transação do chamador termina. */
  const emitSession = (id: string) => queueMicrotask(() => {
    if (!ctx.db.isOpen) return
    const s = st.session(id)
    if (s) ctx.emit({ type: 'session', view: views.session(s) })
  })
  const emitToday = () => queueMicrotask(() => ctx.emit({ type: 'today-changed' }))

  // ---------- Fluxo ----------
  function current(s: Session, presentationId: string): Presentation {
    if (!isId(presentationId)) throw invalid()
    if (s.status !== 'ACTIVE') throw new Fail('NOT_ALLOWED', 'O treino está pausado. Retome para continuar.')
    if (s.state.pid !== presentationId) throw new Fail('NOT_ALLOWED', 'Esta questão já não está aberta.')
    return st.presentation(presentationId)!
  }
  function openItem(s: Session, presentationId: string): Presentation {
    const p = current(s, presentationId)
    if (s.state.screen !== 'item' || p.state !== 'OPEN') throw new Fail('NOT_ALLOWED', 'Esta questão já foi respondida.')
    return p
  }

  function pause(s: Session, reason: string): void {
    if (s.status === 'BREAK') endBreak(s)
    s.status = 'PAUSED'
    s.state.pauseReason = reason
    s.state.idle = false
    timer.closeSegment(s)
  }
  /** Só o intervalo planejado conta como pausa; o resto é ausência. */
  function endBreak(s: Session): void {
    if (s.state.breakAt) s.breakMs += Math.max(0, Math.min(st.now() - Date.parse(s.state.breakAt), s.state.breakMinutes * MIN))
    s.state.breakAt = null
  }

  const examPending = (s: Session) => s.state.phase === 'exam' && picker.examLeft(s).length > 0

  /** Cobertura (§4.4.3): revisão prioritária, dois textos, produção própria e duas oportunidades do objetivo sem modelo. */
  function covered(s: Session, early: boolean): boolean {
    if (s.track === 'milestone' || s.track === 'final' || s.track === 'followup') return true
    if (s.track === 'maintenance' || s.state.phase === 'exam') return false
    const rows = st.all<{ passage: string | null; modality: string; skillId: string; guided: number; slot: string }>(
      `SELECT DISTINCT p.id, json_extract(p.content,'$.item.public.passageEn') passage, p.modality, p.skillId, p.guided, p.slot FROM presentations p JOIN attempts a ON a.presentationId=p.id
       WHERE p.sessionId=? AND p.usage='practice' AND a.kind='answer'`, s.id)
    const texts = new Set(rows.filter(r => r.passage).map(r => r.passage)).size
    const chances = rows.filter(r => !r.guided && r.skillId === picker.focusOf(s) && r.slot !== 'review').length
    const enough = texts >= 2 && rows.some(r => r.modality === 'WRITE') && chances >= 2
    const { active, budget } = practiceTime(s)
    // Com escrita livre ou texto do dia ainda por fazer, o treino segue até o orçamento.
    return enough && (isExam(s.track) ? active >= budget * TURN : early || !picker.leftover(s))
  }

  /** early: a própria pessoa pediu para concluir, e a cobertura basta. */
  function decide(s: Session, exhausted = false, early = false) {
    const capped = s.activeMs >= SESSION_CAP * MIN
    const practice = practiceTime(s), budget = practice.budget / MIN, active = practice.active / MIN
    const decision = finish({
      track: s.track, active: exhausted || capped ? Math.max(budget, active) : active, budget, read: s.state.did.READ, write: s.state.did.WRITE,
      examDone: !examPending(s), covered: covered(s, early), fatigueConfirmed: s.state.fatigue.confirmed,
    })
    return decision === 'resume' && s.state.overtime && !exhausted ? 'continue' : decision
  }

  const partnerAnswered = (p: Presentation) => !!st.get(
    `SELECT 1 FROM method_assignments a JOIN method_assignments b ON b.pairId=a.pairId AND b.id<>a.id JOIN method_outcomes o ON o.assignmentId=b.id AND o.horizon='main' WHERE a.id=?`, p.assignmentId)

  /** Resolvida a segunda verificação do par, mostra a correção guardada da primeira; nos demais casos, segue. */
  function proceed(s: Session, p: Presentation, afterRest = false): void {
    const { held } = s.state
    if (held?.partner !== p.id) return advance(s, afterRest)
    Object.assign(s.state, { held: null, pid: held.pid, aid: held.aid, exposing: false, reconstructing: false, screen: 'feedback' })
    reflect(s, st.presentation(held.pid)!)
  }

  /** Encerra, pausa ou serve o próximo item. `s.state.pid` já está resolvido. */
  function advance(s: Session, afterRest = false): void {
    const x = s.state
    Object.assign(x, { pid: null, aid: null, exposing: false, reconstructing: false, screen: 'next' })
    if (x.phase === 'exam' && !examPending(s)) {
      st.run("UPDATE assessments SET status='collected' WHERE sessionId=? AND status='open'", s.id)
      st.run(`UPDATE assessments SET status='graded' WHERE sessionId=? AND status='collected' AND ?=0`, s.id, grades.pendingIn(s.id))
      if (s.track === 'diagnostic' || s.track === 'intermediate') { x.phase = 'practice'; x.practiceStartMs = s.activeMs }
    }
    const d = decide(s)
    // Em dia de prova, a coleta pode ter usado todo o tempo ou não ter prática depois: as palavras vêm antes de encerrar.
    if (isExam(s.track) && (d === 'complete' || d === 'budget') && words.next(s, true)) return
    if (ends(s, d)) return
    if (!afterRest) {
      const points = breakPoints(s.track)
      const at = points[s.breaksTaken]
      if (s.kind === 'day' && at !== undefined && s.activeMs >= at && s.activeMs < s.budgetMs && !picker.openText(s)) {
        while (s.breaksTaken < points.length && s.activeMs >= points[s.breaksTaken]!) s.breaksTaken++
        s.status = 'BREAK'
        x.breakAt = iso(st.now())
        timer.closeSegment(s)
        return
      }
      if (x.softStopMs !== null && s.activeMs >= x.softStopMs) {
        x.softStopMs = null
        return pause(s, 'Você fez a parte de hoje que cabia no seu tempo. O restante continua quando quiser.')
      }
    }
    if (x.phase === 'exam') {
      const offer = views.groupOffer(s)
      if (x.unknownRun >= 3 && offer) { x.screen = 'group'; return }
    } else if (x.fatigue.stage === 'ask') { x.screen = 'fatigue'; return }
    serve(s)
  }

  function serve(s: Session): void {
    if (words.next(s) || rewrite.next(s) || games.next(s)) return
    const result = picker.next(s)
    if (result === 'served') return
    if (result === 'no-time') {
      // O resto do saldo não comporta mais nada. Se ainda falta leitura ou escrita, a volta serve só isso; sem esta marca, o treino pausaria a cada retomada.
      s.state.overtime ||= !s.state.words || s.state.words.done
      if (ends(s, decide(s, true))) return
    }
    // Fila vazia: na manutenção o que havia foi visto; no treino com leitura e escrita respondidas, mesmo com “Ainda não sei”, ele encerra e o motivo fica registrado. Sem elas, é erro recuperável, nunca conclusão.
    const tried = st.get<{ n: number }>('SELECT COUNT(DISTINCT p.modality) n FROM attempts a JOIN presentations p ON p.id=a.presentationId WHERE p.sessionId=?', s.id)!.n
    if (s.kind === 'maintenance' && tried) { ends(s, 'maintained'); return }
    if (s.state.phase === 'practice' && s.track !== 'normal' && s.track !== 'intensive' && s.state.did.READ && s.state.did.WRITE) { ends(s, 'complete'); return }
    if ((s.track === 'normal' || s.track === 'intensive') && tried === 2) {
      st.log(s.id, 'content-exhausted', 'As atividades do dia acabaram antes do tempo.')
      ends(s, 'exhausted')
      return
    }
    st.log(s.id, 'content-missing', 'Sem atividade elegível para o saldo atual.')
    pause(s, 'Não encontramos a próxima atividade. Seu progresso está salvo; tente retomar.')
  }

  function ends(s: Session, d: ReturnType<typeof decide> | 'exhausted'): boolean {
    if (d === 'continue') return false
    timer.closeSegment(s)
    if (d === 'resume') {
      const missing = examPending(s) ? 'responder algumas questões' : !s.state.did.WRITE ? 'uma resposta escrita em inglês' : 'uma leitura'
      pause(s, `O tempo deste treino acabou e ainda falta ${missing}. Ao retomar, você faz só isso.`)
      return true
    }
    s.status = 'CLOSING'
    s.stopReason = d
    return true
  }

  /** Encerramento reexecutável: ou tudo grava, ou a sessão segue em CLOSING. */
  function close(id: string): Session {
    const s = tx(ctx.db, () => {
      const s = load(id)
      if (s.status !== 'CLOSING') return s
      const date = st.today(s)
      const last = st.lastCompletion(s.programId)
      if (s.kind === 'day' && last !== null && date < last) {
        // Relógio atrasado: espera voltar à data do último treino.
        pause(s, 'A data do Mac está antes do seu último treino concluído. Confira o relógio ou o fuso em Preferências.')
        s.state.blockedDate = addDays(last, -1)
        s.stopReason = null
        commit(s)
        return s
      }
      const at = iso(st.now())
      Object.assign(s, { status: 'COMPLETED', completedAt: at, localCompletionDate: date })
      s.revision++
      st.run("UPDATE sessions SET status='COMPLETED', completedAt=?, localCompletionDate=?, state=?, revision=? WHERE id=?", at, date, JSON.stringify(s.state), s.revision, s.id)
      st.log(s.id, 'finish', s.stopReason!, {
        blocks: picker.blocks(s).slice(0, s.state.block + 1).map(b => b.kind), pending: grades.pendingIn(s.id), carried: s.state.repairs.map(r => `${r.skillId}|${r.modality}`),
      })
      const ladder = picker.ladderLog(s)
      if (ladder) st.log(s.id, 'ladder', ladder.reason, ladder.detail)
      if (s.kind === 'day' && s.ordinal === 90) st.run("UPDATE programs SET status='FINISHED', finishedAt=? WHERE id=?", at, s.programId)
      summaries.refresh(s)
      if (s.kind === 'day' && s.ordinal! % 7 === 0) summaries.weekly(s)
      return s
    })
    if (s.status === 'COMPLETED') {
      timer.stop()
      ai.sessionEnded(s.id)
      news?.refresh()
      emitToday()
    }
    return s
  }

  // ---------- Início e retomada ----------
  function resumeSession(s: Session): void {
    if (st.clockBack(s)) throw new Fail('DAY_CLOSED', 'A data do Mac está antes do seu último treino. Confira o relógio ou o fuso em Preferências.', false, views.session(s))
    s.state.blockedDate = null
    if (s.status === 'BREAK') endBreak(s)
    s.status = 'ACTIVE'
    const { active, budget } = practiceTime(s)
    s.state.overtime ||= (active >= budget || s.activeMs >= SESSION_CAP * MIN) && (!s.state.words || s.state.words.done)
    // Descanso feito: o sinal de cansaço precisa aparecer de novo para encurtar o dia.
    s.state.fatigue.confirmed = false
    timer.stop()
    timer.flush(s)
    if (s.state.screen === 'waiting' && !ai.canGrade(s.state.aid!)) showPending(s, st.presentation(s.state.pid!)!)
    if (s.state.screen === 'next') advance(s, true)
  }

  function create(kind: Session['kind'], programId: string, ordinal: number | null, short: boolean): Session {
    const p = st.program()!
    const profile = st.profile()!
    const now = iso(st.now())
    const id = ctx.newId()
    const built = kind === 'day' ? today.plan(p, ordinal!) : null
    const track = built?.track ?? (kind === 'maintenance' ? 'maintenance' : 'followup')
    const exam = kind !== 'maintenance' && isExam(track)
    let planId: string | null = null
    if (built) {
      planId = ctx.newId()
      const { plan, seed, cut } = built
      st.insert('plans', {
        id: planId, programId, ordinal, seed, track, plannedFocus: ctx.content.curriculum[ordinal! - 1]!.skillId, actualFocus: plan.focus.skillId, adaptationReason: plan.reason,
        blocks: JSON.stringify(plan.blocks), limits: JSON.stringify({ ...plan.limits, noveltyCut: cut, secondary: plan.secondary, stretch: plan.focus.stretch }), policyVersion: POLICY_VERSION, hash: plan.hash, createdAt: now,
      })
      if (!p.startedAt) st.run('UPDATE programs SET startedAt=? WHERE id=?', now, programId)
    }
    const state = freshState(exam ? 'exam' : 'practice')
    const practiceMs = budgetFor(track).active * MIN
    if (kind === 'day') {
      // Reparos que não couberam voltam no treino seguinte, já liberados.
      const last = st.get<{ state: string }>("SELECT state FROM sessions WHERE programId=? AND kind='day' AND status='COMPLETED' ORDER BY ordinal DESC LIMIT 1", programId)
      if (last) state.repairs = (JSON.parse(last.state) as Session['state']).repairs.slice(0, 8).map(r => ({ ...r, seq: -100, activeMs: -practiceMs }))
      if (short) state.softStopMs = Math.round(practiceMs / 2)
      state.wordsMs = words.estimate(programId, ordinal!, practiceMs, short)
    }
    st.insert('sessions', {
      id, programId, kind, ordinal, planId, track, status: 'ACTIVE', budgetMs: practiceMs + (wordsInside(track) ? 0 : state.wordsMs!), timezone: profile.timezone, startedAt: now, startLocalDate: localDate(st.now(), profile.timezone), state: JSON.stringify(state),
    })
    if (exam) {
      const form = ctx.content.assessment(kind === 'followup' ? 'followup' : ordinal!)
      if (!form) throw new Fail('CONTENT_MISSING', 'A avaliação deste dia não foi encontrada. Seu progresso está salvo.', true)
      st.insert('assessments', {
        id: ctx.newId(), programId, sessionId: id, ordinal, formId: form.id, protocolVersion: PROTOCOL, status: 'open', questionOrder: JSON.stringify([...form.core, ...form.extended, ...form.task].map(i => i.item.id)), createdAt: now,
      })
    }
    const s = load(id)
    if (built?.cut) st.log(id, 'novelty-cut', 'Duas semanas com menos da metade dos alvos recuperados: menos alvos novos.', { cut: built.cut, policyVersion: POLICY_VERSION })
    if (kind === 'day') adaptive.onSessionStart({ sessionId: id, programId, ordinal: ordinal!, track, activeMinutes: practiceMs / MIN })
    timer.stop()
    timer.flush(s)
    serve(s)
    return s
  }

  /** Manutenção deixada pela metade não segura o treino da data seguinte. */
  function dropStaleVisit(programId: string): void {
    const open = st.openSession(programId)
    if (open?.kind !== 'maintenance' || st.today(open) <= open.startLocalDate) return
    tx(ctx.db, () => {
      timer.closeSegment(open)
      open.stopReason = 'maintained'
      open.status = 'CLOSING'
      commit(open)
    })
    close(open.id)
  }

  // ---------- Respostas ----------
  function addAttempt(p: Presentation, o: { submissionId: string; text: string; kind: Attempt['kind']; pasted?: boolean; hesitated?: boolean; payloadHash: string }): Attempt {
    const before = st.attempts(p.id)
    const id = ctx.newId()
    st.insert('attempts', {
      id, presentationId: p.id, attemptNo: before.length + 1, submissionId: o.submissionId, text: o.text, kind: o.kind, assistanceAtSubmit: p.assistance, pasted: Number(!!o.pasted), hesitated: Number(!!o.hesitated),
      spentMs: Math.max(0, st.presentation(p.id)!.activeMs - before.reduce((n, a) => n + a.spentMs, 0)), submittedAt: iso(st.now()), payloadHash: o.payloadHash,
    })
    return st.attempts(p.id).at(-1)!
  }
  const answerHash = (i: Commands['submitAnswer']['in']) => sha([i.presentationId, i.text, i.unknown, i.pasted, i.hesitated])

  /** Resposta igual à do gabarito nunca é português, tenha o acento que tiver. */
  const inPortuguese = (item: Item, text: string) => looksPortuguese(text) === 'pt' && !item.private.examples.some(e => normalize(e, 'en-US') === normalize(text, 'en-US'))

  /** Corrige aqui o que é decidível; o resto fica pendente e entra na fila na mesma transação. Devolve se foi decidido. */
  function gradeNow(a: Attempt, p: Presentation, priority: 'current' | 'pending'): boolean {
    const item = itemOf(p)
    const portuguese = p.usage === 'practice' && p.modality === 'WRITE' && a.kind !== 'unknown' && inPortuguese(item, a.text)
    const known = a.kind === 'unknown' || a.kind === 'group-unknown' || portuguese ? unknownScore() : gradeClosed(item, a.text)
    const step = known || !isLadder(p.slot) || item.kind !== 'translate' ? null : gradeStep(item, a.text)
    const score = known ?? step?.score ?? null
    if (score) {
      const tip = step ? step.tip : portuguese ? 'Tente escrever em inglês. Se precisar, peça uma pista.' : score.pass || a.kind === 'unknown' || p.usage === 'assessment' ? '' : hintsOf(item)[0] ?? 'Releia o pedido e confira cada parte da sua resposta.'
      grades.record(a, p, { status: 'judged', source: 'local', score, verdict: localVerdict(item, a.id, score, tip) })
      return true
    }
    grades.record(a, p, { status: 'pending', source: 'local', score: null, verdict: localVerdict(item, a.id, null) })
    ai.enqueueGrade(a.id, priority)
    return false
  }

  /** Escada: só a pontuação difere, ou o erro é certo e de poucas palavras. null = quem decide é o Claude. */
  function gradeStep(item: Item, text: string): { score: Score; tip: string } | null {
    const d = diff(text, item.private.examples)
    if (!d.edits.length) return { score: { score: 100, pass: true, targetObserved: true, critical: false }, tip: '' }
    const tip = vocab && sureMiss(d, { known: w => !!vocab.find(w) || !!ctx.content.gloss(w, item), same: (a, b) => { const x = vocab.find(a); return !!x && x.id === vocab.find(b)?.id } })
    return tip ? { score: unknownScore(), tip } : null
  }

  /** A reescrita que não cabe hoje entra no treino seguinte, por message.ts. */
  const rewriteFits = (s: Session, p: Presentation) => catalogOf(p).seconds / 2 <= picker.secondsLeft(s) && picker.againFits(s, p)

  /** Efeitos da correção na sessão: ajuda mostrada, reparo e sinal de queda. */
  function reflect(s: Session, p: Presentation): void {
    const attempts = st.attempts(p.id)
    const last = attempts.at(-1)!
    const g = st.grade(last.id)!
    if (p.usage !== 'practice' || g.status !== 'judged') return
    const missed = !g.pass
    if (missed && last.kind !== 'unknown' && last.kind !== 'reconstruct' && p.assistance === 'H0' && hintsOf(itemOf(p)).length && JSON.parse(g.result).feedbackPt === hintsOf(itemOf(p))[0]) {
      // A orientação do erro local é a própria primeira pista: fica registrada antes de aparecer.
      st.run("UPDATE presentations SET assistance='H1', hintsShown=MAX(hintsShown,1) WHERE id=?", p.id)
    }
    const late = p.slot === 'message' && last.attemptNo === 1 && !rewriteFits(s, p)
    if (late || missed && nextStep(p, attempts, g, picker.againFits(s, p)) !== 'retry') st.run("UPDATE presentations SET assistance='H4' WHERE id=?", p.id)
    if (last.attemptNo !== 1 || p.slot === 'rewrite') return
    const bypassed = !missed && JSON.parse(g.result).targetObserved === false
    // Texto do dia que não passou não prova falha na forma, mas pede uma questão que a meça. A mensagem trata de outro assunto, e forma ausente num texto que passou não pede nada.
    const kind = st.evidenceOf(p)
    if ((kind === 'specific' && (missed || bypassed || last.assistanceAtSubmit !== 'H0') || kind === 'optional' && missed && p.slot !== 'message') && !p.guided && s.status !== 'COMPLETED' && !s.state.repairs.some(r => r.skillId === p.skillId && r.modality === p.modality)) {
      s.state.repairs.push({ skillId: p.skillId, modality: p.modality, familyId: p.familyId, seq: p.seq, activeMs: s.activeMs })
    }
    const f = s.state.fatigue
    if (f.stage === 'none' && missed) {
      const misses = st.get<{ n: number }>(
        `SELECT COUNT(*) n FROM evidence e JOIN presentations q ON q.id=e.presentationId WHERE q.sessionId=? AND q.usage='practice' AND q.guided=0 AND e.skillId=? AND e.current=1 AND e.firstTry=1 AND e.communicationPass=0`, s.id, p.skillId)!.n
      if (misses >= 2) s.state.fatigue = { ...f, stage: 'controls', skillId: p.skillId }
    } else if (f.stage === 'controls' && f.controls.length === 2 && f.controls.includes(p.id)) {
      const failed = f.controls.every(id => st.get("SELECT 1 FROM evidence WHERE presentationId=? AND current=1 AND firstTry=1 AND communicationPass=0", id))
      // Conhecidas passaram: a dificuldade é do conteúdo.
      if (!failed) s.state.easier = true
      f.stage = failed ? 'ask' : 'done'
    }
  }

  /** Sem correção agora: na pergunta aberta do texto corrido, a pessoa compara com uma resposta possível. */
  function showPending(s: Session, p: Presentation): void {
    s.state.screen = 'feedback'
    s.state.waitingAt = null
    if ((p.slot === 'long' || isLadder(p.slot)) && !itemOf(p).public.options.length) st.run("UPDATE presentations SET assistance='H4' WHERE id=?", p.id)
  }

  /** O conceito que apareceu nesta questão e o que a pessoa fez com a explicação. Não toca em evidência nem em revisão: ver não é acertar. */
  function record(s: Session, p: Presentation, seen: Seen[]): void {
    const { screen } = views.session(s)
    const shown = screen.type === 'feedback' ? [screen.feedback.explain] : screen.type === 'item' ? screen.item.model?.scenes ?? [] : []
    for (const e of shown) {
      if (!e?.concept) continue
      const x = seen.find(y => y.concept === e.concept) ?? { ms: 0, replays: 0, more: false, asked: false, cut: false }
      st.run('INSERT OR REPLACE INTO explanations VALUES(?,?,?,?,?,?,?,?,?,?,?)', p.id, e.concept, EXPLAIN_VERSION, e.frames.length > 1 ? 'transform' : e.lines.length ? 'compare' : 'static', e.level,
        Math.round(Math.min(x.ms, 600_000)), Math.min(x.replays, 99), Number(x.more), Number(x.asked), Number(x.cut), iso(st.now()))
    }
  }

  function markDone(p: Presentation): void {
    const cur = st.presentation(p.id)!
    if (cur.state === 'GRADED' || cur.state === 'OPEN') st.run("UPDATE presentations SET state='DONE' WHERE id=?", p.id)
  }

  /** Reflete um parecer que chegou depois: tela só muda se for a da própria tentativa. */
  function arrived(a: Attempt, p: Presentation): void {
    const s = load(p.sessionId)
    const showing = s.status !== 'COMPLETED' && s.state.pid === p.id && s.state.aid === a.id && (s.state.screen === 'waiting' || s.state.screen === 'feedback')
    if (showing) {
      timer.flush(s)
      reflect(s, st.presentation(p.id)!)
      s.state.screen = 'feedback'
      s.state.waitingAt = null
      commit(s)
      timer.touch(s, true)
      emitSession(s.id)
      return
    }
    if (st.grade(a.id)!.status !== 'pending') markDone(p)
    if (s.status === 'COMPLETED') { summaries.refresh(s); emitToday(); return }
    if (s.state.phase === 'exam' || p.usage === 'assessment') return
    // Só alimenta escolhas futuras: a questão aberta e a revisão da tela ficam como estão.
    reflect(s, st.presentation(p.id)!)
    st.save(s)
  }

  function target(attemptId: string): { a: Attempt; p: Presentation } {
    const a = st.get<Attempt>('SELECT * FROM attempts WHERE id=?', attemptId)
    if (!a) throw new Fail('NOT_FOUND', 'Resposta não encontrada.')
    return { a, p: st.presentation(a.presentationId)! }
  }

  const raise = (s: Session, p: Presentation, to: Presentation['assistance'], hintsShown = p.hintsShown) => {
    st.run('UPDATE presentations SET assistance=?, hintsShown=? WHERE id=?', to > p.assistance ? to : p.assistance, Math.max(hintsShown, p.hintsShown), p.id)
    const group = catalogOf(p).passageGroup
    if (group && !s.state.assistedGroups.includes(group)) s.state.assistedGroups.push(group)
  }

  /** Tempo da leitura extra; uma falha aqui não pode derrubar o relógio do treino. */
  function extraTime(what: 'tick' | 'show' | 'hide'): void {
    const rewind = reading.snapshot()
    try { reading[what]() } catch (e) {
      rewind()
      console.error('[leitura] tempo não gravado:', e instanceof Error ? e.name : 'erro')
    }
  }

  const openSession = (): Session | null => { const p = st.program(); return p ? st.openSession(p.id) : null }

  const engine: SessionEngine = {
    getToday: () => guard(() => {
      const open = openSession()
      if (open?.status === 'CLOSING') close(open.id)
      dropStaleVisit(st.program()!.id)
      return today.view()
    }),

    startOrResume: input => guard(() => {
      if (!input || !isId(input.programId) || !Number.isInteger(input.ordinal) || input.ordinal < 1 || input.ordinal > 90) throw invalid()
      if (![undefined, 'day', 'maintenance', 'followup'].includes(input.kind)) throw invalid()
      const p = st.program()
      if (!p || p.id !== input.programId) throw new Fail('NOT_FOUND', 'Jornada não encontrada.')
      const pending = st.openSession(p.id)
      if (pending?.status === 'CLOSING') close(pending.id)
      dropStaleVisit(p.id)
      const id = tx(ctx.db, () => {
        const open = st.openSession(p.id)
        // Sem tipo, retoma o que estiver aberto.
        const kind = input.kind ?? open?.kind ?? 'day'
        if (open) {
          if (open.kind !== kind) throw new Fail('NOT_ALLOWED', open.kind === 'maintenance' ? 'Conclua a revisão curta que está aberta.' : 'Há um treino em andamento. Retome-o antes.', false, views.session(open))
          if (kind === 'day' && open.ordinal !== input.ordinal) throw new Fail('CONFLICT', `O treino em andamento é o ${open.ordinal}.`, false, views.session(open))
          if (open.status === 'ACTIVE') return open.id
          resumeSession(open)
          if (input.short) {
            const { active, budget } = practiceTime(open)
            open.state.softStopMs = open.activeMs + Math.round(Math.max(0, budget - active) / 2)
          }
          commit(open)
          timer.touch(open)
          return open.id
        }
        const date = localDate(st.now(), st.profile()!.timezone)
        if (kind === 'followup') {
          if (st.get("SELECT 1 FROM sessions WHERE programId=? AND kind='followup'", p.id)) throw new Fail('NOT_ALLOWED', 'A verificação após o programa já foi feita.')
          if (!today.followup(p).open) throw new Fail('NOT_ALLOWED', 'A verificação abre 30 dias depois do último treino.')
          return start(create('followup', p.id, null, false))
        }
        if (p.status === 'FINISHED') throw new Fail('DAY_CLOSED', 'Os 90 treinos já foram concluídos.')
        if (today.closedOn(p, date).closed) throw new Fail('DAY_CLOSED', 'A data do Mac está antes do seu último treino. Confira o relógio ou o fuso em Preferências.')
        const next = st.completed(p.id) + 1
        if (kind === 'maintenance') {
          if (next === 1) throw new Fail('NOT_ALLOWED', 'A revisão curta abre depois do primeiro treino.')
          return start(create('maintenance', p.id, null, false))
        }
        if (input.ordinal !== next) throw new Fail('CONFLICT', `O próximo treino é o ${next}.`)
        return start(create('day', p.id, next, !!input.short))
      })
      return settle(id)
    }),

    getSession: input => guard(() => {
      if (!input || !isId(input.sessionId)) throw invalid()
      let s = load(input.sessionId)
      if (s.status === 'CLOSING') s = close(s.id)
      return views.session(s)
    }),

    saveDraft: input => guard(() => {
      if (!input || !isId(input.presentationId) || typeof input.text !== 'string' || input.text.length > MAX_DRAFT || !Number.isInteger(input.draftRevision)) throw invalid()
      return tx(ctx.db, () => {
        const p = st.presentation(input.presentationId)
        if (!p) throw new Fail('NOT_FOUND', 'Questão não encontrada.')
        const savedAt = iso(st.now())
        if (p.draft === input.text) return { draftRevision: p.draftRevision, savedAt }
        if (p.state !== 'OPEN') throw new Fail('NOT_ALLOWED', 'Esta questão já foi respondida.')
        if (input.draftRevision < p.draftRevision) throw new Fail('STALE_REVISION', 'Há um rascunho mais novo salvo.', true, { draft: p.draft, draftRevision: p.draftRevision })
        const draftRevision = input.draftRevision + 1
        st.run('UPDATE presentations SET draft=?, draftRevision=? WHERE id=?', input.text, draftRevision, p.id)
        return { draftRevision, savedAt }
      })
    }),

    requestHint: input => command('requestHint', input, (s, i) => {
      if (![1, 2, 3, 4].includes(i.grade)) throw invalid()
      const p = current(s, i.presentationId)
      if (sealed(p)) throw new Fail('NOT_ALLOWED', 'Na avaliação não há pistas.')
      const attempts = st.attempts(p.id)
      const g = attempts.length ? st.grade(attempts.at(-1)!.id) : undefined
      const available = s.state.screen === 'item' ? p.state === 'OPEN' && !s.state.exposing : s.state.screen === 'feedback' && !!g && nextStep(p, attempts, g, picker.againFits(s, p)) === 'retry'
      if (!available) throw new Fail('NOT_ALLOWED', 'Não há pista para esta etapa.')
      const hints = hintsOf(itemOf(p))
      if (i.grade <= p.hintsShown) return
      if (i.grade === 4 || i.grade > hints.length) {
        // Resposta completa só depois de tentativa ou desistência registrada.
        if (!attempts.length || !g || s.state.reconstructing) throw new Fail('NOT_ALLOWED', 'Escreva uma tentativa ou marque “Ainda não sei” para ver o exemplo.')
        raise(s, p, 'H4')
        st.run('UPDATE presentations SET state=? WHERE id=?', g.status === 'pending' ? 'PENDING' : 'GRADED', p.id)
        Object.assign(s.state, { screen: 'feedback', aid: attempts.at(-1)!.id })
        return
      }
      if (i.grade !== p.hintsShown + 1) throw new Fail('NOT_ALLOWED', 'As pistas seguem uma ordem.')
      raise(s, p, `H${i.grade}` as Presentation['assistance'], i.grade)
      if (s.state.screen === 'feedback') reopen(s, p, false)
    }),

    lookupWord: input => {
      let note = ''
      const r = command('lookupWord', input, (s, i) => {
        if (typeof i.word !== 'string' || !i.word.trim() || i.word.length > 100) throw invalid()
        const p = current(s, i.presentationId)
        if (sealed(p)) throw new Fail('NOT_ALLOWED', 'Na avaliação não há consulta de palavras.')
        note = ctx.content.gloss(i.word.trim(), itemOf(p)) ?? ''
        // Saber que Otto é uma pessoa não entrega o texto.
        if (!note && (note = named(i.word) ?? '')) return
        if (!note) throw new Fail('NOT_FOUND', 'Ainda não temos uma explicação para esta palavra.')
        raise(s, p, 'H1')
      })
      if (!r.ok) return r
      // Comando repetido: a ajuda já está registrada, só o texto é relido.
      if (!note) note = ctx.content.gloss(input.word.trim(), itemOf(st.presentation(input.presentationId)!)) ?? named(input.word) ?? ''
      return { ok: true, data: { word: input.word.trim(), notePt: note, view: r.data } }
    },

    finishReading: input => command('finishReading', input, (s, i) => {
      const p = openItem(s, i.presentationId)
      const cat = catalogOf(p)
      if (p.usage === 'assessment' || cat.role !== 'timed-read' || !cat.passageGroup) throw new Fail('NOT_ALLOWED', 'Esta leitura não é medida.')
      if (s.state.reading?.group === cat.passageGroup) return
      st.run('UPDATE presentations SET readingMs=activeMs WHERE id=?', p.id)
      s.state.reading = { group: cat.passageGroup }
    }),

    reopenPassage: input => command('reopenPassage', input, (s, i) => {
      const p = openItem(s, i.presentationId)
      if (p.usage === 'assessment' || s.state.reading?.group !== catalogOf(p).passageGroup || !s.state.reading) throw new Fail('NOT_ALLOWED', 'O texto já está visível.')
      st.run('UPDATE presentations SET reopened=1 WHERE id=?', p.id)
    }),

    submitAnswer: input => {
      const early = guard(() => {
        if (!input || !isId(input.submissionId) || !isId(input.presentationId) || typeof input.text !== 'string'
          || [input.unknown, input.pasted, input.hesitated].some(v => typeof v !== 'boolean')) throw invalid()
        if (input.text.length > MAX_ANSWER) throw invalid(`A resposta passa de ${MAX_ANSWER.toLocaleString('pt-BR')} caracteres. Encurte para enviar.`)
        const prior = st.get<{ payloadHash: string; sessionId: string }>('SELECT a.payloadHash, p.sessionId FROM attempts a JOIN presentations p ON p.id=a.presentationId WHERE a.submissionId=?', input.submissionId)
        if (!prior) {
          if (!input.unknown && !input.text.trim()) throw invalid('Escreva uma resposta ou marque “Ainda não sei”.')
          return null
        }
        if (prior.payloadHash !== answerHash(input)) throw new Fail('CONFLICT', 'Esta resposta já foi enviada com outro texto. A primeira foi mantida.')
        return views.session(load(prior.sessionId))
      })
      if (!early.ok) return early
      if (early.data) return { ok: true, data: early.data }
      return command('submitAnswer', input, (s, i) => {
        const p = openItem(s, i.presentationId)
        if (s.state.exposing) throw new Fail('NOT_ALLOWED', 'Leia o exemplo e continue para responder.')
        if (p.usage === 'practice' && catalogOf(p).role === 'timed-read' && s.state.reading?.group !== catalogOf(p).passageGroup) throw new Fail('NOT_ALLOWED', 'Leia o texto antes de responder.')
        const kind: Attempt['kind'] = i.unknown ? 'unknown' : s.state.reconstructing ? 'reconstruct' : 'answer'
        const a = addAttempt(p, { ...i, kind, payloadHash: answerHash(i) })
        st.run("UPDATE presentations SET state='SUBMITTED', draft=? WHERE id=?", a.text, p.id)
        const submitted = st.presentation(p.id)!
        if (p.usage === 'assessment') {
          s.state.did[p.modality] = true
          s.state.unknownRun = i.unknown ? s.state.unknownRun + 1 : 0
          gradeNow(a, submitted, 'pending')
          markDone(submitted)
          return advance(s)
        }
        // Participação: interpretação entregue e tentativa própria em inglês, mesmo imperfeita.
        if (kind === 'answer' && (p.modality === 'READ' || !inPortuguese(itemOf(p), i.text))) s.state.did[p.modality] = true
        const decided = gradeNow(a, submitted, p.slot === 'check' ? 'pending' : 'current')
        // Medição: segue sem mostrar a correção, que fica em Evolução.
        if (p.slot === 'check') { markDone(st.presentation(p.id)!); return advance(s) }
        if (p.slot === 'probe' && a.attemptNo === 1 && !partnerAnswered(p)) {
          s.state.held = { pid: p.id, aid: a.id, partner: null }
          markDone(st.presentation(p.id)!)
          return advance(s)
        }
        s.state.aid = a.id
        s.state.screen = decided || !ai.canGrade() ? 'feedback' : 'waiting'
        s.state.waitingAt = s.state.screen === 'waiting' ? iso(st.now()) : null
        if (decided) {
          reflect(s, st.presentation(p.id)!)
          // Na escada o conserto abre direto, com só a parte errada para reescrever.
          const now = st.presentation(p.id)!
          if (isLadder(p.slot) && kind === 'answer' && nextStep(now, st.attempts(p.id), st.grade(a.id)!, picker.againFits(s, now)) === 'retry') reopen(s, now, false)
        } else if (s.state.screen === 'feedback') showPending(s, p)
      })
    },

    answerWord: input => command('answerWord', input, (s, i) => {
      if (!isId(i.wordId) || typeof i.text !== 'string' || i.text.length > 200 || typeof i.unknown !== 'boolean') throw invalid()
      if (s.status !== 'ACTIVE') throw new Fail('NOT_ALLOWED', 'O treino está pausado. Retome para continuar.')
      if (s.state.screen !== 'words') throw new Fail('NOT_ALLOWED', 'Esta palavra já não está aberta.')
      if (words.answer(s, i)) advance(s, true)
    }),

    endGame: input => command('endGame', input, (s, i) => {
      if (s.status !== 'ACTIVE') throw new Fail('NOT_ALLOWED', 'O treino está pausado. Retome para continuar.')
      if (s.state.screen !== 'game' || s.state.games?.open?.id !== i.gameId) throw new Fail('NOT_ALLOWED', 'Este jogo já não está aberto.')
      games.end(s, { solved: i.solved, misses: i.misses, skipped: i.skipped })
      advance(s)
    }),

    readingChoices: () => guard(() => reading.choices()),
    startReading: input => guard(() => tx(ctx.db, () => reading.start(input?.choiceId))),
    addOwnText: input => guard(() => tx(ctx.db, () => reading.addOwn(input.title, input.text))),
    deleteOwnText: input => guard(() => tx(ctx.db, () => reading.deleteOwn(input.choiceId))),
    saveReadingWord: input => guard(() => tx(ctx.db, () => reading.saveWord(input.readingId, input.word))),
    rateReading: input => guard(() => tx(ctx.db, () => reading.rate(input.readingId, input.rating))),
    readingExcerpt: input => guard(() => tx(ctx.db, () => reading.excerpt(input.readingId, input.text))),
    // Lê a própria tela: nada que a pessoa não esteja vendo entra no pedido.
    doubt: input => guard(() => {
      const s = openSession(), screen = s && views.session(s).screen
      const asked = { history: input.history, question: input.question.trim() }
      if ('wordId' in input) {
        const w = screen?.type === 'words' ? screen.word : null
        // Com a palavra ainda sendo perguntada, a explicação entregaria a resposta.
        if (!w || w.wordId !== input.wordId || !(w.feedback || w.step === 'present')) throw new Fail('NOT_ALLOWED', 'A pergunta sobre a palavra abre quando a resposta está na tela.')
        const f = w.feedback
        const said = f ? st.get<{ answer: string }>('SELECT answer FROM vocab_events WHERE sessionId=? AND wordId=? ORDER BY rowid DESC LIMIT 1', s!.id, w.wordId)?.answer : null
        return {
          activity: f ? 'Palavra do vocabulário, já respondida' : 'Palavra nova do vocabulário', stimulus: `${w.lemma}: ${w.meaningPt}`,
          text: [w.sentenceEn.replace(/_{2,}/, f?.answer ?? '$&'), w.sentencePt].filter(Boolean).join('\n'), answer: said || null,
          correction: f ? [f.correct ? 'Certo' : 'A rever', ...(f.family ?? []).map(d => `Da mesma família: ${d.form}, ${d.meaningPt}`)] : [],
          example: null, past: [], canRetry: false, ...asked,
        }
      }
      const item = screen && (screen.type === 'feedback' || (screen.type === 'item' && screen.item.mode === 'exposure' && !screen.item.reread)) ? screen.item : null
      if (!item || item.presentationId !== input.presentationId || item.assessment) throw new Fail('NOT_ALLOWED', 'O chat só abre na correção e no exemplo.')
      const f = screen!.type === 'feedback' ? screen!.feedback : null
      return {
        activity: item.instructionPt, stimulus: item.stimulus, text: item.passageHidden ? null : item.passageEn?.slice(0, 3000) ?? null, answer: f?.answer ?? null,
        correction: f ? [f.title, ...f.points.map(p => (p.quote ? `${p.quote}: ${p.advicePt}` : p.advicePt)), f.explanationPt, f.suggestionEn, f.explain && [f.explain.after, ...said(f.explain)].join('\n')].filter(x => x !== null) : [],
        example: item.model ? [item.model.en, item.model.note.map(n => n.text).join(''), ...item.model.scenes.flatMap(said)].filter(Boolean).join('\n') : null,
        past: f?.explain?.concept ? views.mistakes(st.presentation(item.presentationId)!, f.explain.concept) : [],
        canRetry: !!f && f.next !== 'advance', ...asked,
      }
    }),
    readingHistory: () => reading.history(),
    readingBeat: input => guard(() => tx(ctx.db, () => reading.beat(input?.readingId))),
    readingLookup: input => guard(() => tx(ctx.db, () => reading.lookup(input?.readingId, input?.word))),
    endReading: input => guard(() => { const v = tx(ctx.db, () => reading.end(input?.readingId)); emitToday(); return v }),
    answerReading: input => guard(() => { const v = tx(ctx.db, () => reading.answer(input?.readingId, input?.answers)); emitToday(); return v }),

    deferGrade: input => command('deferGrade', input, (s, i) => {
      const p = current(s, i.presentationId)
      if (s.state.screen !== 'waiting') throw new Fail('NOT_ALLOWED', 'Não há correção em espera.')
      s.state.waitingAt = null
      markDone(p)
      proceed(s, p)
    }),

    answerGroupUnknown: input => command('answerGroupUnknown', input, (s, i) => {
      if (typeof i.accept !== 'boolean') throw invalid()
      if (s.status !== 'ACTIVE' || s.state.screen !== 'group') throw new Fail('NOT_ALLOWED', 'Não há perguntas para agrupar.')
      const { band, ids } = views.groupOffer(s)!
      if (i.accept) {
        for (const x of picker.examLeft(s).filter(q => ids.includes(q.item.id))) {
          const pid = picker.insertPresentation(s, x, { slot: x.part, origin: 'assessment', reason: 'resposta agrupada da faixa' })
          const a = addAttempt(st.presentation(pid)!, { submissionId: ctx.newId(), text: '', kind: 'group-unknown', payloadHash: sha([pid, 'group']) })
          gradeNow(a, st.presentation(pid)!, 'pending')
          markDone(st.presentation(pid)!)
          s.state.did[x.item.modality] = true
        }
        st.log(s.id, 'group-unknown', `Faixa ${band} marcada como desconhecida de uma vez.`, { count: ids.length })
      }
      // Aceitou: a próxima desistência já reabre a oferta. Recusou: conta de novo.
      s.state.unknownRun = i.accept ? 2 : 0
      advance(s)
    }),

    nextItem: input => command('nextItem', input, (s, i) => {
      if (s.status !== 'ACTIVE') throw new Fail('NOT_ALLOWED', 'O treino está pausado. Retome para continuar.')
      const x = s.state
      if (x.screen === 'next') return advance(s)
      if (x.screen === 'words') { words.pass(s); return advance(s, true) }
      const p = x.pid ? st.presentation(x.pid)! : null
      if (!p) throw new Fail('NOT_ALLOWED', 'Responda antes de continuar.')
      record(s, p, i.seen ?? [])
      if (x.screen === 'item' && x.exposing) {
        x.exposing = false
        if (!['demo', 'reread', 'long-again'].includes(p.slot)) return
        markDone(p)
        if (p.slot !== 'demo') return advance(s)
        s.state.cycle.READ = s.state.cycle.WRITE = 0
        return advance(s)
      }
      if (x.screen !== 'feedback') throw new Fail('NOT_ALLOWED', 'Responda ou marque “Ainda não sei” antes de continuar.')
      // Aprovada com ajuste: a pessoa pode reenviar. O texto já apareceu corrigido, então conta como ajuda.
      if (i.fix) {
        if (!views.canFix(s, p, x.aid!)) throw new Fail('NOT_ALLOWED', 'Não há o que corrigir nesta resposta.')
        raise(s, p, 'H4')
        return reopen(s, p, false)
      }
      const wanted = nextStep(p, st.attempts(p.id), st.grade(x.aid!)!, picker.againFits(s, p))
      const step = wanted === 'retry' && p.slot === 'message' && !rewriteFits(s, p) ? 'advance' : wanted
      // Reescrever vendo a correção é prática assistida.
      if (step === 'retry' && p.slot === 'message') raise(s, p, 'H1')
      if (step !== 'advance') return reopen(s, p, step === 'reconstruct')
      markDone(p)
      proceed(s, p)
    }),

    reportItem: input => command('reportItem', input, (s, i) => {
      const p = current(s, i.presentationId)
      if (typeof i.reason !== 'string' || i.reason.length > 2000) throw invalid()
      const a = st.attempts(p.id)
      for (const x of a) grades.record(x, p, { status: 'invalid', source: 'local', score: null, verdict: localVerdict(itemOf(p), x.id, null) })
      if (p.usage === 'assessment') picker.swapExam(s, p)
      st.run("UPDATE presentations SET state='INVALID', invalidReason=? WHERE id=?", i.reason.trim() || 'sem descrição', p.id)
      s.state.repairs = s.state.repairs.filter(r => r.seq !== p.seq)
      st.log(s.id, 'item-reported', i.reason.trim() || 'sem descrição', { presentationId: p.id, itemId: p.itemId })
      proceed(s, p, true)
    }),

    pause: input => command('pause', input, s => {
      if (s.status === 'COMPLETED' || s.status === 'CLOSING') throw new Fail('DAY_CLOSED', 'Este treino já foi encerrado.')
      if (s.status !== 'PAUSED') pause(s, 'Treino pausado. Sua resposta está salva.')
    }),

    resume: input => command('resume', input, s => {
      if (s.status === 'ACTIVE') { s.state.idle = false; return }
      if (s.status !== 'PAUSED' && s.status !== 'BREAK') throw new Fail('DAY_CLOSED', 'Este treino já foi encerrado.')
      resumeSession(s)
    }),

    confirmActivity: input => command('confirmActivity', input, s => {
      if (s.status !== 'ACTIVE') throw new Fail('NOT_ALLOWED', 'O treino está pausado. Retome para continuar.')
      s.state.idle = false
    }),

    answerFatigue: input => command('answerFatigue', input, (s, i) => {
      if (!['tired', 'hard', 'interrupted', 'skip'].includes(i.cause)) throw invalid()
      if (s.status !== 'ACTIVE' || s.state.screen !== 'fatigue') throw new Fail('NOT_ALLOWED', 'Esta pergunta já foi respondida.')
      s.state.fatigue.stage = 'done'
      st.log(s.id, 'fatigue', i.cause)
      if (i.cause === 'hard') s.state.easier = true
      if (i.cause === 'tired') {
        s.state.fatigue.confirmed = true
        s.state.screen = 'next'
        if (decide(s) !== 'reduced') return pause(s, 'Vale descansar um pouco. O treino continua de onde parou.')
      }
      advance(s)
    }),

    finish: input => command('finish', input, s => {
      if (s.status === 'COMPLETED' || s.status === 'CLOSING') return
      const answered = s.state.screen === 'next' || s.state.screen === 'feedback' || s.state.screen === 'fatigue'
      const d = answered ? decide(s, false, true) : 'continue'
      if (d === 'continue' || d === 'resume') throw new Fail('NOT_ALLOWED', 'Este treino ainda não pode ser concluído. Você pode salvar e sair; ele continua daqui.')
      if (s.state.pid) markDone(st.presentation(s.state.pid)!)
      ends(s, d)
    }),

    heartbeat: input => guard(() => {
      if (!input || !isId(input.sessionId)) throw invalid()
      return tx(ctx.db, () => {
        const s = load(input.sessionId)
        if (s.status === 'ACTIVE' && !s.state.idle && timer.flush(s)) { timer.touch(s); st.save(s) }
        return { activeMs: s.activeMs }
      })
    }),

    newProgram: input => guard(() => {
      if (input?.confirm !== 'NOVA JORNADA') throw invalid('Digite NOVA JORNADA para confirmar.')
      const old = st.program()!
      const open = st.openSession(old.id)
      tx(ctx.db, () => {
        if (open?.status === 'ACTIVE') { timer.flush(open); pause(open, 'Jornada anterior arquivada.'); commit(open) }
        st.run("UPDATE programs SET status='ARCHIVED' WHERE id=?", old.id)
        today.createProgram(old.profileId)
        st.log(null, 'new-program', 'Nova jornada confirmada; a anterior foi preservada.', { archived: old.id })
      })
      timer.stop()
      if (open) ai.sessionEnded(open.id)
      return today.view()
    }),

    reviewGrade: input => guard(() => {
      if (!input || !isId(input.attemptId)) throw invalid()
      const status = tx(ctx.db, () => {
        const { a, p } = target(input.attemptId)
        const g = st.grade(a.id)!
        if (p.usage === 'assessment' && st.get(OPEN_COLLECTION, p.sessionId)) throw new Fail('NOT_ALLOWED', 'A revisão abre depois que a avaliação terminar.')
        if (g.status !== 'disputed') {
          if (g.status !== 'judged' || a.kind === 'unknown' || a.kind === 'group-unknown') throw new Fail('NOT_ALLOWED', g.status === 'pending' ? 'Esta resposta ainda aguarda a primeira correção.' : 'Esta correção não pode ser revista.')
          st.run("UPDATE grades SET status='disputed' WHERE id=?", g.id)
          adaptive.onDispute(a.id)
          ai.enqueueDispute(a.id)
          const s = load(p.sessionId)
          if (s.status === 'COMPLETED') summaries.refresh(s)
          else if (s.state.aid === a.id) { commit(s); emitSession(s.id) }
        }
        return ai.canGrade() ? 'queued' as const : 'disputed' as const
      })
      ai.kick()
      return { status, message: status === 'queued' ? 'Vamos rever esta correção.' : 'Correção contestada. A revisão acontece quando o Claude estiver disponível.' }
    }),

    // ---------- Tempo e ciclo de vida ----------
    tick() {
      extraTime('tick')
      const s = openSession()
      if (s?.status !== 'ACTIVE') return
      const restore = timer.snapshot()
      let changed = false
      try {
        tx(ctx.db, () => {
          const steady = timer.flush(s)
          const idle = timer.idle(s)
          if (!steady || timer.awayMs() >= 3 * MIN) pause(s, 'Pausamos enquanto você estava fora. Esse tempo não conta como treino.')
          else if (idle === 'ask') s.state.idle = true
          else if (idle === 'pause') pause(s, 'Pausamos porque não houve atividade. Esse tempo não conta como treino.')
          else if (s.activeMs >= SESSION_CAP * MIN && s.state.screen === 'words') { words.close(s); advance(s, true) }
          // No teto, a questão aberta termina e encerra o treino. Se falta algo obrigatório, avisa uma vez; retomado, segue até concluir.
          else if (s.activeMs >= SESSION_CAP * MIN && s.state.screen === 'item' && !s.state.overtime && decide(s) === 'resume') ends(s, 'resume')
          else return st.save(s)
          changed = true
          commit(s)
        })
      } catch (e) {
        // Sem confirmação falsa: o tempo volta à memória e o próximo comando relata a falha.
        restore()
        console.error('[sessão] checkpoint não gravado:', e instanceof Error ? e.message : 'erro')
        return
      }
      if (load(s.id).status === 'CLOSING') settle(s.id)
      if (changed) emitSession(s.id)
    },

    lifecycle(event) {
      // Suspensão não esconde a janela: o buraco no relógio já descarta o tempo dormido.
      extraTime(event === 'focus' || event === 'restore' ? 'show' : event === 'suspend' || event === 'resume' ? 'tick' : 'hide')
      const s = openSession()
      if (s?.status !== 'ACTIVE') return
      const restore = timer.snapshot()
      try {
        tx(ctx.db, () => {
          timer.flush(s)
          if (event === 'blur' || event === 'minimize') timer.hide()
          if (event === 'focus' || event === 'restore') {
            if (timer.awayMs() >= 3 * MIN) pause(s, 'Pausamos enquanto você estava fora. Esse tempo não conta como treino.')
            else timer.touch(s)
          }
          if (event === 'suspend' || event === 'resume') pause(s, 'O Mac entrou em repouso. Esse tempo não conta como treino.')
          if (event === 'quit') pause(s, 'Treino salvo ao fechar o Read90.')
          if (s.status === 'PAUSED') commit(s)
          else st.save(s)
        })
      } catch (e) {
        restore()
        console.error('[sessão] evento não gravado:', e instanceof Error ? e.message : 'erro')
        return
      }
      if ((s.status as Session['status']) === 'PAUSED') emitSession(s.id)
    },

    // ---------- Pareceres ----------
    applyVerdict(attemptId, verdict, source, meta) {
      tx(ctx.db, () => {
        const { a, p } = target(attemptId)
        if (grades.apply(a, p, verdict, source, meta)) arrived(a, p)
      })
    },
    markPending(attemptId) {
      tx(ctx.db, () => {
        const { a, p } = target(attemptId)
        const s = load(p.sessionId)
        if (st.grade(a.id)?.status !== 'pending' || s.state.aid !== a.id || s.state.screen !== 'waiting') return
        timer.flush(s)
        showPending(s, p)
        commit(s)
        timer.touch(s, true)
        emitSession(s.id)
      })
    },
    markInconclusive(attemptId) {
      tx(ctx.db, () => {
        const { a, p } = target(attemptId)
        if (grades.inconclusive(a, p)) arrived(a, p)
      })
    },
  }

  /** Mesma questão, nova tentativa: o exemplo e a resposta sugerida somem da tela. */
  function reopen(s: Session, p: Presentation, reconstruct: boolean): void {
    // Errou refazendo: o texto fica, e só o pedaço errado abre.
    st.run("UPDATE presentations SET state='OPEN', draft=CASE WHEN ? THEN '' ELSE draft END, draftRevision=draftRevision+1 WHERE id=?", Number(reconstruct && st.attempts(p.id).at(-1)?.kind !== 'reconstruct'), p.id)
    Object.assign(s.state, { screen: 'item', aid: null, reconstructing: reconstruct, exposing: false })
  }
  function start(s: Session): string {
    commit(s)
    timer.touch(s)
    return s.id
  }

  // ---------- Abertura ----------
  tx(ctx.db, () => {
    today.ensureProgram()
    grades.reclassify()
    grades.reschedule()
    const s = openSession()
    if (s?.status === 'ACTIVE') {
      pause(s, 'O Read90 foi fechado durante o treino. Continue de onde parou.')
      commit(s)
    }
  })
  return engine
}
