// Mesmos nomes de referencia/motor.ts, resolvidos para o domínio do aplicativo. Usado por use-app-domain.ts.
import { budgetFor } from '../../src/domain/budget.ts'
import type { Track } from '../../src/domain/types.ts'
import { EFFORT, MODEL } from '../../src/ai/args.ts'

export { finish } from '../../src/domain/budget.ts'
export { choose, diagnose } from '../../src/domain/select.ts'
export { mastery as retained } from '../../src/domain/mastery.ts'
export { delayedYield, summarize } from '../../src/domain/metrics.ts'
export const plans = Object.fromEntries((['maintenance', 'normal', 'intensive', 'diagnostic', 'intermediate', 'milestone', 'final'] as Track[])
  .map(t => { const b = budgetFor(t); return [t, [b.review, b.read, b.write, b.pause]] }))
// Os argumentos completos são testados em tests/ai; aqui só modelo e esforço vigentes.
export const inferenceArgs = ['-p', '--model', MODEL, '--effort', EFFORT]
