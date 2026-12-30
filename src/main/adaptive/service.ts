// Camada adaptativa (§§8.4–8.7, 13.5). As decisões saem de domain/adaptive.ts; aqui só há seleção de registros e gravação.
import { createHash } from 'node:crypto'
import type { SQLInputValue, StatementSync } from 'node:sqlite'
import type { AdaptiveSummary, DecisionEvidence, Fraction } from '../../shared/api.ts'
import { allocate, budget, compare, DAY, decide, knowledge, memory, selectFormat, VERSION } from '../../domain/adaptive.ts'
import type { ArmTrial, Observation, Pair, Policy, Summary } from '../../domain/adaptive.ts'
import { isExam } from '../../domain/budget.ts'
import { SCHEDULER_VERSION } from '../../domain/scheduler.ts'
import type { CatalogItem, MethodPairTemplate, MethodTarget, Modality, Outcome, Track } from '../../domain/types.ts'
import { tx } from '../db/open.ts'
import type { Adaptive, Ctx, ExperimentSlot } from '../ports.ts'

const BASE_POLICY = 'plan-2.1'
const UNRELATED = 'pergunta que não mede a habilidade'
const METHODS: Record<Modality, string> = { WRITE: 'intencao-x-reconstrucao', READ: 'fato-x-relacao' }
const MODALITIES: Modality[] = ['READ', 'WRITE']
const METHOD_LABEL: Record<Modality, { A: string; B: string }> = {
  WRITE: { A: 'escrever direto da ideia em português', B: 'reconstruir frases' },
  READ: { A: 'responder a perguntas diretas', B: 'explicar a relação entre dois fatos' },
}

type AssignmentRow = {
  id: string; pairId: string | null; programId: string; sessionId: string; origin: 'pair' | 'favored'; modality: Modality; arm: 'A' | 'B'; shownOrder: number
  microTargetId: string; skillId: string; familyId: string; estimatedSeconds: number; exposureAt: string | null; presentationId: string | null
  content: string; probeContent: string | null; probe30Content: string | null; contamination: string | null
}
type PairRow = { id: string; protocolId: string; ordinal: number; createdAt: string; endedAt: string | null; validMatch: number; revision: number }
type OutcomeRow = { id: string; assignmentId: string; horizon: 'main' | 'day30'; presentationId: string | null; responseAt: string | null; gradeRevision: number | null; result: string }
type DecisionRow = {
  id: string; programId: string; modality: Modality; protocolId: string; ordinal: number; toState: Policy; reasons: string; summary: string
  untilOrdinal: number; incidentId: string | null; createdAt: string
}
type PresentationRow = {
  id: string; sessionId: string; programId: string; itemId: string; content: string; slot: string; skillId: string; modality: Modality; familyId: string
  usage: string; guided: number; preRecall: number | null; presentedAt: string; assignmentId: string | null; seq: number
}
type DecisionSummary = Summary & { weeks: number; capSeconds: number; policy: boolean }

const iso = (ms: number) => new Date(ms).toISOString()
const catalog = (json: string) => JSON.parse(json) as CatalogItem

