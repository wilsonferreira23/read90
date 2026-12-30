// Seleção a cada resposta (§8.2), dificuldade e diagnóstico (§8.3). Ordem de decisões auditável, sem pesos.
import type { ItemKind, Modality } from './types.ts'

export type Slot = 'review' | 'transfer' | 'repair' | 'core' | 'new'
export type Candidate = {
  id: string
  /** Só 'practice' é elegível; prova e reserva existem no tipo para serem recusadas. */
  source: 'practice' | 'assessment' | 'holdout'
  slot: Slot
  mode: Modality
  /** Versão ativa, idioma e resposta privada válidos, pré-requisito atendido, sem repetição literal. */
  ready: boolean
  /** Custo mediano do tipo, em segundos. */
  seconds: number
  /** Vencimento em ms UTC. Itens sem prazo no mesmo ciclo usam o mesmo instante. */
  due: number
  lastSeen: number
  /** Falhas nas últimas dez oportunidades. */
  misses: number
  family: string
  skill: string
  /** Formato, para variar depois de três iguais. */
  kind?: ItemKind
}
export type ChooseContext = { now: number; left: number; mode: Modality; slot: Slot; previous: string; focus: string }

/** Paridade com `choose` de referencia/motor.ts: uma classe, já respeitando cotas. */
export function choose<T extends Candidate>(xs: readonly T[], c: ChooseContext, tieBreak: (x: T) => number = () => 0): T | null {
  return xs.filter(x => x.slot === c.slot && !exclusion(x, c))
    .sort((a, b) => a.due - b.due || Number(b.skill === c.focus) - Number(a.skill === c.focus)
      || b.misses - a.misses || a.lastSeen - b.lastSeen || tieBreak(a) - tieBreak(b) || (a.id < b.id ? -1 : a.id === b.id ? 0 : 1))[0] ?? null
}

function exclusion(x: Candidate, c: Omit<ChooseContext, 'slot'>): string | null {
  if (x.source !== 'practice') return 'material reservado'
  if (!x.ready) return 'indisponível, repetido ou sem pré-requisito'
  if (x.mode !== c.mode) return 'outra modalidade'
  if (!(x.seconds > 0) || x.seconds > c.left) return 'não cabe no saldo'
  if (x.due > c.now) return 'ainda não venceu'
  if (x.family === c.previous) return 'família consecutiva'
  return null
}

export type NextContext = {
  now: number
  /** Saldo em segundos. */
  left: number
  mode: Modality
  /** 'review' usa só cartões vencidos; 'training' percorre o ciclo de quatro vagas. */
  block: 'review' | 'training'
  /** Atividades já servidas nesta modalidade dentro do treino. */
  cycle: number
  /** Família da atividade anterior; '' no começo. */
  previous: string
  focus: string
  recentKinds?: readonly ItemKind[]
  /** Famílias que já ocuparam 40% do bloco. */
  cappedFamilies?: readonly string[]
  /** Tempo curto: a transferência ainda não feita passa à frente. */
  urgentTransfer?: boolean
  /** false quando o plano não admite mais alvos novos. */
  allowNew?: boolean
  /** Sinal BKT; só desempata itens já elegíveis. */
  signal?: (skill: string) => 'unknown' | 'repair' | 'ordinary' | 'probe'
}
export type Choice<T> = { item: T; slot: Slot; reason: string; exception: string | null; excluded: { id: string; why: string }[] }

const cycleSlots: Slot[] = ['repair', 'core', 'transfer', 'new']
const fallback: Slot[] = ['transfer', 'repair', 'core', 'new']
const slotLabel: Record<Slot, string> = {
  review: 'revisão vencida', transfer: 'transferência vencida', repair: 'reparo de erro recente', core: 'prática do foco', new: 'alvo novo',
}

/** null = nenhum candidato elegível; quem chama busca material extra e registra a falta. */
export function chooseNext<T extends Candidate>(candidates: readonly T[], ctx: NextContext): Choice<T> | null {
  const excluded = candidates.flatMap(x => {
    const why = exclusion(x, ctx)
    return why ? [{ id: x.id, why }] : []
  })
  const wanted = cycleSlots[ctx.cycle % 4]!
  const order: Slot[] = ctx.block === 'review' ? ['review']
    : [...new Set<Slot>([...(ctx.urgentTransfer ? ['transfer' as const] : []), wanted, ...fallback])]
  const slots = order.filter(s => s !== 'new' || ctx.allowNew !== false)
  const last = ctx.recentKinds?.slice(-3) ?? []
  const tiredKind = last.length === 3 && last.every(k => k === last[0]) ? last[0] : undefined
  const varied = candidates.filter(x => !(tiredKind && x.kind === tiredKind) && !ctx.cappedFamilies?.includes(x.family))
  const rank = (slot: Slot) => (x: T) => {
    const s = ctx.signal?.(x.skill)
    return s === 'repair' ? 0 : s === 'probe' && slot === 'transfer' ? 0 : 1
  }
  for (const [pool, exception] of [[varied, null], [candidates, 'Sem alternativa de formato ou família dentro do limite.']] as const) {
    for (const slot of slots) {
      const item = choose(pool, { ...ctx, slot }, rank(slot))
      if (!item) continue
      const why = ctx.block === 'training' && slot !== wanted
        ? (ctx.urgentTransfer && slot === 'transfer' ? '; saldo curto, transferência primeiro' : `; vaga de ${slotLabel[wanted]} vazia`) : ''
      const focus = item.skill === ctx.focus ? ', no foco do dia' : ''
      const misses = item.misses ? `, ${item.misses} ${item.misses === 1 ? 'falha recente' : 'falhas recentes'}` : ''
      return { item, slot, exception, excluded, reason: slotLabel[slot] + focus + misses + why }
    }
  }
  return null
}

export type Opportunity = { /** sucesso independente */ pass: boolean; transfer: boolean }

/**
 * `recent`: oportunidades julgadas comparáveis (mesma modalidade e faixa), da mais antiga à mais nova.
 * `sinceChange`: quantas ocorreram depois do último ajuste.
 */
export function nextDifficulty(current: number, recent: readonly Opportunity[], sinceChange = Infinity): number {
  const last = recent.slice(-8)
  if (last.length < 8 || sinceChange < 4) return current
  const hits = last.filter(x => x.pass).length
  if (hits >= 7 && last.some(x => x.pass && x.transfer)) return Math.min(5, current + 1)
  if (hits <= 4) return Math.max(1, current - 1)
  return current
}

export type Probe = {
  error: 'auxiliary' | 'meaning' | 'time' | 'other'
  /** Ocorrências da mesma classe em apresentações diferentes. */
  count: number
  /** null = ainda não testado. */
  recognized: boolean | null
  controlled: boolean | null
  newContext: boolean | null
}
export type Diagnosis = 'probe' | 'contrast_meaning' | 'teach_base_form' | 'teach_structure' | 'delayed_check' | 'vary_context'

export function diagnose(p: Probe): Diagnosis {
  if (p.count < 2 || p.recognized === null) return 'probe'
  if (!p.recognized) return 'contrast_meaning'
  if (p.controlled === null) return 'probe'
  if (!p.controlled) return p.error === 'auxiliary' ? 'teach_base_form' : 'teach_structure'
  if (p.newContext === null) return 'probe'
  return p.newContext ? 'delayed_check' : 'vary_context'
}
