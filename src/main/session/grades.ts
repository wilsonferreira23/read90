// Nota, evidência, evento FSRS, investigação de erros e observação adaptativa, sempre na mesma transação.
import { localDate } from '../../domain/calendar.ts'
import { gradeVerdict } from '../../domain/grading.ts'
import { aboutSkill, EVIDENCE_RULE } from '../../domain/evidence.ts'
import { ratingFor, recall, replay, SCHEDULER_VERSION, type RatingName } from '../../domain/scheduler.ts'
import { diagnose, type Probe } from '../../domain/select.ts'
import type { Item, Modality, Outcome, PracticeRequest, Score, Verdict } from '../../domain/types.ts'
import type { Adaptive } from '../ports.ts'
import { type Attempt, type Grade, iso, isTransfer, itemOf, rubricOf, type Presentation, type Store, verdictOf } from './store.ts'

type Entry = { status: Grade['status']; source: 'local' | 'ai' | 'dispute'; score: Score | null; verdict: Verdict; model?: string | null; promptVersion?: string | null }

/** Parecer no mesmo formato do remoto, para toda leitura do histórico ter uma forma só. */
export function localVerdict(item: Item, attemptId: string, score: Score | null, feedbackPt = ''): Verdict {
  return {
    version: '1', itemId: item.id, attemptId, status: score ? 'judged' : 'inconclusive', targetObserved: score?.targetObserved ?? null, meaningPreserved: score ? score.pass : null,
    factResults: [], criticalError: score?.critical ? item.private.facts.find(f => f.critical)?.meaningPt ?? null : null, levels: null, issues: [], feedbackPt, suggestionEn: null,
  }
}

const errorKind = (code: string): Probe['error'] =>
  /AUX|DID|DOES|DO_/i.test(code) ? 'auxiliary' : /MEAN|SENSE|NEGAT|FACT|CONTRAD/i.test(code) ? 'meaning' : /TENSE|TIME|PAST|DATE|HOUR/i.test(code) ? 'time' : 'other'

