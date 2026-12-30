// Jornada, plano do dia e a tela Hoje (§§2.1–2.2, 4.1, 8.1).
import { budgetFor, CASE_DAYS, DAILY_CAP, isExam, TASK_DAYS, trackFor } from '../../domain/budget.ts'
import { addDays, daysBetween, localDate } from '../../domain/calendar.ts'
import { buildPlan, type Plan, POLICY_VERSION } from '../../domain/plan.ts'
import type { PlanBlock, TodayView } from '../../shared/api.ts'
import type { Track } from '../../domain/types.ts'
import type { Tutor } from '../../ai/tutor.ts'
import type { AiService } from '../ports.ts'
import type { Grades } from './grades.ts'
import { noveltyCut } from './novelty.ts'
import type { Reading } from './reading.ts'
import type { Words } from './words.ts'
import type { Summaries } from './summary.ts'
import { Fail, iso, MIN, practiceBlocks, type Program, sha, type Session, type Store, wordsInside } from './store.ts'

export const FOLLOWUP_DAYS = 30

export function duration(minutes: number): string {
  const h = Math.floor(minutes / 60), m = minutes % 60
  return h ? `${h}h${m ? String(m).padStart(2, '0') : ''}` : `${m} min`
}

/** Frase aprovada na referência visual; os demais dias usam o objetivo do currículo. */
const FOCUS: Record<string, string> = { 'past.go.went': 'praticar verbos no passado' }

/** Palavras em Hoje: junto da revisão no treino regular; em dia de prova, depois da última parte que vem antes delas. */
function withWords(blocks: PlanBlock[], minutes: number, track: Track): PlanBlock[] {
  if (!minutes) return blocks
  const review = blocks.find(b => b.kind === 'review')
  if (review) return blocks.map(b => b === review ? { ...b, title: 'Palavras e revisão', minutes: b.minutes + minutes } : b)
  const at = track === 'milestone' || track === 'final' ? blocks.length : Number(isExam(track))
  return blocks.toSpliced(at, 0, { kind: 'review', title: 'Palavras', minutes })
}