export function createAdaptive(ctx: Ctx): Adaptive {
  const { db } = ctx
  const cache = new Map<string, StatementSync>()
  const stmt = (sql: string) => cache.get(sql) ?? cache.set(sql, db.prepare(sql)).get(sql)!
  const get = <T>(sql: string, ...p: SQLInputValue[]) => stmt(sql).get(...p) as T | undefined
  const all = <T>(sql: string, ...p: SQLInputValue[]) => stmt(sql).all(...p) as T[]
  const run = (sql: string, ...p: SQLInputValue[]) => stmt(sql).run(...p)
  const insert = (table: string, row: Record<string, SQLInputValue>) =>
    run(`INSERT INTO ${table}(${Object.keys(row).join(',')}) VALUES (${Object.keys(row).map(() => '?').join(',')})`, ...Object.values(row))
  const log = (sessionId: string | null, type: string, reason: string, detail: unknown = {}) =>
    insert('change_log', { id: ctx.newId(), sessionId, type, reason, detail: JSON.stringify(detail), createdAt: iso(ctx.clock.now()) })

  /** A camada é opcional: uma falha aqui desfaz só o que ela gravou e o treino padrão continua. */
  function guarded<T>(name: string, fallback: T, fn: () => T): T {
    return tx(db, () => {
      db.exec('SAVEPOINT adaptive')
      try {
        const out = fn()
        db.exec('RELEASE adaptive')
        return out
      } catch (e) {
        db.exec('ROLLBACK TO adaptive; RELEASE adaptive')
        log(null, 'adaptive-error', name, { message: e instanceof Error ? e.message : String(e) })
        return fallback
      }
    })
  }

  // ---------- Preferência ----------
  type Settings = { programId: string; enabled: number; asked: number; revision: number }
  const settings = (programId: string) => get<Settings>('SELECT * FROM adaptive_settings WHERE programId=?', programId)
  function ensureSettings(programId: string): Settings {
    const row = settings(programId)
    if (row) return row
    // Jornada que já tinha histórico (2.1 ou backup antigo) espera a escolha do aluno.
    const old = get("SELECT 1 FROM sessions WHERE programId=? AND kind='day' AND status='COMPLETED' LIMIT 1", programId)
    insert('adaptive_settings', {
      programId, enabled: old ? 0 : 1, asked: 0, protocolVersion: VERSION, basePolicyVersion: BASE_POLICY, startedAt: iso(ctx.clock.now()),
      consentVersion: null, pausedAt: null, pauseReason: null, revision: 1,
    })
    return settings(programId)!
  }

  // ---------- Leitura dos registros do domínio ----------
  function observations(programId: string, modality: Modality, flag: 'bktEligible' | 'memoryEligible', skillId?: string): Observation[] {
    return all<{ presentationId: string; gradeRevision: number; skillId: string; outcome: Outcome; preRecall: number | null; eventAt: string }>(
      `SELECT * FROM diagnostic_observations WHERE programId=? AND modality=? AND current=1 AND ${flag}=1 AND (? IS NULL OR skillId=?)`,
      programId, modality, skillId ?? null, skillId ?? null).map(r => ({
      id: r.presentationId, revision: r.gradeRevision, mode: modality, skill: r.skillId, at: Date.parse(r.eventAt), outcome: r.outcome, eligible: true,
      ...(r.preRecall === null ? {} : { predictedRecall: r.preRecall }),
    }))
  }

  const pairRows = (programId: string, protocolId: string) => all<PairRow>('SELECT * FROM method_pairs WHERE programId=? AND protocolId=?', programId, protocolId)
  const arms = (pairId: string) => all<AssignmentRow>('SELECT * FROM method_assignments WHERE pairId=? ORDER BY arm', pairId)
  const outcomeOf = (assignmentId: string, horizon: 'main' | 'day30') => get<OutcomeRow>('SELECT * FROM method_outcomes WHERE assignmentId=? AND horizon=?', assignmentId, horizon)
  /** Segundos ativos do braço. O teste de 30 dias fica fora (§11.3). */
  const seconds = (assignmentId: string) => get<{ ms: number }>(
    `SELECT COALESCE(SUM(c.activeMs),0) ms FROM method_costs c LEFT JOIN activity_segments g ON g.id=c.segmentId
     WHERE c.assignmentId=? AND NOT EXISTS (SELECT 1 FROM method_outcomes o WHERE o.horizon='day30' AND o.presentationId=g.presentationId)`, assignmentId)!.ms / 1000

  function trial(a: AssignmentRow, pair: PairRow): ArmTrial {
    const o = outcomeOf(a.id, 'main')
    const measured = o && ['pass', 'miss', 'assisted', 'skip', 'pending', 'invalid'].includes(o.result) ? o.result as ArmTrial['outcome'] : null
    return {
      skill: a.microTargetId, family: a.familyId, afterFamily: a.probeContent ? catalog(a.probeContent).item.familyId : null, seconds: seconds(a.id),
      at: Date.parse(a.exposureAt ?? pair.createdAt), afterAt: o?.responseAt ? Date.parse(o.responseAt) : null, outcome: measured,
      clean: a.contamination === null && a.exposureAt !== null,
    }
  }
  function pairs(programId: string, modality: Modality, protocolId: string): Pair[] {
    return pairRows(programId, protocolId).flatMap(p => {
      const [a, b] = arms(p.id)
      if (!a || !b) return []
      return [{ id: p.id, revision: p.revision, mode: modality, protocol: protocolId, ordinal: p.ordinal, endedAt: Date.parse(p.endedAt ?? p.createdAt), validMatch: !!p.validMatch, a: trial(a, p), b: trial(b, p) }]
    })
  }

  const lastDecision = (programId: string, modality: Modality, protocolId?: string) => get<DecisionRow>(
    'SELECT * FROM method_decisions WHERE programId=? AND modality=? AND (? IS NULL OR protocolId=?) ORDER BY createdAt DESC, rowid DESC LIMIT 1', programId, modality, protocolId ?? null, protocolId ?? null)

  /** Verificações contestadas e ainda sem solução. A revisão entra no ID: contestar de novo é outro episódio. */
  const incidents = (programId: string, protocolId: string) => all<{ id: string }>(
    `SELECT o.id || '@' || COALESCE(o.gradeRevision,0) id FROM method_outcomes o JOIN method_assignments a ON a.id=o.assignmentId JOIN method_pairs p ON p.id=a.pairId
     WHERE p.programId=? AND p.protocolId=? AND o.result='disputed' AND o.horizon='main' ORDER BY 1`, programId, protocolId).map(x => x.id)

  const ordinalNow = (programId: string) => get<{ n: number }>("SELECT COALESCE(MAX(ordinal),1) n FROM sessions WHERE programId=? AND kind='day'", programId)!.n

  // ---------- Decisão ----------
  function evaluate(programId: string, modality: Modality, protocolId: string, ordinal: number) {
    const now = ctx.clock.now()
    const rows = pairs(programId, modality, protocolId)
    const summary = compare(rows, modality, protocolId, now)
    const prior = lastDecision(programId, modality, protocolId)
    const open = incidents(programId, protocolId)
    const known = new Set(prior?.incidentId?.split(' '))
    const until = open.some(id => !known.has(id)) ? ordinal + 7 : prior?.untilOrdinal ?? 0
    const enabled = !!settings(programId)?.enabled
    const decision = decide(summary, prior?.toState ?? 'baseline', ordinal, enabled, open.length > 0, until)
    const matured = rows.filter(p => p.endedAt + 14 * DAY <= now)
    const complete = matured.filter(p => compare([p], modality, protocolId, now).observed === 1)
    return { decision, summary: { ...summary, weeks: new Set(complete.map(p => Math.floor((p.ordinal - 1) / 7))).size }, prior, incidentId: open.join(' ') || null, rows }
  }

  function record(input: { programId: string; sessionId: string | null; modality: Modality; protocolId: string; ordinal: number; type: 'session' | 'evidence' | 'dispute' | 'toggle' },
    e: ReturnType<typeof evaluate>, gates: { capSeconds: number; policy: boolean }): void {
    const summary: DecisionSummary = { ...e.summary, capSeconds: gates.capSeconds, policy: gates.policy }
    insert('method_decisions', {
      id: ctx.newId(), programId: input.programId, sessionId: input.sessionId, type: input.type, modality: input.modality, protocolId: input.protocolId, policyVersion: VERSION,
      ordinal: input.ordinal, fromState: e.prior?.toState ?? 'baseline', toState: e.decision.state, reasons: JSON.stringify([e.decision.reason]), summary: JSON.stringify(summary),
      pB: selectFormat(e.decision.state, gates.policy, 0).pB, draw: null, untilOrdinal: e.decision.until, incidentId: e.incidentId,
      previousPlanId: get<{ planId: string | null }>('SELECT planId FROM sessions WHERE id=?', input.sessionId)?.planId ?? null,
      sourceRevision: createHash('sha256').update(JSON.stringify(e.rows)).digest('hex').slice(0, 16), createdAt: iso(ctx.clock.now()),
    })
  }

  /** Fora da abertura da sessão só grava o que freia a política; promoções esperam a próxima sessão. */
  function recheck(programId: string, modality: Modality, protocolId: string, type: 'evidence' | 'dispute', sessionId: string | null): void {
    const e = evaluate(programId, modality, protocolId, ordinalNow(programId))
    const changed = e.decision.state !== (e.prior?.toState ?? 'baseline') || e.decision.until !== (e.prior?.untilOrdinal ?? 0) || e.incidentId !== (e.prior?.incidentId ?? null)
    if (e.decision.state !== 'cooldown' || !changed) return
    record({ programId, sessionId, modality, protocolId, ordinal: ordinalNow(programId), type }, e, { capSeconds: 0, policy: false })
  }

  // ---------- Pareamento ----------
  const protocolOf = (modality: Modality, band: string) => `${modality}:${METHODS[modality]}:${band}:v1`

  function targetHistory(programId: string, skillId: string, modality: Modality) {
    const rows = all<{ outcome: Outcome }>(
      `SELECT outcome FROM evidence WHERE programId=? AND skillId=? AND modality=? AND current=1 AND firstTry=1 AND aboutSkill=1 AND outcome IN ('pass','miss','assisted') ORDER BY occurredAt DESC, id DESC`, programId, skillId, modality)
    const exposures = get<{ n: number }>('SELECT COUNT(*) n FROM presentations p JOIN sessions s ON s.id=p.sessionId WHERE s.programId=? AND p.skillId=? AND p.modality=?', programId, skillId, modality)!.n
    return {
      exposures, evidence: rows.length ? 'seen' : 'none',
      // Duas falhas seguidas pedem reparo, não comparação.
      urgent: rows.length >= 2 && rows.slice(0, 2).every(r => r.outcome !== 'pass'),
      disputed: !!get(`SELECT 1 FROM grades g JOIN attempts t ON t.id=g.attemptId JOIN presentations p ON p.id=t.presentationId JOIN sessions s ON s.id=p.sessionId
        WHERE s.programId=? AND p.skillId=? AND p.modality=? AND g.current=1 AND g.status='disputed' LIMIT 1`, programId, skillId, modality),
    }
  }

  function comparable(programId: string, t: MethodPairTemplate, protocolId: string): boolean {
    const { first: x, second: y } = t
    if (x.microTarget === y.microTarget || x.difficulty !== y.difficulty) return false
    if (get('SELECT 1 FROM method_pairs WHERE programId=? AND protocolId=? AND templateId=?', programId, protocolId, t.id)) return false
    const requires = (s: string, other: string) => ctx.content.skills.find(k => k.id === s)?.prerequisites.includes(other) ?? false
    if (requires(x.skillId, y.skillId) || requires(y.skillId, x.skillId)) return false
    const close = (p: number, q: number) => p > 0 && q > 0 && Math.abs(p - q) <= 0.2 * Math.max(p, q)
    if (!close(x.a.seconds, y.a.seconds) || !close(x.b.seconds, y.b.seconds) || !close(x.probe.seconds, y.probe.seconds)) return false
    if (x.a.item.kind !== y.a.item.kind || x.b.item.kind !== y.b.item.kind || x.probe.item.kind !== y.probe.item.kind) return false
    for (const z of [x, y]) {
      const items = [z.a, z.b, z.probe, ...(z.probe30 ? [z.probe30] : [])]
      if (items.some(c => c.item.usage !== 'practice' || c.item.modality !== t.modality)) return false
      if ([z.a, z.b].some(c => c.item.familyId === z.probe.item.familyId || c.item.familyId === z.probe30?.item.familyId)) return false
      if (get('SELECT 1 FROM method_assignments WHERE programId=? AND modality=? AND microTargetId=?', programId, t.modality, z.microTarget)) return false
    }
    const [h1, h2] = [targetHistory(programId, x.skillId, t.modality), targetHistory(programId, y.skillId, t.modality)]
    return ![h1, h2].some(h => h.urgent || h.disputed) && h1.evidence === h2.evidence && Math.abs(h1.exposures - h2.exposures) <= 1
  }

  /** O sorteio é gravado antes de qualquer exibição; retomar lê estas linhas. */
  function enroll(input: { programId: string; sessionId: string; ordinal: number }, t: MethodPairTemplate, protocolId: string): void {
    const now = iso(ctx.clock.now()), pairId = ctx.newId()
    const targetDraw = ctx.random(), orderDraw = ctx.random()
    const alloc = allocate(targetDraw, orderDraw) as { firstTarget: 'A' | 'B'; firstShown: 'A' | 'B'; pA: number }
    insert('method_pairs', {
      id: pairId, programId: input.programId, sessionId: input.sessionId, protocolId, templateId: t.id, modality: t.modality, ordinal: input.ordinal, band: t.band,
      targetDraw, orderDraw, createdAt: now, endedAt: now, validMatch: 1, reason: null, revision: 1,
    })
    for (const [target, arm] of [[t.first, alloc.firstTarget], [t.second, alloc.firstTarget === 'A' ? 'B' : 'A']] as const) {
      assign({ ...input, pairId, origin: 'pair', target, arm, modality: t.modality, shownOrder: arm === alloc.firstShown ? 1 : 2, draw: targetDraw, probability: alloc.pA })
    }
  }
  function assign(x: { programId: string; sessionId: string; pairId: string | null; origin: 'pair' | 'favored'; target: MethodTarget; arm: 'A' | 'B'; modality: Modality; shownOrder: number; draw: number; probability: number }): string {
    const chosen = x.arm === 'A' ? x.target.a : x.target.b
    const id = ctx.newId(), paired = x.origin === 'pair'
    insert('method_assignments', {
      id, pairId: x.pairId, programId: x.programId, sessionId: x.sessionId, origin: x.origin, modality: x.modality, arm: x.arm, shownOrder: x.shownOrder,
      microTargetId: x.target.microTarget, skillId: x.target.skillId, familyId: chosen.item.familyId, intent: chosen.item.public.instructionPt, estimatedSeconds: chosen.seconds,
      exposureAt: null, presentationId: null, content: JSON.stringify(chosen), probeContent: paired ? JSON.stringify(x.target.probe) : null,
      probe30Content: paired && x.target.probe30 ? JSON.stringify(x.target.probe30) : null, windowStart: null, windowEnd: null, draw: x.draw, probability: x.probability, contamination: null,
    })
    return id
  }

  // ---------- Cota ----------
  /** Consumo real da sessão; item ainda aberto conta pelo menos a estimativa. */
  function spent(sessionId: string): number {
    return all<{ activeMs: number; state: string; content: string }>('SELECT activeMs, state, content FROM presentations WHERE sessionId=? AND assignmentId IS NOT NULL', sessionId)
      .reduce((n, p) => n + (p.state === 'OPEN' || !p.activeMs ? Math.max(p.activeMs / 1000, catalog(p.content).seconds) : p.activeMs / 1000), 0)
  }

  type Due = { assignment: AssignmentRow; probe: CatalogItem; partnerServed: boolean }
  /**
   * Verificações que já tinham vencido na abertura da sessão (a cota foi reservada ali) e seguem no prazo agora.
   * A ordem não depende do braço sorteado.
   */
  function dueProbes(programId: string, modality: Modality, horizon: 'main' | 'day30', openedAt: number): Due[] {
    const now = ctx.clock.now()
    const [from, to] = horizon === 'main' ? [7 * DAY, 14 * DAY] : [27 * DAY, 33 * DAY]
    const rows = all<AssignmentRow>(
      `SELECT * FROM method_assignments WHERE programId=? AND modality=? AND origin='pair' AND exposureAt BETWEEN ? AND ? ORDER BY exposureAt, microTargetId`,
      programId, modality, iso(now - to - DAY), iso(now - from))
    const elapsed = (a: AssignmentRow) => now - Date.parse(a.exposureAt!)
    const inWindow = (a: AssignmentRow) => a.exposureAt !== null && openedAt - Date.parse(a.exposureAt) >= from && elapsed(a) <= to
    return rows.flatMap((a): Due[] => {
      const json = horizon === 'main' ? a.probeContent : a.probe30Content
      if (!json || !inWindow(a) || a.contamination || outcomeOf(a.id, horizon)) return []
      if (horizon === 'day30') return [{ assignment: a, probe: catalog(json), partnerServed: true }]
      const partner = arms(a.pairId!).find(x => x.id !== a.id)
      // Sem o outro lado o par já não pode ser comparado; não gastar tempo do aluno.
      if (!partner?.exposureAt || partner.contamination) return []
      const other = outcomeOf(partner.id, 'main')
      if (other) {
        const waited = Date.parse(other.responseAt ?? iso(now)) - Date.parse(partner.exposureAt)
        return Math.abs(elapsed(a) - waited) <= DAY ? [{ assignment: a, probe: catalog(json), partnerServed: true }] : []
      }
      return inWindow(partner) ? [{ assignment: a, probe: catalog(json), partnerServed: false }] : []
    }).sort((p, q) => Number(q.partnerServed) - Number(p.partnerServed))
  }
  const cost = (xs: Due[]) => xs.reduce((n, d) => n + d.probe.seconds, 0)
  const openArms = (sessionId: string, modality?: Modality) => all<AssignmentRow>(
    `SELECT * FROM method_assignments WHERE sessionId=? AND origin='pair' AND presentationId IS NULL AND (? IS NULL OR modality=?) ORDER BY modality, shownOrder`, sessionId, modality ?? null, modality ?? null)

  // ---------- Interface ----------
  function onSessionStart(input: { sessionId: string; programId: string; ordinal: number; track: Track; activeMinutes: number }): void {
    guarded('onSessionStart', undefined, () => {
      const { programId, sessionId, ordinal, track } = input
      ensureSettings(programId)
      if (track === 'maintenance' || track === 'followup' || ordinal < 8) return
      if (get("SELECT 1 FROM method_decisions WHERE sessionId=? AND type='session' LIMIT 1", sessionId)) return
      const gates = budget(ordinal, isExam(track) ? 'exam' : track === 'intensive' ? 'intensive' : 'normal', input.activeMinutes)
      const seed = get<{ seed: string }>('SELECT seed FROM programs WHERE id=?', programId)!.seed

      const options: { modality: Modality; protocolId: string; templates: MethodPairTemplate[]; count: number }[] = []
      for (const modality of MODALITIES) {
        const offered = gates.enroll ? ctx.content.methodPairs(ordinal, modality, seed) : []
        const protocolId = offered[0] ? protocolOf(modality, offered[0].band) : lastDecision(programId, modality)?.protocolId
        if (!protocolId) continue
        const e = evaluate(programId, modality, protocolId, ordinal)
        record({ programId, sessionId, modality, protocolId, ordinal, type: 'session' }, e, gates)
        if (e.decision.state !== 'trial' && e.decision.state !== 'personalized') continue
        options.push({
          modality, protocolId, templates: offered.filter(t => t.modality === modality && protocolOf(modality, t.band) === protocolId),
          count: get<{ n: number }>('SELECT COUNT(*) n FROM method_pairs WHERE programId=? AND modality=?', programId, modality)!.n,
        })
      }
      // Primeiro os testes prometidos; do que sobrar, no máximo um par por modalidade, começando pela menos representada.
      let left = gates.capSeconds - MODALITIES.reduce((n, m) => n + cost(dueProbes(programId, m, 'main', ctx.clock.now())), 0)
      for (const o of options.sort((a, b) => a.count - b.count)) {
        const t = o.templates.find(x => comparable(programId, x, o.protocolId) && worst(x) <= left)
        if (!t) continue
        enroll({ programId, sessionId, ordinal }, t, o.protocolId)
        left -= worst(t)
      }
    })
  }
  /** Maior duração possível antes de conhecer o sorteio. */
  const worst = (t: MethodPairTemplate) => Math.max(t.first.a.seconds + t.second.b.seconds, t.first.b.seconds + t.second.a.seconds)

  function next(input: { sessionId: string; modality: Modality; leftSeconds: number }): ExperimentSlot | null {
    return guarded('next', null, () => {
      const { sessionId, modality } = input
      const start = get<DecisionRow>("SELECT * FROM method_decisions WHERE sessionId=? AND modality=? AND type='session'", sessionId, modality)
      if (!start || !settings(start.programId)?.enabled) return null
      const { programId, protocolId } = start
      const { capSeconds, policy } = JSON.parse(start.summary) as DecisionSummary
      const now = lastDecision(programId, modality, protocolId)!
      const quota = capSeconds - spent(sessionId), openedAt = Date.parse(start.createdAt)
      const fits = (need: number) => need <= quota && need <= input.leftSeconds
      const slot = (kind: ExperimentSlot['kind'], a: AssignmentRow, c: CatalogItem): ExperimentSlot =>
        ({ kind, assignmentId: a.id, catalog: c, expose: (kind === 'pair' || kind === 'favored') && a.arm === 'B' && c.model !== null })

      const probes = incidents(programId, protocolId).length ? [] : dueProbes(programId, modality, 'main', openedAt)
      for (const d of probes) {
        // Os dois lados no mesmo treino, ou nenhum: um intervalo diferente demais inutiliza o par.
        const need = d.probe.seconds + (d.partnerServed ? 0 : cost(probes.filter(p => p !== d && p.assignment.pairId === d.assignment.pairId)))
        if (fits(need)) return slot('probe', d.assignment, d.probe)
      }
      const promised = MODALITIES.reduce((n, m) => n + cost(dueProbes(programId, m, 'main', openedAt)), 0)
      if (now.toState !== 'trial' && now.toState !== 'personalized') return null
      const arm = openArms(sessionId, modality)[0]
      if (arm && arm.estimatedSeconds <= Math.min(quota - promised, input.leftSeconds)) return slot('pair', arm, catalog(arm.content))

      const waiting = openArms(sessionId).reduce((n, a) => n + a.estimatedSeconds, 0)
      const free = Math.min(quota - promised - waiting, input.leftSeconds)
      if (now.toState === 'personalized' && policy) {
        const f = favored(start, modality, free)
        if (f) return slot('favored', f, catalog(f.content))
      }
      const late = dueProbes(programId, modality, 'day30', openedAt).find(d => d.probe.seconds <= free)
      return late ? slot('probe30', late.assignment, late.probe) : null
    })
  }

  function favored(start: DecisionRow, modality: Modality, free: number): AssignmentRow | null {
    const { programId, protocolId } = start
    const sessionId = get<{ sessionId: string }>('SELECT sessionId FROM method_decisions WHERE id=?', start.id)!.sessionId
    const open = get<AssignmentRow>("SELECT * FROM method_assignments WHERE sessionId=? AND modality=? AND origin='favored' AND presentationId IS NULL", sessionId, modality)
    if (open) return open.estimatedSeconds <= free ? open : null
    const seed = get<{ seed: string }>('SELECT seed FROM programs WHERE id=?', programId)!.seed
    const target = ctx.content.methodPairs(start.ordinal, modality, seed).toReversed().filter(t => protocolOf(modality, t.band) === protocolId).flatMap(t => [t.first, t.second])
      .find(t => Math.max(t.a.seconds, t.b.seconds) <= free && !targetHistory(programId, t.skillId, modality).urgent
        && !get('SELECT 1 FROM method_assignments WHERE programId=? AND modality=? AND microTargetId=?', programId, modality, t.microTarget))
    if (!target) return null
    const draw = ctx.random()
    const { arm, pB } = selectFormat('personalized', true, draw)
    const id = assign({ programId, sessionId, pairId: null, origin: 'favored', target, arm, modality, shownOrder: 1, draw, probability: arm === 'B' ? pB : 1 - pB })
    return get<AssignmentRow>('SELECT * FROM method_assignments WHERE id=?', id)!
  }

  const presentation = (id: string) => get<PresentationRow>('SELECT p.*, s.programId FROM presentations p JOIN sessions s ON s.id=p.sessionId WHERE p.id=?', id)

  function contaminate(a: AssignmentRow, reason: string, sessionId: string): void {
    if (a.contamination) return
    run('UPDATE method_assignments SET contamination=? WHERE id=?', reason, a.id)
    run('UPDATE method_pairs SET revision=revision+1 WHERE id=?', a.pairId)
    log(sessionId, 'adaptive-contamination', reason, { assignmentId: a.id })
  }

  function onPresented(presentationId: string, assignmentId: string | null): void {
    guarded('onPresented', undefined, () => {
      const p = presentation(presentationId)
      if (!p) return
      if (assignmentId) {
        const a = get<AssignmentRow>('SELECT * FROM method_assignments WHERE id=?', assignmentId)
        if (!a || a.presentationId === p.id) return
        if (!a.presentationId && p.itemId === catalog(a.content).item.id) {
          const at = Date.parse(p.presentedAt)
          run('UPDATE method_assignments SET exposureAt=?, presentationId=?, windowStart=?, windowEnd=? WHERE id=?', p.presentedAt, p.id, iso(at + 7 * DAY), iso(at + 14 * DAY), a.id)
          run('UPDATE method_pairs SET endedAt=MAX(endedAt,?), revision=revision+1 WHERE id=?', p.presentedAt, a.pairId)
          if (a.origin === 'pair') return
        }
        const horizon = a.origin === 'favored' ? null : a.probeContent && p.itemId === catalog(a.probeContent).item.id ? 'main' : a.probe30Content && p.itemId === catalog(a.probe30Content).item.id ? 'day30' : null
        if (horizon && !outcomeOf(a.id, horizon)) {
          insert('method_outcomes', { id: ctx.newId(), assignmentId: a.id, horizon, presentationId: p.id, responseAt: null, gradeRevision: null, result: 'pending', evidenceId: null, contaminationReason: null, judgedAt: null })
          run('UPDATE method_pairs SET revision=revision+1 WHERE id=?', a.pairId)
        }
        if (a.origin === 'pair') return
      }
      if (p.usage !== 'practice') return
      const c = catalog(p.content)
      // Alvos com verificação principal ainda por responder.
      const open = all<AssignmentRow>(
        `SELECT a.* FROM method_assignments a JOIN method_pairs m ON m.id=a.pairId WHERE a.programId=? AND a.modality=? AND a.contamination IS NULL AND m.endedAt>=?
         AND NOT EXISTS (SELECT 1 FROM method_outcomes o WHERE o.assignmentId=a.id AND o.horizon='main')`, p.programId, p.modality, iso(ctx.clock.now() - 14 * DAY))
      for (const a of open) {
        const probe = catalog(a.probeContent!)
        if (p.familyId === probe.item.familyId || p.itemId === probe.item.id) contaminate(a, 'situação do teste já apresentada', p.sessionId)
        else if (c.microTarget === a.microTargetId) {
          // A revisão vencida sem modelo faz parte da rotina: fica registrada, sem invalidar.
          if (p.slot === 'review' && !p.guided) log(p.sessionId, 'adaptive-exposure', 'revisão do mesmo alvo', { assignmentId: a.id, presentationId: p.id })
          else contaminate(a, 'o mesmo alvo recebeu outro treino', p.sessionId)
        } else if (p.guided && p.skillId === a.skillId && arms(a.pairId!).some(x => x.skillId !== a.skillId)) contaminate(a, 'explicação extra em só um dos lados', p.sessionId)
      }
    })
  }

  function onOutcome(input: { presentationId: string; gradeRevision: number; outcome: Outcome; targetObserved: boolean | null; respondedAt: number; aboutSkill?: boolean }): void {
    guarded('onOutcome', undefined, () => {
      const p = presentation(input.presentationId)
      if (!p) return
      const first = get<{ kind: string; pasted: number; assistanceAtSubmit: string }>('SELECT kind, pasted, assistanceAtSubmit FROM attempts WHERE presentationId=? AND attemptNo=1', p.id)
      observe(p, input, first)
      const o = get<OutcomeRow>('SELECT * FROM method_outcomes WHERE presentationId=?', p.id)
      if (o) {
        if (o.gradeRevision !== null && input.gradeRevision <= o.gradeRevision) return
        const result = input.outcome === 'pending' || input.outcome === 'invalid' ? input.outcome
          : first?.pasted ? 'invalid' : first && first.kind !== 'answer' ? 'skip'
            // Resposta funcional que contornou a estrutura não mede o alvo.
            : input.outcome === 'pass' && input.targetObserved === false ? 'invalid' : input.outcome
        const evidence = get<{ id: string }>('SELECT id FROM evidence WHERE presentationId=? AND current=1 AND firstTry=1', p.id)
        run('UPDATE method_outcomes SET result=?, responseAt=?, gradeRevision=?, evidenceId=?, contaminationReason=?, judgedAt=? WHERE id=?',
          result, iso(input.respondedAt), input.gradeRevision, evidence?.id ?? null, first?.pasted ? 'colagem' : null, input.outcome === 'pending' ? null : iso(ctx.clock.now()), o.id)
        const pair = get<PairRow & { modality: Modality }>('SELECT p.* FROM method_pairs p JOIN method_assignments a ON a.pairId=p.id WHERE a.id=?', o.assignmentId)!
        run('UPDATE method_pairs SET revision=revision+1 WHERE id=?', pair.id)
        if (o.horizon === 'main') recheck(p.programId, pair.modality, pair.protocolId, 'evidence', p.sessionId)
      } else if (p.assignmentId && first?.pasted) {
        const a = get<AssignmentRow>("SELECT * FROM method_assignments WHERE presentationId=? AND origin='pair'", p.id)
        if (a) contaminate(a, 'colagem no treino', p.sessionId)
      }
    })
  }

  /** Uma observação vigente por apresentação e habilidade (§8.5). */
  function observe(p: PresentationRow, input: { gradeRevision: number; outcome: Outcome; targetObserved: boolean | null; respondedAt: number; aboutSkill?: boolean }, first?: { kind: string; pasted: number; assistanceAtSubmit: string }): void {
    if (p.usage !== 'practice') return
    const prior = get<{ gradeRevision: number }>('SELECT gradeRevision FROM diagnostic_observations WHERE presentationId=? AND skillId=? AND current=1', p.id, p.skillId)
    if (prior && input.gradeRevision <= prior.gradeRevision) return
    const { item } = catalog(p.content)
    const repeated = !!get(`SELECT 1 FROM presentations WHERE sessionId=? AND seq<? AND skillId=? AND modality=? AND itemId=?`, p.sessionId, p.seq, p.skillId, p.modality, p.itemId)
    const observed = input.outcome === 'pass' ? (item.private.rubric === 'facts' ? input.targetObserved !== false : input.targetObserved === true)
      : item.private.rubric === 'facts' || input.targetObserved !== null
    const why = input.outcome === 'pending' ? 'parecer pendente' : input.outcome === 'invalid' ? 'resultado inválido'
      : input.aboutSkill === false ? UNRELATED : !first || first.kind !== 'answer' ? 'sem resposta própria' : first.pasted ? 'colagem'
        : input.outcome === 'assisted' || first.assistanceAtSubmit !== 'H0' || p.guided ? 'com ajuda ou modelo'
          : item.public.options.length ? 'questão de escolha' : repeated ? 'repetição imediata' : !observed ? 'alvo não observado' : null
    const eligible = why === null
    const memoryWhy = why ?? (p.slot !== 'review' ? 'não era revisão vencida' : p.preRecall === null ? 'sem previsão anterior' : null)
    run('UPDATE diagnostic_observations SET current=0 WHERE presentationId=? AND skillId=?', p.id, p.skillId)
    insert('diagnostic_observations', {
      id: ctx.newId(), programId: p.programId, presentationId: p.id, gradeRevision: input.gradeRevision, skillId: p.skillId, modality: p.modality, outcome: input.outcome, preRecall: p.preRecall,
      bktPrior: null, bktAfter: null, fsrsVersion: SCHEDULER_VERSION,
      eventAt: iso(input.respondedAt), bktEligible: Number(eligible), memoryEligible: Number(memoryWhy === null), reason: why ?? memoryWhy ?? 'elegível', current: 1,
    })
    estimate(p, iso(input.respondedAt))
  }

  /** Estimativa antes e depois de cada resposta desde `from`: um parecer tardio também corrige as seguintes. */
  function estimate(p: PresentationRow, from: string): void {
    const seen = observations(p.programId, p.modality, 'bktEligible', p.skillId)
    for (const o of all<{ id: string; presentationId: string; eventAt: string }>(
      'SELECT id, presentationId, eventAt FROM diagnostic_observations WHERE programId=? AND skillId=? AND modality=? AND current=1 AND eventAt>=?', p.programId, p.skillId, p.modality, from)) {
      const upTo = seen.filter(r => r.at <= Date.parse(o.eventAt))
      const before = upTo.filter(r => r.id !== o.presentationId)
      run('UPDATE diagnostic_observations SET bktPrior=?, bktAfter=? WHERE id=?', knowledge(before, p.skillId, p.modality).p,
        before.length < upTo.length ? knowledge(upTo, p.skillId, p.modality).p : null, o.id)
    }
  }

  function addCost(input: { segmentId: string; assignmentId: string; activeMs: number; category: 'practice' | 'attempt' | 'correction' | 'probe' }): void {
    // Um segmento pertence a um só braço; checkpoints do mesmo segmento substituem o valor.
    guarded('addCost', undefined, () => {
      run(`INSERT INTO method_costs(segmentId,assignmentId,activeMs,category) VALUES(?,?,?,?)
        ON CONFLICT(segmentId) DO UPDATE SET activeMs=excluded.activeMs WHERE assignmentId=excluded.assignmentId`, input.segmentId, input.assignmentId, Math.round(input.activeMs), input.category)
    })
  }

  function extraReview(programId: string, modality: Modality): 0 | 1 {
    if (!settings(programId)?.enabled) return 0
    if (!get('SELECT 1 FROM cards WHERE programId=? AND modality=? AND dueAt<=? LIMIT 1', programId, modality, iso(ctx.clock.now()))) return 0
    // Recalculado por semana do programa: vale o que havia ao abrir a semana.
    const week = Math.floor((ordinalNow(programId) - 1) / 7) * 7 + 1
    const cut = get<{ at: string }>("SELECT startedAt at FROM sessions WHERE programId=? AND kind='day' AND ordinal>=? ORDER BY ordinal LIMIT 1", programId, week)
    const rows = observations(programId, modality, 'memoryEligible').filter(r => !cut || r.at < Date.parse(cut.at))
    return memory(rows, modality).extra ? 1 : 0
  }

  function knowledgeSignal(programId: string, skillId: string, modality: Modality) {
    if (!settings(programId)?.enabled) return 'unknown' as const
    return knowledge(observations(programId, modality, 'bktEligible', skillId), skillId, modality).signal as 'unknown' | 'repair' | 'ordinary' | 'probe'
  }

  /** Tira a observação vigente da estimativa e refaz as seguintes. */
  function discard(p: PresentationRow, reason: string): void {
    run('UPDATE diagnostic_observations SET bktEligible=0, memoryEligible=0, reason=? WHERE presentationId=? AND current=1', reason, p.id)
    const seen = get<{ eventAt: string }>('SELECT eventAt FROM diagnostic_observations WHERE presentationId=? AND current=1', p.id)
    if (seen) estimate(p, seen.eventAt)
  }

  function onUnrelated(presentationId: string): void {
    guarded('onUnrelated', undefined, () => { const p = presentation(presentationId); if (p) discard(p, UNRELATED) })
  }

  function onDispute(attemptId: string): void {
    guarded('onDispute', undefined, () => {
      const p = presentation(get<{ presentationId: string }>('SELECT presentationId FROM attempts WHERE id=?', attemptId)?.presentationId ?? '')
      if (!p) return
      discard(p, 'correção contestada')
      const o = get<OutcomeRow>('SELECT * FROM method_outcomes WHERE presentationId=?', p.id)
      if (!o || o.result === 'disputed') return
      run("UPDATE method_outcomes SET result='disputed' WHERE id=?", o.id)
      const pair = get<PairRow & { modality: Modality }>('SELECT p.* FROM method_pairs p JOIN method_assignments a ON a.pairId=p.id WHERE a.id=?', o.assignmentId)!
      run('UPDATE method_pairs SET revision=revision+1 WHERE id=?', pair.id)
      if (o.horizon === 'main') recheck(p.programId, pair.modality, pair.protocolId, 'dispute', p.sessionId)
    })
  }

  // ---------- Evolução ----------
  function day30(programId: string, protocolId: string, arm: 'A' | 'B'): Fraction {
    const rows = all<{ exposureAt: string; responseAt: string; result: string }>(
      `SELECT a.exposureAt, o.responseAt, o.result FROM method_outcomes o JOIN method_assignments a ON a.id=o.assignmentId JOIN method_pairs p ON p.id=a.pairId
       WHERE a.programId=? AND p.protocolId=? AND a.arm=? AND o.horizon='day30' AND a.contamination IS NULL AND p.validMatch=1 AND o.responseAt IS NOT NULL AND o.result IN ('pass','miss','assisted','skip')`, programId, protocolId, arm)
      .filter(r => { const d = Date.parse(r.responseAt) - Date.parse(r.exposureAt); return d >= 27 * DAY && d <= 33 * DAY })
    return { hit: rows.filter(r => r.result === 'pass').length, n: rows.length }
  }

  const REASONS: Record<string, string> = {
    inactive: 'A comparação está desligada ou ainda não começou.', quality: 'Uma correção usada na comparação foi contestada e está em revisão.',
    hold: 'A pausa de sete treinos após a suspensão ainda não terminou.', 'hold-harm': 'As respostas mais recentes ainda favorecem o formato original.',
    harm: 'Nas últimas respostas, o formato alternativo ficou pelo menos 20 pontos abaixo.', 'lost-evidence': 'As últimas respostas não confirmaram a melhora.',
    supported: 'A vantagem se repetiu em testes feitos dias depois, sem ajuda.', collect: 'Ainda não há base suficiente para preferir um formato.',
  }
  const LIMITS = 'Vale só para os exercícios comparados, com este aluno. Não mede o programa inteiro nem define um estilo de aprendizagem.'

  function summarizeProtocol(programId: string, modality: Modality, protocolId: string | undefined): AdaptiveSummary {
    const enabled = !!settings(programId)?.enabled
    const now = ctx.clock.now()
    const rows = protocolId ? pairs(programId, modality, protocolId) : []
    const s = compare(rows, modality, protocolId ?? '', now)
    const d = protocolId ? lastDecision(programId, modality, protocolId) : undefined
    const state = d?.toState ?? 'baseline'
    const reason = !enabled ? 'inactive' : d ? (JSON.parse(d.reasons) as string[])[0]! : 'inactive'
    const matured = rows.filter(p => p.endedAt + 14 * DAY <= now)
    const isInvalid = (p: Pair) => !p.validMatch || [p.a, p.b].some((t, i) => t.outcome === 'invalid' || !!arms(p.id)[i]!.contamination)
    const invalid = matured.filter(p => isInvalid(p) && compare([p], modality, protocolId!, now).observed === 0).length
    const label = METHOD_LABEL[modality], where = modality === 'WRITE' ? 'Na escrita' : 'Na leitura'
    const counts = `${where}, você resolveu ${s.b} de ${s.observed} situações após ${label.B} e ${s.a} de ${s.observed} após ${label.A}.`
    const line = !enabled ? 'A comparação está desligada. Seu treino segue o formato original.'
      : state === 'personalized' ? `${counts} Em parte do treino, você vai ${label.B} mais vezes.`
        : state === 'cooldown' ? (reason === 'quality' ? 'Uma correção está em revisão. Voltamos ao formato anterior até resolver.' : 'As últimas respostas não confirmaram a melhora. Voltamos ao formato anterior.')
          : !d ? 'A comparação começa no treino 8. Até lá, o treino segue o formato original.' : 'Ainda estamos comparando as duas formas de praticar. Seu treino continua igual.'
    return {
      modality, protocolId: protocolId ?? '', enabled, state: enabled ? state : 'baseline', line, reason: REASONS[reason] ?? reason,
      a: { hit: s.a, n: s.observed }, b: { hit: s.b, n: s.observed }, secondsA: Math.round(s.secA), secondsB: Math.round(s.secB), coverage: { hit: s.observed, n: s.enrolled },
      waiting: rows.length - matured.length, lost: s.enrolled - s.observed - invalid, invalid,
      gapPoints: s.gap === null || s.observed < 5 ? null : Math.round(s.gap * 1000) / 10, lift: s.lift === null ? null : Math.round(s.lift * 1000) / 10,
      day30: protocolId ? { a: day30(programId, protocolId, 'A'), b: day30(programId, protocolId, 'B') } : { a: { hit: 0, n: 0 }, b: { hit: 0, n: 0 } },
      decisionId: d?.id ?? null, limits: LIMITS,
    }
  }

  function summary(programId: string): AdaptiveSummary[] {
    return MODALITIES.flatMap(m => {
      const current = lastDecision(programId, m)?.protocolId
      const older = all<{ protocolId: string }>('SELECT protocolId FROM method_pairs WHERE programId=? AND modality=? GROUP BY protocolId ORDER BY MAX(ordinal) DESC', programId, m).map(x => x.protocolId).filter(x => x !== current)
      return [current, ...older].map(id => summarizeProtocol(programId, m, id))
    })
  }

  function decisionEvidence(decisionId: string): DecisionEvidence | null {
    const d = get<DecisionRow>('SELECT * FROM method_decisions WHERE id=?', decisionId)
    if (!d) return null
    const s = JSON.parse(d.summary) as DecisionSummary
    const percent = (x: number | null) => x === null ? null : (Math.round(x * 1000) / 10).toLocaleString('pt-BR')
    const label = METHOD_LABEL[d.modality]
    const answered = all<{ arm: 'A' | 'B'; result: string; content: string; text: string; submittedAt: string }>(
      `SELECT a.arm, o.result, p.content, t.text, t.submittedAt FROM method_outcomes o JOIN method_assignments a ON a.id=o.assignmentId JOIN method_pairs m ON m.id=a.pairId
       JOIN presentations p ON p.id=o.presentationId JOIN attempts t ON t.presentationId=p.id AND t.attemptNo=1
       WHERE m.programId=? AND m.protocolId=? AND o.horizon='main' AND o.result IN ('pass','miss') AND t.submittedAt<=? AND t.kind='answer'
       ORDER BY o.result='pass' DESC, t.submittedAt DESC`, d.programId, d.protocolId, d.createdAt)
    const situations = (['A', 'B'] as const).flatMap(arm => answered.filter(x => x.arm === arm).slice(0, 1)).map(x => {
      const { public: q } = catalog(x.content).item
      return { arm: label[x.arm], prompt: [q.instructionPt, q.stimulus, q.passageEn].filter(Boolean).join('\n'), answer: x.text, date: x.submittedAt }
    })
    const reasons = [
      ...(JSON.parse(d.reasons) as string[]).map(r => REASONS[r] ?? r),
      `${s.observed} de ${s.enrolled} pares com prazo encerrado foram medidos nos dois formatos, em ${s.weeks} ${s.weeks === 1 ? 'semana' : 'semanas'} do programa.`,
      `Acertos sem ajuda, de 7 a 14 dias depois: ${s.a} de ${s.observed} após ${label.A}; ${s.b} de ${s.observed} após ${label.B}.`,
      `Tempo ativo somado: ${Math.round(s.secA / 60)} min e ${Math.round(s.secB / 60)} min.`,
      ...(s.gap !== null && s.observed >= 5 ? [`Diferença: ${percent(s.gap)} pontos percentuais.`] : []),
      ...(s.lift !== null ? [`Acertos por hora, em relação ao formato original: ${percent(s.lift)}%.`] : ['Resultado por hora: em observação.']),
      'Para mudar o treino são necessários 20 pares medidos, 80% de cobertura, 8 pares com resultado diferente e 10 pontos de vantagem.',
      LIMITS,
    ]
    return { decisionId, date: d.createdAt, state: d.toState, reasons, situations }
  }

  const setEnabled: Adaptive['setEnabled'] = (value, revision) => tx(db, () => {
    const program = get<{ id: string }>("SELECT id FROM programs WHERE status IN ('OPEN','FINISHED') ORDER BY createdAt DESC LIMIT 1")
    if (!program) return { ok: false as const, errorCode: 'NOT_FOUND' as const, retryable: false, message: 'Nenhuma jornada aberta.' }
    const before = settings(program.id)
    if ((before?.revision ?? 0) !== revision) {
      return { ok: false as const, errorCode: 'STALE_REVISION' as const, retryable: true, message: 'Esta preferência mudou em outro momento. Confira e tente de novo.', current: { enabled: !!before?.enabled, revision: before?.revision ?? 0 } }
    }
    const row = ensureSettings(program.id), now = iso(ctx.clock.now())
    run('UPDATE adaptive_settings SET enabled=?, asked=1, consentVersion=?, pausedAt=?, pauseReason=?, revision=? WHERE programId=?',
      Number(value), value ? VERSION : null, value ? null : now, value ? null : 'user', before ? row.revision + 1 : row.revision, program.id)
    // O bloqueio vigente continua anotado mesmo com o recurso desligado.
    guarded('setEnabled', undefined, () => {
      for (const m of MODALITIES) {
        const d = lastDecision(program.id, m)
        if (!d) continue
        const ordinal = ordinalNow(program.id), e = evaluate(program.id, m, d.protocolId, ordinal)
        // Religar no meio de um treino não adianta uma preferência: ela volta a ser avaliada na próxima abertura.
        if (e.decision.state === 'personalized') e.decision = { state: 'trial', until: 0, reason: 'collect' }
        if (e.decision.state !== d.toState) record({ programId: program.id, sessionId: null, modality: m, protocolId: d.protocolId, ordinal, type: 'toggle' }, e, { capSeconds: 0, policy: false })
      }
    })
    return { ok: true as const, data: { revision: settings(program.id)!.revision } }
  })

  return { onSessionStart, next, onPresented, onOutcome, addCost, extraReview, knowledgeSignal, onUnrelated, onDispute, summary, decisionEvidence, setEnabled }
}