export function createGrades(st: Store, adaptive: Adaptive) {
  const { ctx } = st

  function programOf(p: Presentation): string { return st.session(p.sessionId)!.programId }

  /** Cartão refeito a partir dos eventos vigentes: a ordem de chegada dos pareceres não importa. */
  function rebuildCard(programId: string, skillId: string, modality: Modality): void {
    const events = st.all<{ presentationId: string; rating: RatingName; originalAt: string; timezone: string }>(
      `SELECT r.presentationId, r.rating, r.originalAt, s.timezone FROM review_events r JOIN presentations p ON p.id=r.presentationId JOIN sessions s ON s.id=p.sessionId
       WHERE r.programId=? AND r.skillId=? AND r.modality=? AND r.current=1`, programId, skillId, modality)
    const card = replay(events.map(e => ({ id: e.presentationId, rating: e.rating, at: Date.parse(e.originalAt), day: localDate(Date.parse(e.originalAt), e.timezone) })))
    if (!card) return st.run('DELETE FROM cards WHERE programId=? AND skillId=? AND modality=?', programId, skillId, modality)
    st.run(`INSERT INTO cards(programId,skillId,modality,state,dueAt,schedulerVersion) VALUES(?,?,?,?,?,?)
      ON CONFLICT(programId,skillId,modality) DO UPDATE SET state=excluded.state, dueAt=excluded.dueAt, schedulerVersion=excluded.schedulerVersion`,
      programId, skillId, modality, card.state, iso(card.dueAt), SCHEDULER_VERSION)
  }

  function schedule(programId: string, p: Presentation, a: Attempt, outcome: Outcome, targetObserved: boolean | null, about: boolean): void {
    const copied = !!a.pasted || !!p.guided || a.kind === 'reconstruct'
    const prior = st.get<{ n: number }>(
      `SELECT COUNT(*) n FROM evidence WHERE programId=? AND skillId=? AND modality=? AND current=1 AND firstTry=1 AND aboutSkill=1 AND outcome='pass' AND occurredAt<?`,
      programId, p.skillId, p.modality, a.submittedAt)!.n
    const rating = p.usage === 'assessment' || copied ? null : ratingFor({
      outcome, assisted: a.assistanceAtSubmit !== 'H0', hesitated: !!a.hesitated, easy: false, transfer: isTransfer(p.slot), priorIndependent: prior, targetObserved, aboutSkill: about,
    })
    const old = st.get<{ id: string; rating: RatingName }>('SELECT id, rating FROM review_events WHERE presentationId=? AND skillId=? AND current=1', p.id, p.skillId)
    if ((old?.rating ?? null) === rating) return
    if (old) st.run('UPDATE review_events SET current=0 WHERE id=?', old.id)
    if (rating) {
      const last = old ?? st.get<{ id: string }>('SELECT id FROM review_events WHERE presentationId=? ORDER BY createdAt DESC LIMIT 1', p.id)
      st.insert('review_events', {
        id: ctx.newId(), programId, presentationId: p.id, skillId: p.skillId, modality: p.modality, rating, originalAt: a.submittedAt, supersedes: last?.id ?? null, createdAt: iso(st.now()),
      })
    }
    rebuildCard(programId, p.skillId, p.modality)
  }

  /** Refaz uma vez os cartões gravados com outra versão do agendador, reavaliando as notas pela regra atual. */
  function reschedule(): void {
    for (const c of st.all<{ programId: string; skillId: string; modality: Modality }>('SELECT programId, skillId, modality FROM cards WHERE schedulerVersion<>?', SCHEDULER_VERSION)) {
      const events = st.all<{ presentationId: string }>('SELECT presentationId FROM review_events WHERE programId=? AND skillId=? AND modality=? AND current=1', c.programId, c.skillId, c.modality)
      for (const { presentationId } of events) {
        const a = st.attempts(presentationId)[0]!
        const e = st.get<{ outcome: Outcome; targetObserved: number | null; pass: number | null }>(
          'SELECT e.outcome, e.targetObserved, g.pass FROM grades g JOIN evidence e ON e.gradeId=g.id AND e.current=1 WHERE g.attemptId=? AND g.current=1', a.id)!
        schedule(c.programId, st.presentation(presentationId)!, a, e.pass ? 'pass' : e.outcome === 'assisted' ? 'miss' : e.outcome, e.targetObserved === null ? null : !!e.targetObserved, true)
      }
      // `schedule` sai cedo quando a avaliação não muda.
      rebuildCard(c.programId, c.skillId, c.modality)
    }
  }

  /** Uma vez por regra: o que uma versão anterior contou para a habilidade sem prova sai do cartão, do domínio e da estimativa. A nota fica. */
  function reclassify(): void {
    if (st.get("SELECT 1 FROM meta WHERE key='evidence-rule' AND value=?", EVIDENCE_RULE)) return
    const touched = new Map<string, { programId: string; skillId: string; modality: Modality }>()
    for (const e of st.all<{ id: string; programId: string; presentationId: string; skillId: string; modality: Modality; outcome: Outcome; targetObserved: number | null }>(
      'SELECT id, programId, presentationId, skillId, modality, outcome, targetObserved FROM evidence WHERE current=1 AND aboutSkill=1')) {
      if (aboutSkill(st.evidenceOf(st.presentation(e.presentationId)!), e.outcome, e.targetObserved === null ? null : !!e.targetObserved)) continue
      st.run('UPDATE evidence SET aboutSkill=0 WHERE id=?', e.id)
      st.run('UPDATE review_events SET current=0 WHERE presentationId=? AND skillId=?', e.presentationId, e.skillId)
      adaptive.onUnrelated(e.presentationId)
      touched.set(`${e.programId}|${e.skillId}|${e.modality}`, e)
    }
    for (const { programId, skillId, modality } of touched.values()) { rebuildCard(programId, skillId, modality); refreshProbes(programId, skillId) }
    st.run("INSERT INTO meta(key,value) VALUES('evidence-rule',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", EVIDENCE_RULE)
  }

  /** Recalcula as hipóteses de erro do alvo (§8.3) a partir das evidências vigentes. */
  function refreshProbes(programId: string, skillId: string): void {
    type Row = { modality: Modality; outcome: Outcome; result: string; content: string; slot: string; at: string }
    const rows = st.all<Row>(
      `SELECT e.modality, e.outcome, g.result, p.content, p.slot, e.occurredAt at FROM evidence e JOIN grades g ON g.id=e.gradeId JOIN presentations p ON p.id=e.presentationId
       WHERE e.programId=? AND e.skillId=? AND e.current=1 AND e.firstTry=1 AND e.aboutSkill=1 AND e.guided=0 AND p.usage='practice' AND e.outcome IN ('pass','miss') ORDER BY e.occurredAt, e.presentationId`, programId, skillId)
      .map(r => ({ ...r, item: (JSON.parse(r.content) as { item: Item }).item, code: (JSON.parse(r.result) as Verdict).issues[0]?.code ?? (r.modality === 'READ' ? 'MEANING' : 'FORM') }))
    const found = new Map<string, { modality: Modality; code: string; count: number; since: string }>()
    for (const r of rows) {
      if (r.outcome !== 'miss') continue
      const key = `${r.modality}|${r.code}`
      const f = found.get(key)
      if (f) f.count++
      else found.set(key, { modality: r.modality, code: r.code, count: 1, since: r.at })
    }
    st.run('DELETE FROM diagnostic_probes WHERE programId=? AND skillId=?', programId, skillId)
    for (const f of found.values()) {
      const later = rows.filter(r => r.at > f.since)
      const last = (test: (r: typeof rows[number]) => boolean) => { const r = later.findLast(test); return r ? r.outcome === 'pass' : null }
      const probe: Probe = {
        error: errorKind(f.code), count: f.count,
        recognized: last(r => r.item.public.options.length > 0 || (r.modality === 'READ' && f.modality === 'WRITE')),
        controlled: last(r => r.modality === f.modality && !isTransfer(r.slot) && !r.item.public.options.length),
        newContext: last(r => r.modality === f.modality && isTransfer(r.slot)),
      }
      const bit = (v: boolean | null) => v === null ? null : Number(v)
      st.insert('diagnostic_probes', {
        id: ctx.newId(), programId, skillId, modality: f.modality, errorClass: f.code, count: f.count, recognized: bit(probe.recognized), controlled: bit(probe.controlled),
        newContext: bit(probe.newContext), decision: diagnose(probe), updatedAt: iso(st.now()),
      })
    }
  }

  /** Nova revisão da nota de uma tentativa, com todos os efeitos. Chamar dentro de transação. */
  function record(a: Attempt, p: Presentation, e: Entry): void {
    const programId = programOf(p)
    const old = st.grade(a.id)
    const revision = (old?.revision ?? 0) + 1
    if (old) st.run('UPDATE grades SET current=0 WHERE id=?', old.id)
    const gradeId = ctx.newId()
    const judged = e.status === 'judged'
    st.insert('grades', {
      id: gradeId, attemptId: a.id, revision, status: e.status, source: e.source, score: judged ? e.score!.score : null, pass: judged ? Number(e.score!.pass) : null,
      rubricVersion: rubricOf(p), model: e.model ?? null, promptVersion: e.promptVersion ?? null, result: JSON.stringify(e.verdict), replacesId: old?.id ?? null, createdAt: iso(st.now()),
    })
    const firstTry = a.attemptNo === 1 && a.kind !== 'reconstruct' && p.slot !== 'rewrite'
    const independent = firstTry && a.assistanceAtSubmit === 'H0' && !a.pasted && !p.guided
    const outcome: Outcome = e.status === 'pending' ? 'pending' : !judged ? 'invalid' : !independent ? 'assisted' : e.score!.pass ? 'pass' : 'miss'
    const target = judged ? e.score!.targetObserved : null
    const about = aboutSkill(st.evidenceOf(p), outcome, target)
    st.run('UPDATE evidence SET current=0 WHERE presentationId=? AND current=1 AND gradeId IN (SELECT id FROM grades WHERE attemptId=?)', p.id, a.id)
    st.insert('evidence', {
      id: ctx.newId(), gradeId, programId, presentationId: p.id, skillId: p.skillId, modality: p.modality, familyId: p.familyId, outcome, firstTry: Number(firstTry), independent: Number(independent),
      guided: p.guided, targetObserved: target === null ? null : Number(target), communicationPass: judged ? Number(e.score!.pass) : null, selectionOnly: Number(itemOf(p).public.options.length > 0),
      valid: Number(judged), revision, occurredAt: a.submittedAt, aboutSkill: Number(about),
    })
    if (firstTry) {
      // Um erro real continua erro; a pista anterior só impede o crédito.
      schedule(programId, p, a, judged && e.score!.pass ? 'pass' : outcome === 'assisted' ? 'miss' : outcome, target, about)
      if (p.usage === 'practice') {
        refreshProbes(programId, p.skillId)
        adaptive.onOutcome({ presentationId: p.id, gradeRevision: revision, outcome: a.pasted ? 'invalid' : outcome, targetObserved: target, respondedAt: Date.parse(a.submittedAt), aboutSkill: about })
      }
    }
    if (p.usage === 'assessment') {
      st.run(`UPDATE assessments SET status='graded' WHERE sessionId=? AND status='collected' AND NOT EXISTS (
        SELECT 1 FROM grades g JOIN attempts t ON t.id=g.attemptId JOIN presentations q ON q.id=t.presentationId
        WHERE q.sessionId=assessments.sessionId AND q.usage='assessment' AND g.current=1 AND g.status IN ('pending','disputed'))`, p.sessionId)
    }
    if (p.state !== 'DONE' && p.state !== 'INVALID') {
      const state = e.status === 'pending' ? 'PENDING' : e.status === 'invalid' ? 'INVALID' : 'GRADED'
      st.run('UPDATE presentations SET state=? WHERE id=?', state, p.id)
    }
  }

  return {
    record, refreshProbes, reclassify, reschedule,
    preRecall(programId: string, skillId: string, modality: Modality): number | null {
      const card = st.get<{ state: string }>('SELECT state FROM cards WHERE programId=? AND skillId=? AND modality=?', programId, skillId, modality)
      return card ? recall(card.state, st.now()) : null
    },
    /** false = nada a fazer (repetição, ou parecer automático para tentativa já decidida). */
    apply(a: Attempt, p: Presentation, verdict: Verdict, source: 'local' | 'ai' | 'dispute', meta: { model: string | null; promptVersion: string | null }): boolean {
      const cur = st.grade(a.id)
      if (cur && source !== 'dispute' && cur.status !== 'pending') return false
      if (cur && source === 'dispute' && cur.status !== 'disputed') return false
      if (p.state === 'INVALID') return false
      const score = gradeVerdict(itemOf(p), verdict, { attemptId: a.id, text: a.text, rubricVersion: rubricOf(p) })
      record(a, p, { status: score.score === null ? 'inconclusive' : 'judged', source, score: score.score === null ? null : score, verdict, ...meta })
      return true
    },
    inconclusive(a: Attempt, p: Presentation): boolean {
      const cur = st.grade(a.id)
      if (!cur || cur.status === 'inconclusive' || cur.status === 'invalid') return false
      record(a, p, { status: 'inconclusive', source: cur.status === 'disputed' ? 'dispute' : 'ai', score: null, verdict: { ...verdictOf(cur), status: 'inconclusive' } })
      return true
    },
    /** Sinal de erro para a geração: só com duas ocorrências da mesma classe. */
    priorSignal(programId: string, skillId: string, modality: Modality): PracticeRequest['priorSignal'] {
      const r = st.get<{ errorClass: string; count: number; decision: string }>(
        'SELECT errorClass, count, decision FROM diagnostic_probes WHERE programId=? AND skillId=? AND modality=? AND count>=2 ORDER BY count DESC, errorClass LIMIT 1', programId, skillId, modality)
      return r ? { code: r.errorClass, occurrences: r.count, status: r.decision === 'probe' ? 'hypothesis' : 'confirmed' } : null
    },
    pendingIn: (sessionId: string) => st.get<{ n: number }>(
      `SELECT COUNT(*) n FROM grades g JOIN attempts a ON a.id=g.attemptId JOIN presentations p ON p.id=a.presentationId
       WHERE p.sessionId=? AND g.current=1 AND g.status IN ('pending','disputed') AND p.state<>'INVALID'`, sessionId)!.n,
    pendingAll: (programId: string) => st.get<{ n: number }>(
      `SELECT COUNT(*) n FROM grades g JOIN attempts a ON a.id=g.attemptId JOIN presentations p ON p.id=a.presentationId JOIN sessions s ON s.id=p.sessionId
       WHERE s.programId=? AND g.current=1 AND g.status IN ('pending','disputed') AND p.state<>'INVALID'`, programId)!.n,
  }
}
export type Grades = ReturnType<typeof createGrades>
