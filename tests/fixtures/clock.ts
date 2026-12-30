import type { Clock } from '../../src/domain/types.ts'

/** Relógio falso. `sleep` move só o calendário, como o Mac em repouso. */
export type FakeClock = Clock & { advance(ms: number): void; sleep(ms: number): void; set(iso: string): void }
export function fakeClock(start = '2026-01-05T09:00:00-03:00'): FakeClock {
  let now = Date.parse(start), mono = 1000
  return {
    now: () => now, mono: () => mono,
    advance(ms) { now += ms; mono += ms },
    sleep(ms) { now += ms },
    set(iso) { now = Date.parse(iso) },
  }
}

/** Sorteio reproduzível (mulberry32). */
export function seeded(seed = 1): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Passa tempo ativo com checkpoint a cada 5 s; com `present`, há sinal de atividade a cada minuto. */
export function spend(app: { engine: { tick(): void; heartbeat(i: { sessionId: string }): unknown } }, clock: FakeClock, ms: number, sessionId: string, present = true): void {
  let since = 0
  for (let left = ms; left > 0; left -= 5000) {
    const step = Math.min(5000, left)
    clock.advance(step)
    since += step
    if (present && since >= 60_000) { app.engine.heartbeat({ sessionId }); since = 0 }
    app.engine.tick()
  }
}
