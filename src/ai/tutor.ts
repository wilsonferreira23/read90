// Professor (docs/PROFESSOR.md): dossiê, plano e memória. Só banco e regras; quem chama a CLI é a fila (src/ai/queue.ts).
import { mastery, type MasteryEvidence } from '../domain/mastery.ts'
import type { Assistance, Item, Modality, Outcome, TutorDossier, TutorPlan, TutorPriority, Verdict } from '../domain/types.ts'
import { consolidatedWords, introducedWords, laterByFormat } from '../main/data/progress.ts'
import { tx } from '../main/db/open.ts'
import type { Ctx } from '../main/ports.ts'
import type { ProgressView, SettingsView } from '../shared/api.ts'
import { TUTOR_VERSION } from './prompts.ts'
import { SUSPENDED } from './queue.ts'
import { PRIVATE_DATA } from './validate.ts'

const LIMIT = { notes: 2000, message: 280, weekly: 1200, hypothesis: 300, strategy: 300, theme: 60, reason: 200 }
const SAMPLES = 12, SKILLS = 40, ERRORS = 12, WEEK = 7
/** Um plano orienta o treino seguinte e, se a revisão dele falhar, mais um. */
const VALID_FOR = 2
const CODE = /^[A-Z][A-Z0-9_]{1,39}$/

type Row = {
  id: string; ordinal: number | null; skillId: string; modality: Modality; familyId: string; difficulty: number; exposed: number; presentedAt: string; pub: string
  text: string | null; kind: string | null; result: string | null; source: string | null; assistance: Assistance | null
  outcome: Outcome | null; guided: number; targetObserved: number | null; selectionOnly: number; aboutSkill: number | null; revision: number; at: string
}
type Review = { sessionId: string; ordinal: number; status: string; priorities: string; messagePt: string | null; weeklyPt: string | null; createdAt: string }
type Session = { id: string; programId: string; ordinal: number }
type Settings = { enabled: boolean; consentAt: string | null; notes: string; updatedAt: string | null }
type Rate = { hit: number; n: number }
export type Tutor = ReturnType<typeof createTutor>

const cut = (s: string, max: number) => (s.length > max ? `${s.slice(0, max - 1)}…` : s)
const line = (s: string) => s.replace(/[\p{C}\s]+/gu, ' ').trim()
const target = (x: { skillId: string; modality: Modality }) => `${x.skillId}|${x.modality}`
const judged = (r: Row) => r.outcome !== null && r.outcome !== 'pending' && r.outcome !== 'invalid' && !r.guided
const rate = (rows: Row[]): Rate => { const own = rows.filter(judged); return { hit: own.filter((r) => r.outcome === 'pass').length, n: own.length } }

// Nomes que também são palavras inglesas: em minúscula continuam no texto, salvo depois de "my name is" e afins.
const WORDS = new Set('an al am as at be by do go he if in is it me my no of on or so to up us we art bill bob chance chase dean drew faith frank grace grant guy hope hunter iris ivy jack joy june lily mark may max miles olive pat pearl peg penny ray rich rob rose ruby sue summer will'.split(' '))
const PARTICLE = /^(d[aeo]s?|di|du|e|a|i|o)$/i

/** Tira o nome por palavra inteira, com ou sem acento. Um nome como Will some também no começo da frase: na dúvida, vence a privacidade. */
function withoutName(name: string): (s: string) => string {
  const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '')
  const parts = name.normalize('NFC').split(/[^\p{L}\p{N}]+/u).filter((p) => p && !PARTICLE.test(p))
  const forms = [...new Set(parts.flatMap((p) => [p, fold(p)]))]
  const alone = (list: string[], before = '') => new RegExp(`(?<![\\p{L}\\p{N}'])${before}(${list.join('|')})(?![\\p{L}\\p{N}])`, before ? 'giu' : list.some((f) => WORDS.has(f.toLowerCase())) ? 'gu' : 'giu')
  const capital = (f: string) => f[0]!.toUpperCase() + f.slice(1).toLowerCase()
  const plain = forms.filter((f) => !WORDS.has(f.toLowerCase())), risky = forms.filter((f) => WORDS.has(f.toLowerCase()))
  return (text) => {
    let s = text.normalize('NFC')
    if (plain.length) s = s.replace(alone(plain), '[nome]')
    if (risky.length) {
      s = s.replace(alone(risky, "(?<intro>(?:name is|name's|i am|i'm|this is|call me) )"), '$<intro>[nome]')
        .replace(alone(risky.flatMap((f) => [capital(f), f.toUpperCase()])), '[nome]')
    }
    return s
  }
}