export function createToday(st: Store, grades: Grades, summaries: Summaries, ai: AiService, reading: Reading, words: Words, tutor?: Pick<Tutor, 'message'>) {
  const { ctx } = st

  function createProgram(profileId: string): void {
    const seed = sha([ctx.random()]).slice(0, 16)
    st.insert('programs', { id: ctx.newId(), profileId, status: 'OPEN', seed, curriculumVersion: ctx.content.version, policyVersion: POLICY_VERSION, createdAt: iso(st.now()) })
  }

  /** Sessões regulares seguidas, sem corte e sem relato de cansaço. Dias de prova não quebram nem somam. */
  function streak(programId: string): number {
    let n = 0
    for (const r of st.all<{ stopReason: string; state: string }>(
      "SELECT stopReason, state FROM sessions WHERE programId=? AND kind='day' AND status='COMPLETED' AND track IN ('normal','intensive') ORDER BY ordinal DESC LIMIT 2", programId)) {
      const { fatigue, did } = JSON.parse(r.state) as Session['state']
      if (r.stopReason === 'reduced' || r.stopReason === 'exhausted' || fatigue.confirmed || !did.READ || !did.WRITE) break
      n++
    }
    return n
  }

  function plan(p: Program, ordinal: number): { plan: Plan; track: Track; seed: string; cut: number } {
    const day = ctx.content.curriculum[ordinal - 1]
    if (!day) throw new Fail('CONTENT_MISSING', 'O conteúdo deste dia não foi encontrado. Seu progresso está salvo.', true)
    const track = trackFor(ordinal, streak(p.id))
    const seed = sha([p.seed, ordinal]).slice(0, 16)
    const recent = st.firstTries(p.id).filter(e => e.usage === 'practice' && !e.guided && e.outcome !== 'pending' && e.outcome !== 'invalid').slice(-20)
    const cut = noveltyCut(st, p.id)
    const built = buildPlan({
      noveltyCut: cut,
      ordinal, track, seed, curriculumVersion: p.curriculumVersion, now: st.now(), day, skills: ctx.content.skills, status: st.skillStatus(p.id),
      recent: { hit: recent.filter(e => e.outcome === 'pass').length, n: recent.length },
    })
    return { plan: built, track, seed, cut }
  }

  /** Só o relógio atrasado fecha o dia: o próximo treino pode ser feito na mesma data. */
  function closedOn(p: Program, today: string): { closed: boolean; clockBack: boolean } {
    const last = st.lastCompletion(p.id)
    const visit = st.get<{ d: string | null }>("SELECT MAX(startLocalDate) d FROM sessions WHERE programId=? AND kind='maintenance'", p.id)!.d
    const latest = [last, visit].filter(d => d !== null).sort().at(-1)
    const back = latest !== undefined && today < latest
    return { closed: back, clockBack: back }
  }

  function followup(p: Program): { availableOn: string | null; open: boolean } {
    if (p.status !== 'FINISHED' || !p.finishedAt) return { availableOn: null, open: false }
    const availableOn = addDays(st.lastCompletion(p.id)!, FOLLOWUP_DAYS)
    return { availableOn, open: daysBetween(availableOn, localDate(st.now(), st.profile()!.timezone)) >= 0 }
  }

  return {
    plan, closedOn, followup, createProgram,
    ensureProgram(): void {
      let profile = st.profile()
      if (!profile) {
        st.insert('profiles', { id: ctx.newId(), createdAt: iso(st.now()), newsTopics: '["brazil","politics","tech","ai","travel","curiosities"]' })
        profile = st.profile()!
      }
      if (!st.program()) createProgram(profile.id)
    },
    view(): TodayView {
      const profile = st.profile()!, p = st.program()!
      const today = localDate(st.now(), profile.timezone)
      const completed = st.completed(p.id)
      const open = st.openSession(p.id)
      const day = open?.kind === 'day' || open?.kind === 'maintenance' ? open : null
      const { closed, clockBack } = closedOn(p, today)
      const ordinal = Math.min(90, day?.ordinal ?? completed + 1)
      const blocked = !!day && day.state.blockedDate !== null && localDate(st.now(), day.timezone) <= day.state.blockedDate
      const state: TodayView['state'] = p.status === 'FINISHED' ? 'finished' : blocked ? 'closed' : day ? 'resume' : closed ? 'closed' : completed === 0 ? 'first' : 'planned'
      const built = day?.planId
        ? (() => {
            const r = st.get<{ blocks: string; adaptationReason: string }>('SELECT blocks, adaptationReason FROM plans WHERE id=?', day.planId)!
            return { track: day.track, blocks: JSON.parse(r.blocks) as TodayView['blocks'], reason: r.adaptationReason }
          })()
        : (() => { const x = plan(p, ordinal); return { track: x.track, blocks: x.plan.blocks, reason: x.plan.reason } })()
      const b = budgetFor(built.track)
      const extra = Math.ceil((open?.kind === 'maintenance' || p.status === 'FINISHED' ? 0 : day ? day.state.wordsMs ?? 0 : words.estimate(p.id, ordinal, b.active * MIN, false)) / MIN)
      const active = b.active + (wordsInside(built.track) ? 0 : extra)
      const first = p.startedAt ? localDate(Date.parse(p.startedAt), profile.timezone) : null
      const pendingCount = grades.pendingAll(p.id)
      const last = st.get<{ id: string }>("SELECT id FROM sessions WHERE programId=? AND status='COMPLETED' ORDER BY completedAt DESC LIMIT 1", p.id)
      const exam = isExam(built.track)
      const goal = ctx.content.curriculum[ordinal - 1]!
      const maintenance = open?.kind === 'maintenance'
      const remaining = day ? Math.max(0, Math.ceil((day.budgetMs - day.activeMs) / MIN)) : null
      const focus = FOCUS[goal.skillId] ?? goal.goal.charAt(0).toLowerCase() + goal.goal.slice(1).replace(/\.$/, '')
      return {
        state, programId: p.id, profileName: profile.name, ordinal, completed, calendarDays: first ? Math.max(1, daysBetween(first, today) + 1) : 0, track: built.track,
        title: ordinal === 1 && state !== 'closed' ? 'Seu ponto de partida' : state === 'finished' ? 'Programa concluído' : state === 'closed' ? `Por hoje é só, ${profile.name}.` : exam ? 'Avaliação de hoje' : 'Treino de hoje',
        focusLine: state === 'finished' ? 'Os 90 treinos foram concluídos. Seu relatório está em Evolução.'
          : state === 'closed' ? (day ? `O treino ${ordinal} continua a partir de amanhã.` : `O treino ${ordinal} abre em outra data.`)
          : ordinal === 1 ? 'Vamos descobrir o que você já lê e escreve sem ajuda.'
          : exam ? `Hoje você vai fazer doze questões${TASK_DAYS.includes(ordinal) ? ', quatro situações práticas e uma resposta a um texto maior' : CASE_DAYS.includes(ordinal) ? ' e quatro situações práticas' : ''}, sem ajuda.` : `Hoje você vai ${focus}.`,
        reason: built.reason, blocks: withWords(practiceBlocks(built.blocks, built.track, extra), extra, built.track), activeMinutes: active, breakMinutes: b.pause, durationLabel: `${duration(active + b.pause)} com pausas`,
        ctaLabel: state === 'finished' ? 'Ver evolução' : state === 'closed' ? 'Ver resumo' : maintenance ? `Retomar revisão · ${remaining} min restantes`
          : state === 'resume' ? (remaining ? `Retomar dia ${ordinal} · ${remaining} min restantes` : `Retomar dia ${ordinal} · falta concluir`)
          : ordinal === 1 ? 'Começar diagnóstico' : exam ? 'Começar avaliação' : 'Iniciar treino',
        remainingMinutes: remaining, pendingCount,
        notice: clockBack ? 'A data do Mac está antes do seu último treino. Confira o relógio ou o fuso em Preferências.'
          : !ai.canGrade() ? 'Modo local · correções de texto aguardando conexão' : pendingCount ? `${pendingCount} ${pendingCount === 1 ? 'correção em andamento' : 'correções em andamento'}` : null,
        canMaintain: state === 'planned' && st.activeOn(p.id, today) + budgetFor('maintenance').active * MIN <= DAILY_CAP * MIN,
        lastSummary: last ? summaries.read(last.id) : null, tutorMessage: tutor?.message(p.id) ?? null, extraReading: reading.today(p.id), recoveryMessage: null,
      }
    },
  }
}
export type Today = ReturnType<typeof createToday>
