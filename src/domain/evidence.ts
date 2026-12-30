// Quando uma resposta diz algo sobre a habilidade (docs/DECISOES.md). Tema do dia, pergunta e forma opcional são coisas separadas.
import type { Evidence, Outcome } from './types.ts'

/** shortcut: valor novo refaz só o que perde crédito, e a classe gravada na apresentação vale mais que a tabela; para devolver crédito ao histórico, a rotina precisa olhar também o que está em 0. */
export const EVIDENCE_RULE = 'evidence-1'

/** A forma opcional só soma: ausente, ou em texto que não passou, não é erro da habilidade. */
export const aboutSkill = (kind: Evidence, outcome: Outcome, targetObserved: boolean | null): boolean =>
  kind === 'specific' || (kind === 'optional' && outcome === 'pass' && targetObserved === true)