export function createTutor(ctx: Ctx) {
  const { db } = ctx
  const now = () => new Date(ctx.clock.now()).toISOString()
  let cancel = () => {}
  const skillOf = new Map(ctx.content.skills.map((s) => [s.id, s]))

  /** updatedAt é a data das notas: ligar e desligar não mexem nela. */
  function own(programId: string): Settings {
    const r = db.prepare('SELECT enabled, consentAt, notes, updatedAt FROM tutor_settings WHERE programId=?').get(programId) as (Omit<Settings, 'enabled'> & { enabled: number }) | undefined
    return r ? { ...r, enabled: !!r.enabled && r.consentAt !== null } : { enabled: false, consentAt: null, notes: '', updatedAt: null }
  }
  function write(programId: string, s: Settings) {
    db.prepare(`INSERT INTO tutor_settings(programId,enabled,consentAt,notes,updatedAt) VALUES(?,?,?,?,?)
      ON CONFLICT(programId) DO UPDATE SET enabled=excluded.enabled, consentAt=excluded.consentAt, notes=excluded.notes, updatedAt=excluded.updatedAt`)
      .run(programId, Number(s.enabled), s.consentAt, s.notes, s.updatedAt ?? now())
  }

  const completed = (sessionId: string) => db.prepare("SELECT id, programId, ordinal FROM sessions WHERE id=? AND kind='day' AND status='COMPLETED'").get(sessionId) as Session | undefined
  const reviews = (programId: string) => db.prepare("SELECT * FROM tutor_reviews WHERE programId=? AND status='ready' ORDER BY ordinal").all(programId) as Review[]
  const plansOf = (r: Review) => JSON.parse(r.priorities) as TutorPriority[]

  const profileOf = (programId: string) => db.prepare('SELECT p.name, p.interests, p.timezone FROM profiles p JOIN programs j ON j.profileId=p.id WHERE j.id=?').get(programId) as { name: string; interests: string; timezone: string }

  /** Só prática comum: nada de prova, caso, fonte externa ou item de comparação de formatos. */
  const practice = (programId: string) => db.prepare(
    `SELECT p.id, s.ordinal, p.skillId, p.modality, p.familyId, p.difficulty, (p.guided=1 OR p.assistance IN ('H3','H4')) exposed, p.presentedAt, json_extract(p.content,'$.item.public') pub,
       a.text, a.kind, a.assistanceAtSubmit assistance, g.result, g.source, e.outcome, COALESCE(e.guided,0) guided, e.targetObserved, COALESCE(e.selectionOnly,0) selectionOnly, e.aboutSkill, COALESCE(e.revision,0) revision, e.occurredAt at
     FROM presentations p JOIN sessions s ON s.id=p.sessionId LEFT JOIN attempts a ON a.presentationId=p.id AND a.attemptNo=1
     LEFT JOIN grades g ON g.attemptId=a.id AND g.current=1 LEFT JOIN evidence e ON e.gradeId=g.id AND e.current=1 AND e.firstTry=1
     WHERE s.programId=? AND p.usage='practice' AND p.origin IN ('local','ai') AND p.assignmentId IS NULL AND p.state<>'INVALID' ORDER BY p.presentedAt, p.seq`).all(programId) as Row[]

  function stateOf(rows: Row[], skillId: string, modality: Modality): string {
    const evidence = rows.flatMap((r): MasteryEvidence[] => {
      const base = { skill: skillId, mode: modality, family: r.familyId }
      return [
        ...(r.exposed ? [{ ...base, key: `${r.id}/x`, time: Date.parse(r.presentedAt), state: 'assisted' as const, primary: false, guided: true, revision: 1 }] : []),
        ...(r.outcome && r.aboutSkill ? [{
          ...base, key: r.id, time: Date.parse(r.at), primary: true, guided: !!r.guided, revision: r.revision, selectionOnly: !!r.selectionOnly,
          state: r.outcome === 'pass' && r.targetObserved === 0 ? 'invalid' as const : r.outcome,
        }] : []),
      ]
    })
    return mastery(evidence, skillId, modality)
  }

  function difficultyOf(programId: string, modality: Modality, start: number): number {
    const row = db.prepare('SELECT value FROM meta WHERE key=?').get(`difficulty:${programId}:${modality}`) as { value: string } | undefined
    return row ? (JSON.parse(row.value) as { value: number }).value : start
  }

  function words(programId: string, timezone: string): TutorDossier['words'] {
    return { presented: introducedWords(db, programId), consolidated: consolidatedWords(db, programId, timezone) }
  }
  function goal(programId: string): TutorDossier['target'] {
    const checks = db.prepare("SELECT ordinal day, hits, total FROM readings WHERE programId=? AND kind='check' AND status='done' AND hits IS NOT NULL AND total>0 ORDER BY ordinal").all(programId) as { day: number; hits: number; total: number }[]
    const last = checks.at(-1)
    return { day: 89, hits: 5, total: 6, checks, gap: last ? Math.max(0, 5 - last.hits) : null }
  }

  function buildDossier(sessionId: string): TutorDossier | null {
    const s = completed(sessionId)
    if (!s) return null
    const rows = practice(s.programId)
    const done = reviews(s.programId)
    const { name, interests, timezone } = profileOf(s.programId)
    const lastWeekly = done.findLast((r) => r.weeklyPt)?.ordinal ?? 0
    const last = done.at(-1)

    const seen = [...Map.groupBy(rows, target).values()].map((own) => {
      const { skillId, modality, difficulty } = own[0]!
      const tries = own.filter((r) => judged(r) && r.aboutSkill)
      return {
        skillId, label: skillOf.get(skillId)?.label ?? skillId, modality, state: stateOf(own, skillId, modality), difficulty: difficultyOf(s.programId, modality, difficulty),
        autonomy: { hit: tries.filter((r) => r.assistance === 'H0' && r.outcome === 'pass').length, n: tries.length }, at: own.at(-1)!.presentedAt,
      }
    })
    // Com muitas habilidades, ficam as em revisão e depois as vistas há menos tempo.
    const skills = seen.sort((a, b) => Number(b.state === 'review') - Number(a.state === 'review') || (a.at < b.at ? 1 : -1)).slice(0, SKILLS).map(({ at: _at, ...x }) => x)

    const errors = new Map<string, TutorDossier['errors'][number]>()
    for (const r of rows) {
      if (!judged(r) || r.outcome === 'pass' || !r.result) continue
      for (const code of new Set(((JSON.parse(r.result) as Partial<Verdict>).issues ?? []).map((i) => i.code))) {
        if (!CODE.test(code)) continue
        const key = `${r.skillId}|${code}`
        const e = errors.get(key) ?? { skillId: r.skillId, code, occurrences: 0 }
        e.occurrences++
        errors.set(key, e)
      }
    }

    const samples = rows.flatMap((r) => {
      const pub = JSON.parse(r.pub) as Item['public']
      if (r.kind !== 'answer' || !r.text?.trim() || !r.outcome || r.outcome === 'invalid' || pub.options.length) return []
      return [{
        skillId: r.skillId, modality: r.modality, prompt: cut(pub.stimulus ?? pub.instructionPt, 300), answer: cut(r.text.trim(), 400), outcome: r.outcome,
        // O retorno local pode citar o gabarito; o da IA é instruído a não dar a resposta.
        feedbackPt: r.source === 'local' ? '' : cut((JSON.parse(r.result!) as Partial<Verdict>).feedbackPt ?? '', 300),
      }]
    }).slice(-SAMPLES)

    const dossier: TutorDossier = {
      version: 'tutor.1', ordinal: s.ordinal, weekly: s.ordinal - lastWeekly >= WEEK, notes: own(s.programId).notes,
      goals: ctx.content.curriculum.slice(s.ordinal - 1, s.ordinal + 3).map(({ ordinal, skillId, goal }) => ({ day: ordinal, skillId, goal })),
      skills, samples,
      errors: [...errors.values()].filter((e) => e.occurrences > 1).sort((a, b) => b.occurrences - a.occurrences).slice(0, ERRORS),
      interests: (JSON.parse(interests) as string[]).map((i) => line(i).slice(0, 40).trim()).filter(Boolean).slice(0, 10),
      previous: last ? plansOf(last).filter((p) => p.strategyPt).map((priority) => ({ priority, ...rate(rows.filter((r) => r.aboutSkill && target(r) === target(priority) && r.presentedAt >= last.createdAt)) })) : [],
      words: words(s.programId, timezone), formats: laterByFormat(db, s.programId, timezone).map(({ label, later }) => ({ label, ...later })), target: goal(s.programId),
    }
    const hide = withoutName(name)
    return JSON.parse(JSON.stringify(dossier), (key, v: unknown) => (typeof v === 'string' && key !== 'skillId' ? hide(v) : v)) as TutorDossier
  }

  /** Aproveita o que for válido e anota o resto. */
  function validate(plan: TutorPlan, s: Session, weekly: boolean): { value: Omit<TutorPlan, 'notes' | 'messagePt'> & { notes: string | null; messagePt: string | null }; rejected: { field: string; reason: string }[] } {
    const rejected: { field: string; reason: string }[] = []
    const no = (field: string, reason: string) => { rejected.push({ field: line(field).slice(0, 80), reason }); return null }
    const fit = (field: string, raw: string, max: number, value = line(raw)) =>
      !value ? no(field, 'vazio') : value.length > max ? no(field, 'longo demais') : PRIVATE_DATA.test(value) ? no(field, 'dado pessoal') : value
    const met = new Set((db.prepare("SELECT DISTINCT skillId FROM evidence WHERE programId=? AND current=1 AND firstTry=1 AND aboutSkill=1 AND outcome NOT IN ('pending','invalid')").all(s.programId) as { skillId: string }[]).map((r) => r.skillId))
    const priorities: TutorPriority[] = []
    for (const p of plan.priorities) {
      const skill = skillOf.get(p.skillId)
      if (priorities.length === 3) { no(p.skillId, 'além de três'); continue }
      if (!skill) { no(p.skillId, 'habilidade inexistente'); continue }
      if (p.modality !== 'READ' && p.modality !== 'WRITE') { no(p.skillId, 'modalidade inexistente'); continue }
      if (skill.day > s.ordinal + 1) { no(p.skillId, 'dia ainda fechado'); continue }
      if (skill.prerequisites.some((id) => skillOf.has(id) && !met.has(id))) { no(p.skillId, 'pré-requisito pendente'); continue }
      if (priorities.some((x) => target(x) === target(p))) { no(p.skillId, 'repetida'); continue }
      const hypothesisPt = fit(p.skillId, p.hypothesisPt, LIMIT.hypothesis), strategyPt = fit(p.skillId, p.strategyPt, LIMIT.strategy)
      const themePt = fit(p.skillId, p.themePt, LIMIT.theme), reasonPt = fit(p.skillId, p.reasonPt, LIMIT.reason)
      if (!hypothesisPt || !strategyPt || !themePt || !reasonPt) continue
      priorities.push({ skillId: p.skillId, modality: p.modality, errorCode: p.errorCode && CODE.test(p.errorCode) ? p.errorCode : null, hypothesisPt, strategyPt, themePt, reasonPt })
    }
    return {
      value: {
        priorities, notes: fit('notes', plan.notes, LIMIT.notes, plan.notes.replace(/[^\P{C}\n]/gu, ' ').trim()), messagePt: fit('messagePt', plan.messagePt, LIMIT.message),
        weeklyPt: weekly ? fit('weeklyPt', plan.weeklyPt ?? '', LIMIT.weekly, (plan.weeklyPt ?? '').replace(/[^\P{C}\n]/gu, ' ').trim()) : null,
      },
      rejected,
    }
  }

  /** Prioridades em vigor; vazio quando desligado ou vencido. */
  function priorities(programId: string): TutorPriority[] {
    const last = own(programId).enabled ? reviews(programId).at(-1) : undefined
    if (!last) return []
    const { n } = db.prepare("SELECT coalesce(max(ordinal),0) n FROM sessions WHERE programId=? AND kind='day' AND status='COMPLETED'").get(programId) as { n: number }
    return n + 1 - last.ordinal <= VALID_FOR ? plansOf(last).filter((p) => p.strategyPt) : []
  }

  /** Primeiras tentativas sem ajuda feitas sob um plano, por modalidade. Descritivo: não indica causa. */
  function targets(programId: string): ProgressView['tutor']['targets'] {
    const plans = reviews(programId).map((r) => ({ at: r.createdAt, ordinal: r.ordinal, targets: new Set(plansOf(r).map(target)) }))
    const under = practice(programId).flatMap((row) => {
      const plan = plans.findLast((p) => p.at <= row.presentedAt)
      return plan && (row.ordinal === null || row.ordinal - plan.ordinal <= VALID_FOR) ? [{ row, chosen: plan.targets.has(target(row)) }] : []
    })
    const of = (modality: Modality, chosen: boolean) => rate(under.filter((x) => x.row.modality === modality && x.chosen === chosen).map((x) => x.row))
    return (['READ', 'WRITE'] as const).map((modality) => ({ modality, chosen: of(modality, true), others: of(modality, false) }))
  }

  const lastCompleted = (programId: string) => db.prepare("SELECT id, ordinal FROM sessions WHERE programId=? AND kind='day' AND status='COMPLETED' ORDER BY ordinal DESC LIMIT 1").get(programId) as { id: string; ordinal: number } | undefined
  const program = () => (db.prepare("SELECT id FROM programs WHERE status IN ('OPEN','FINISHED') ORDER BY createdAt DESC LIMIT 1").get() as { id: string }).id

  const connected = () => !!db.prepare("SELECT 1 FROM profiles WHERE aiMode='subscription' AND aiConsentAt IS NOT NULL").get()

  function statusLine(programId: string, enabled: boolean): string {
    if (!enabled) return connected() ? 'Desligado.' : 'Para ligar, use antes sua conta Claude.'
    if (!connected()) return 'Parado. O professor precisa da conta Claude, e o Read90 está em modo local.'
    if (db.prepare('SELECT 1 FROM meta WHERE key=?').get(SUSPENDED)) return 'Parado até você retomar a conexão com o Claude.'
    const s = lastCompleted(programId)
    const j = s && db.prepare("SELECT status, attemptCount n FROM jobs WHERE type='tutor' AND inputRef=?").get(s.id) as { status: string; n: number } | undefined
    if (s && j?.status === 'running') return `Analisando o treino ${s.ordinal}.`
    if (s && j?.status === 'queued') return `A análise do treino ${s.ordinal} está na fila.`
    if (s && j?.status === 'done') return `Última análise: treino ${s.ordinal}.`
    if (s && j?.status === 'failed') return `A análise do treino ${s.ordinal} falhou. ${j.n < 2 ? 'Haverá mais uma tentativa no próximo treino.' : 'Os treinos seguem com as regras do app.'}`
    return 'Ligado. A análise começa quando você concluir um treino.'
  }

  return {
    buildDossier, priorities,

    /** TodayView.tutorMessage: só o recado do último treino concluído. */
    message(programId: string): string | null {
      const last = own(programId).enabled ? reviews(programId).at(-1) : undefined
      return last && last.ordinal === lastCompleted(programId)?.ordinal ? last.messagePt : null
    },

    /** ProgressView.tutor */
    progress(programId: string): ProgressView['tutor'] {
      const written = reviews(programId).filter((r) => r.weeklyPt)
      const date = db.prepare('SELECT localCompletionDate d FROM sessions WHERE id=?')
      return {
        weeks: written.map((r, i) => ({ firstOrdinal: (written[i - 1]?.ordinal ?? 0) + 1, lastOrdinal: r.ordinal, date: (date.get(r.sessionId) as { d: string }).d, textPt: r.weeklyPt! })).reverse(),
        targets: targets(programId),
      }
    },

    /** SettingsView.tutor, da jornada atual. */
    settings(): SettingsView['tutor'] {
      const id = program()
      const { enabled, consentAt, notes, updatedAt } = own(id)
      return { enabled, consentAt, statusLine: statusLine(id, enabled), notes, notesAt: notes ? updatedAt : null }
    },

    /** Ligar exige a conta Claude em uso e consentimento próprio; sem um deles devolve false e nada muda. Desligar cancela a análise e conserva as notas. */
    configure(input: { enabled: boolean; consent?: boolean }): boolean {
      const id = program()
      const s = own(id)
      const consentAt = input.consent === false ? null : input.consent ? now() : s.consentAt
      if (input.enabled && (!consentAt || !connected())) return false
      tx(db, () => {
        write(id, { ...s, enabled: input.enabled, consentAt })
        if (input.enabled) return
        cancel()
        db.prepare("UPDATE jobs SET status='cancelled', lastErrorCode='cancelled' WHERE type='tutor' AND status IN ('queued','failed')").run()
      })
      return true
    },

    /** Apaga as notas, os recados e o que as prioridades dizem sobre o aluno, e cancela a análise em curso. Ficam as análises da semana e os alvos, estes só para a medição. */
    erase(): void {
      const id = program()
      tx(db, () => {
        cancel()
        db.prepare("UPDATE tutor_settings SET notes='', updatedAt=? WHERE programId=?").run(now(), id)
        for (const r of reviews(id)) {
          const bare = plansOf(r).map((p) => ({ ...p, hypothesisPt: '', strategyPt: '', themePt: '', reasonPt: '' }))
          db.prepare('UPDATE tutor_reviews SET priorities=?, messagePt=NULL WHERE sessionId=?').run(JSON.stringify(bare), r.sessionId)
        }
      })
      ctx.emit({ type: 'today-changed' })
    },

    // ---------- Para a fila ----------
    /** Abre a revisão da sessão concluída; false quando não há o que enviar. */
    begin(sessionId: string): boolean {
      const s = completed(sessionId)
      if (!s || !own(s.programId).enabled) return false
      db.prepare("INSERT OR IGNORE INTO tutor_reviews(id,programId,sessionId,ordinal,promptVersion,status,createdAt) VALUES(?,?,?,?,?,'pending',?)").run(ctx.newId(), s.programId, s.id, s.ordinal, TUTOR_VERSION, now())
      return (db.prepare('SELECT status FROM tutor_reviews WHERE sessionId=?').get(sessionId) as { status: string }).status !== 'ready'
    },
    fail(sessionId: string): void {
      db.prepare("UPDATE tutor_reviews SET status='failed' WHERE sessionId=? AND status='pending'").run(sessionId)
    },
    /** A fila informa como interromper a análise em curso. */
    attach(stop: () => void): void { cancel = stop },
    /** Grava uma vez por sessão. */
    save(sessionId: string, weekly: boolean, plan: TutorPlan): void {
      tx(db, () => {
        const s = completed(sessionId)!
        const { value, rejected } = validate(plan, s, weekly)
        // createdAt passa a ser o instante em que o plano começou a valer.
        const { changes } = db.prepare(`UPDATE tutor_reviews SET status='ready', promptVersion=?, priorities=?, rejected=?, messagePt=?, weeklyPt=?, createdAt=? WHERE sessionId=? AND status<>'ready'`)
          .run(TUTOR_VERSION, JSON.stringify(value.priorities), JSON.stringify(rejected), value.messagePt, value.weeklyPt, now(), sessionId)
        if (changes && value.notes) write(s.programId, { ...own(s.programId), notes: value.notes, updatedAt: now() })
      })
    },
  }
}
