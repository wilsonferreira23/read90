// Aluno sintético: percorre a sessão só pelos comandos públicos. Lê o gabarito no banco, como nenhum código de produção faz.
import { setImmediate as turn } from 'node:timers/promises'
import type { PublicItem, PublicWord, Result, SessionView } from '../../src/shared/api.ts'
import type { Item } from '../../src/domain/types.ts'
import type { App } from '../../src/main/ports.ts'
import type { SessionEngine } from '../../src/main/session/engine.ts'
import { vocabOf } from './app.ts'
import { type FakeClock, spend } from './clock.ts'
import { WRONG } from './provider.ts'

export function must<T>(r: Result<T>): T {
  if (!r.ok) throw new Error(`${r.errorCode}: ${r.message}`)
  return r.data
}
let n = 0
export const cmd = (v: SessionView) => ({ commandId: `c${++n}`, sessionId: v.sessionId, expectedRevision: v.revision })

export const itemIn = (app: App, presentationId: string): Item =>
  (JSON.parse((app.ctx.db.prepare('SELECT content FROM presentations WHERE id=?').get(presentationId) as { content: string }).content) as { item: Item }).item
export const right = (app: App, i: PublicItem) => itemIn(app, i.presentationId).private.examples[0]!
export const wrong = (_app: App, i: PublicItem) => i.responseLocale === 'en-US' ? `She ${WRONG} the wrong thing` : `${WRONG} outra coisa`

export const wordKey = (app: App, w: PublicWord) => { const x = vocabOf(app).word(w.wordId)!; return w.step === 'recall' ? x.recallForm : x.meaningPt }

export type Answer = { text: string; unknown?: boolean; pasted?: boolean; hesitated?: boolean }
export const submit = (app: App, v: SessionView, a: Answer) => {
  if (v.screen.type !== 'item') throw new Error(`tela ${v.screen.type}`)
  return app.engine.submitAnswer({ ...cmd(v), submissionId: `s${++n}`, presentationId: v.screen.item.presentationId, unknown: false, pasted: false, hesitated: false, ...a })
}

export type Play = {
  answer?: (i: PublicItem, v: SessionView) => Answer
  /** Segundos por resposta. */
  seconds?: (i: PublicItem) => number
  /** Para antes de agir quando devolver true. */
  until?: (v: SessionView) => boolean
  onView?: (v: SessionView) => void
  defer?: boolean
}

/** Um passo. Devolve a tela confirmada depois dele. */
export async function step(app: App, clock: FakeClock, v: SessionView, o: Play = {}): Promise<SessionView> {
  const s = v.screen
  const fresh = () => must(app.engine.getSession({ sessionId: v.sessionId }))
  switch (s.type) {
    case 'item': {
      const { item } = s
      if (item.mode === 'exposure') { spend(app, clock, 20_000, v.sessionId); return must(app.engine.nextItem(cmd(fresh()))) }
      if (item.timedReading && !item.passageHidden) {
        spend(app, clock, 30_000, v.sessionId)
        v = fresh()
        if (v.screen.type !== 'item') return v
        const r = app.engine.finishReading({ ...cmd(v), presentationId: item.presentationId })
        v = must(r)
      } else {
        spend(app, clock, 1000 * (o.seconds?.(item) ?? 60), v.sessionId)
        v = fresh()
      }
      if (v.screen.type !== 'item') return v
      return must(submit(app, v, o.answer?.(v.screen.item, v) ?? { text: right(app, v.screen.item) }))
    }
    case 'words': {
      spend(app, clock, 8000, v.sessionId)
      v = fresh()
      if (v.screen.type !== 'words') return v
      const { word } = v.screen
      return must(word.feedback ? app.engine.nextItem(cmd(v)) : (app.engine as SessionEngine).answerWord({ ...cmd(v), wordId: word.wordId, text: word.step === 'present' ? '' : wordKey(app, word), unknown: false }))
    }
    case 'game': {
      spend(app, clock, 120_000, v.sessionId)
      v = fresh()
      return v.screen.type === 'game' ? must((app.engine as SessionEngine).endGame({ ...cmd(v), gameId: v.screen.game.gameId, solved: 3, misses: 0, skipped: false })) : v
    }
    case 'feedback': spend(app, clock, 15_000, v.sessionId); v = fresh(); return v.screen.type === 'feedback' ? must(app.engine.nextItem(cmd(v))) : v
    case 'waiting': {
      for (let i = 0; i < 50 && !o.defer; i++) {
        await turn()
        const w = fresh()
        if (w.screen.type !== 'waiting') return w
      }
      return must(app.engine.deferGrade({ ...cmd(v), presentationId: s.item.presentationId }))
    }
    case 'break': clock.advance(5 * 60_000); return must(app.engine.resume(cmd(v)))
    case 'idle-check': return must(app.engine.confirmActivity(cmd(v)))
    case 'fatigue-check': return must(app.engine.answerFatigue({ ...cmd(v), cause: 'skip' }))
    case 'group-unknown': return must(app.engine.answerGroupUnknown({ ...cmd(v), accept: true }))
    case 'paused': case 'summary': return v
  }
}

/** Joga até encerrar, pausar ou `until`. */
export async function play(app: App, clock: FakeClock, v: SessionView, o: Play = {}): Promise<SessionView> {
  for (let i = 0; i < 2000; i++) {
    o.onView?.(v)
    if (v.screen.type === 'summary' || v.screen.type === 'paused' || o.until?.(v)) return v
    v = await step(app, clock, v, o)
    // O trabalho em segundo plano anda enquanto o aluno lê.
    for (let k = 0; k < 4; k++) await turn()
  }
  throw new Error('laço sem saída')
}
export const begin = (app: App, short = false) => {
  const t = must(app.engine.getToday())
  return must(app.engine.startOrResume({ programId: t.programId, ordinal: t.ordinal, short }))
}
/** Um dia inteiro, do clique ao resumo. */
export async function day(app: App, clock: FakeClock, o: Play = {}): Promise<SessionView> { return play(app, clock, begin(app), o) }
/** Avança para as 9h da data civil seguinte (America/Sao_Paulo, UTC−3). */
export function tomorrow(clock: FakeClock, days = 1): void {
  const local = new Date(clock.now() - 3 * 3_600_000)
  local.setUTCDate(local.getUTCDate() + days)
  clock.set(local.toISOString().slice(0, 10) + 'T09:00:00-03:00')
}
