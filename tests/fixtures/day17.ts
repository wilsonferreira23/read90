// Estado da tela de referência: 16 treinos concluídos pelo caminho real, dia 17 por iniciar. Só para testes; nada em src/ importa este arquivo.
import type { PublicItem, TodayView } from '../../src/shared/api.ts'
import type { VocabStore } from '../../src/domain/types.ts'
import { type Rig, rig } from './app.ts'
import { type Answer, day, must, right, tomorrow } from './student.ts'

const DUE = 10

/** `answer` troca a resposta certa do aluno perfeito; devolver undefined a mantém. */
export async function day17(vocab: VocabStore | null = null, o: { ai?: boolean; answer?: (r: Rig, i: PublicItem) => Answer | undefined } = {}): Promise<{ rig: Rig; today: TodayView }> {
  const r = rig({ vocab, ai: o.ai })
  const answer = (i: PublicItem) => o.answer?.(r, i) ?? { text: right(r.app, i) }
  for (let i = 0; i < 16; i++) {
    const v = await day(r.app, r.clock, { answer })
    if (v.screen.type !== 'summary') throw new Error(`dia ${i + 1} parou em ${v.screen.type}`)
    tomorrow(r.clock)
  }
  // Único ajuste artificial: dez vencimentos dão os 15 minutos de revisão da referência; o aluno perfeito teria outra fila.
  const { db } = r.app.ctx
  const now = r.clock.now(), at = (ms: number) => new Date(now + ms).toISOString()
  const cards = db.prepare('SELECT rowid id FROM cards ORDER BY dueAt, skillId, modality').all() as { id: number }[]
  for (const [i, c] of cards.entries()) db.prepare('UPDATE cards SET dueAt=? WHERE rowid=?').run(at(i < DUE ? -3_600_000 : 86_400_000), c.id)
  return { rig: r, today: must(r.app.engine.getToday()) }
}
