// Planejador diário (§8.1). Reproduzível: mesma entrada, mesmo hash.
import { createHash } from 'node:crypto'
import type { PlanBlock } from '../shared/api.ts'
import { budgetFor, CASE_DAYS, isExam, TASK_DAYS } from './budget.ts'
import type { MasteryState } from './mastery.ts'
import type { CurriculumDay, Modality, Skill, Track } from './types.ts'

export const POLICY_VERSION = 'plan-2.2.0'

export type SkillStatus = {
  skillId: string
  modality: Modality
  state: MasteryState
  /** Falhas nas últimas dez oportunidades. */
  misses: number
  /** Vencimento em ms UTC; null sem cartão. */
  dueAt: number | null
}
export type PlanInput = {
  ordinal: number
  track: Track
  seed: string
  curriculumVersion: string
  now: number
  day: CurriculumDay
  skills: readonly Skill[]
  status: readonly SkillStatus[]
  /** Primeiras oportunidades julgadas recentes: acertos independentes e total. */
  recent: { hit: number; n: number }
  /** Redução semanal de novidade (§11.1): 0 ou 2. */
  noveltyCut?: number
}
export type Plan = {
  focus: { skillId: string; label: string; goal: string; /** domínio nas duas modalidades: variar contexto ou subir uma dimensão */ stretch: boolean }
  secondary: { skillId: string; label: string; why: 'prerequisite' | 'due' | 'errors' }[]
  blocks: PlanBlock[]
  limits: { newTargets: number; transferReserveMinutes: number; familyShare: number; activeMinutes: number; breakMinutes: number }
  reason: string
  hash: string
}

const strong = (s: MasteryState | undefined) => s === 'independent' || s === 'retained'
const REVIEW_MINUTES = 1.5

export function buildPlan(input: PlanInput): Plan {
  const { track, day, skills, status, now, ordinal } = input
  const b = budgetFor(track)
  const byId = new Map(skills.map(s => [s.id, s]))
  const skill = byId.get(day.skillId)
  if (!skill) throw new Error(`Habilidade ausente no currículo: ${day.skillId}`)
  const states = (id: string) => status.filter(s => s.skillId === id && s.state !== 'unseen')
  const due = status.filter(s => s.dueAt !== null && s.dueAt <= now).sort((x, y) => x.dueAt! - y.dueAt! || (x.skillId < y.skillId ? -1 : 1))
  const exam = isExam(track)

  const missing = skill.prerequisites.filter(id => byId.has(id) && !states(id).length)
  const errors = status.filter(s => s.misses >= 2 || s.state === 'review').sort((x, y) => y.misses - x.misses || (x.skillId < y.skillId ? -1 : 1))
  const secondary: Plan['secondary'] = []
  for (const [ids, why] of [[missing, 'prerequisite'], [errors.map(e => e.skillId), 'errors'], [due.map(d => d.skillId), 'due']] as const) {
    for (const id of ids) {
      if (secondary.length < 2 && id !== skill.id && byId.has(id) && !secondary.some(s => s.skillId === id)) secondary.push({ skillId: id, label: byId.get(id)!.label, why })
    }
  }

  let { review, read, write } = b
  if (track === 'normal' || track === 'intensive') {
    const queue = Math.ceil(due.length * REVIEW_MINUTES)
    const wanted = track === 'intensive' ? Math.min(30, queue) : Math.min(review, queue)
    // Sobra vai para leitura e escrita; excesso no intensivo sai em partes iguais, sem tocar a reserva de transferência.
    const spare = review - wanted
    review = wanted
    read += Math.trunc(spare / 2)
    write += spare - Math.trunc(spare / 2)
  }
  const blocks: PlanBlock[] = exam
    ? [{ kind: 'core', title: track === 'diagnostic' ? 'Diagnóstico' : 'Avaliação', minutes: review },
        { kind: 'read', title: 'Leitura e interpretação', minutes: read }, { kind: 'write', title: 'Escrita e correção', minutes: write }]
    : [...(review ? [{ kind: 'review' as const, title: 'Revisão', minutes: review }] : []),
        { kind: 'read', title: 'Leitura e interpretação', minutes: read }, { kind: 'write', title: 'Escrita e correção', minutes: write }]

  const { hit, n } = input.recent
  const base = ordinal === 1 ? 4 : track === 'maintenance' || due.length > 20 ? 0 : n < 5 ? 4 : hit / n >= 0.8 ? 10 : hit / n >= 0.6 ? 7 : 4
  const limits = {
    newTargets: Math.max(0, base - (input.noveltyCut ?? 0)), transferReserveMinutes: exam ? 0 : 10, familyShare: 0.4,
    activeMinutes: b.active, breakMinutes: b.pause,
  }
  const stretch = (['READ', 'WRITE'] as const).every(m => strong(status.find(s => s.skillId === skill.id && s.modality === m)?.state))
  const focus = { skillId: skill.id, label: skill.label, goal: day.goal, stretch }

  const lines = [
    exam ? `O dia ${ordinal} mede o que você já faz sem ajuda${TASK_DAYS.includes(ordinal) ? ', com doze questões, quatro situações e uma resposta a um texto maior' : CASE_DAYS.includes(ordinal) ? ', com doze questões e quatro situações' : ', com doze questões'}.` : `O objetivo do dia ${ordinal} é: ${day.goal.replace(/\.$/, '')}.`,
    due.length ? `${due.length} ${due.length === 1 ? 'revisão venceu' : 'revisões venceram'}.` : '',
    n ? `Nas últimas ${n} oportunidades, você acertou ${hit} sem ajuda.` : '',
    !exam && missing.length ? `Antes, uma explicação curta de ${missing.slice(0, 2).map(id => byId.get(id)!.label).join(' e ')}.` : '',
    !exam && stretch ? 'Você já mostrou domínio em leitura e escrita; hoje muda o contexto.' : '',
  ]
  const plan = { focus, secondary, blocks, limits, reason: lines.filter(Boolean).join(' ') }
  const hash = createHash('sha256').update(JSON.stringify([POLICY_VERSION, input.seed, input.curriculumVersion, ordinal, track, plan])).digest('hex').slice(0, 32)
  return { ...plan, hash }
}
