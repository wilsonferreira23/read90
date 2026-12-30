// Tempo ativo (§4.3): relógio monotônico, checkpoint, foco, suspensão e ociosidade.
import { DAILY_CAP } from '../../domain/budget.ts'
import type { Adaptive } from '../ports.ts'
import { iso, MIN, type Presentation, type Session, type Store } from './store.ts'

export const IDLE_MS = 3 * MIN
const IDLE_GRACE_MS = 30_000
/** Sem checkpoint por mais que isso, o Mac dormiu ou travou: não é estudo. */
const GAP_MS = 30_000

type Live = { sessionId: string; last: number; activity: number; activeAtActivity: number; idleAt: number | null; hiddenAt: number | null }
type Segment = { id: string; seq: number; presentationId: string | null; type: string; localDate: string; activeMs: number }

export function createTimer(st: Store, adaptive: Adaptive) {
  const { ctx } = st
  let live: Live | null = null
  const mono = () => ctx.clock.mono()

  const counts = (s: Session) => s.status === 'ACTIVE' && s.state.screen !== 'waiting' && live?.hiddenAt == null

  function closeSegment(s: Session): void {
    const g = st.get<Segment>('SELECT * FROM activity_segments WHERE sessionId=? AND endedAt IS NULL ORDER BY seq DESC LIMIT 1', s.id)
    if (!g) return
    st.run('UPDATE activity_segments SET endedAt=? WHERE id=?', iso(st.now()), g.id)
    const assignmentId = g.presentationId ? st.presentation(g.presentationId)?.assignmentId : null
    if (assignmentId && g.activeMs > 0) {
      adaptive.addCost({ segmentId: g.id, assignmentId, activeMs: g.activeMs, category: g.type as 'practice' | 'attempt' | 'correction' | 'probe' })
    }
  }

  function segmentType(s: Session, p: Presentation | undefined): string {
    if (s.state.screen === 'feedback') return 'correction'
    if (s.state.exposing) return 'practice'
    return p?.slot === 'probe' || p?.slot === 'probe30' ? 'probe' : 'attempt'
  }

  function credit(s: Session, delta: number): void {
    const date = st.today(s)
    const ms = Math.min(Math.round(delta), Math.max(0, DAILY_CAP * MIN - st.activeOn(s.programId, date)))
    if (ms <= 0) return
    const pid = s.state.pid
    const type = segmentType(s, pid ? st.presentation(pid) : undefined)
    let g = st.get<Segment>('SELECT * FROM activity_segments WHERE sessionId=? AND endedAt IS NULL ORDER BY seq DESC LIMIT 1', s.id)
    if (!g || g.presentationId !== pid || g.type !== type || g.localDate !== date) {
      closeSegment(s)
      const seq = st.get<{ n: number }>('SELECT COALESCE(MAX(seq),0)+1 n FROM activity_segments WHERE sessionId=?', s.id)!.n
      g = { id: ctx.newId(), seq, presentationId: pid, type, localDate: date, activeMs: 0 }
      st.insert('activity_segments', { id: g.id, sessionId: s.id, seq, presentationId: pid, type, startedAt: iso(st.now() - ms), localDate: date, activeMs: 0 })
    }
    st.run('UPDATE activity_segments SET activeMs=activeMs+? WHERE id=?', ms, g.id)
    if (pid) st.run('UPDATE presentations SET activeMs=activeMs+? WHERE id=?', ms, pid)
    s.activeMs += ms
  }

  /** Devolve o tempo sem atividade confirmada. */
  function rollback(s: Session, amount: number): void {
    let left = Math.min(amount, s.activeMs)
    s.activeMs -= left
    if (s.state.pid) st.run('UPDATE presentations SET activeMs=MAX(0,activeMs-?) WHERE id=?', left, s.state.pid)
    for (const g of st.all<Segment>('SELECT * FROM activity_segments WHERE sessionId=? ORDER BY seq DESC', s.id)) {
      if (left <= 0) break
      const cut = Math.min(left, g.activeMs)
      st.run('UPDATE activity_segments SET activeMs=activeMs-? WHERE id=?', cut, g.id)
      left -= cut
    }
  }

  return {
    /** Desfaz o estado em memória se a transação falhar. */
    snapshot: () => { const copy = live && { ...live }; return () => { live = copy } },
    stop() { live = null },
    closeSegment,
    /** Credita o tempo desde a última leitura. Devolve false se houve um buraco (sono ou travamento). */
    flush(s: Session): boolean {
      const now = mono()
      if (live?.sessionId !== s.id) {
        live = { sessionId: s.id, last: now, activity: now, activeAtActivity: s.activeMs, idleAt: null, hiddenAt: null }
        return true
      }
      const delta = now - live.last
      live.last = now
      if (delta <= 0 || !counts(s)) return true
      if (delta > GAP_MS) return false
      credit(s, delta)
      return true
    },
    /** Interação confirmada do aluno. Com keepHidden, só reinicia a contagem de ociosidade (parecer que chegou). */
    touch(s: Session, keepHidden = false): void {
      if (live?.sessionId !== s.id) return
      live.activity = mono()
      live.activeAtActivity = s.activeMs
      live.idleAt = null
      if (!keepHidden) live.hiddenAt = null
    },
    hide(): void { if (live) live.hiddenAt ??= mono() },
    awayMs: () => live?.hiddenAt == null ? 0 : mono() - live.hiddenAt,
    /** 'ask' = perguntar se ainda está lendo; 'pause' = ignorou a pergunta, tempo devolvido. */
    idle(s: Session): 'ask' | 'pause' | null {
      if (!live || live.sessionId !== s.id || !counts(s)) return null
      const now = mono()
      if (live.idleAt === null) {
        if (now - live.activity < IDLE_MS) return null
        live.idleAt = now
        return 'ask'
      }
      if (now - live.idleAt < IDLE_GRACE_MS) return null
      rollback(s, s.activeMs - live.activeAtActivity)
      return 'pause'
    },
  }
}
export type Timer = ReturnType<typeof createTimer>
