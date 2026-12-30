// Corte semanal de novidade (§11.1): duas coortes maduras com menos da metade de transferências recuperadas.
import { delayedYield, type YieldPair } from '../../domain/metrics.ts'
import type { Modality } from '../../domain/types.ts'
import { DAY, type Store } from './store.ts'

const CUT = 2

/** Vagas de alvo novo a retirar nesta semana: 2 com o sinal; cada coorte seguinte sem ele devolve uma. */
export function noveltyCut(st: Store, programId: string): number {
  const now = st.now()
  const tries = st.firstTries(programId).filter(e => e.usage === 'practice' && e.aboutSkill && !e.guided && e.outcome !== 'invalid')
  return Math.max(...(['READ', 'WRITE'] as Modality[]).map(modality => {
    const own = tries.filter(e => e.modality === modality)
    const weeks = Map.groupBy(own.filter(e => e.ordinal !== null && (e.outcome === 'miss' || e.outcome === 'assisted')), e => Math.floor((e.ordinal! - 1) / 7))
    let cut = 0, low = false
    for (const [, week] of [...weeks].sort(([a], [b]) => a - b)) {
      const first = [...Map.groupBy(week, e => e.skillId).values()].map(xs => xs[0]!)
      if (Math.max(...first.map(e => Date.parse(e.at))) + 14 * DAY > now) continue
      const y = delayedYield(first.map((e): YieldPair => {
        const gap = (x: { at: string }) => (Date.parse(x.at) - Date.parse(e.at)) / DAY
        const after = own.find(x => x.skillId === e.skillId && x.familyId !== e.familyId && gap(x) >= 7 && gap(x) <= 14)
        return { id: e.skillId, initial: e.outcome, after: after?.outcome ?? null, days: after ? gap(after) : 0, sameFamily: false, minutes: 0 }
      }))
      // Coorte pequena ou com pouca cobertura não prova nem desmente.
      if (y.observed < 10 || (y.coverage ?? 0) < 0.8) continue
      const signal = y.passed / y.observed < 0.5
      if (signal && low) cut = CUT
      else if (!signal) cut = Math.max(0, cut - 1)
      low = signal
    }
    return cut
  }))
}
