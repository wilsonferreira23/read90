import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { AppEvent } from '../../src/shared/api.ts'
import { createVocab } from '../../src/content/vocab/index.ts'
import { createApp } from '../../src/main/app.ts'
import type { VocabStore } from '../../src/domain/types.ts'
import { type FakeClock, fakeClock, seeded } from './clock.ts'
import { fakeProvider, type FakeProvider } from './provider.ts'

export type RigApp = ReturnType<typeof createApp>
export const stores = new WeakMap<object, VocabStore | null>()
export const vocabOf = (app: object) => stores.get(app) ?? createVocab()
export type Rig = {
  app: RigApp; clock: FakeClock; provider: FakeProvider; events: AppEvent[]; dir: string; dbPath: string
  /** Queda do processo: fecha o banco sem avisar o engine e abre outro app no mesmo arquivo. Depois de `app.close()`, só reabre. */
  crash(): RigApp
  dispose(): void
}
export function rig(o: { start?: string; seed?: number; ai?: boolean; vocab?: VocabStore | null } = {}): Rig {
  const dir = mkdtempSync(join(process.env.TMPDIR ?? tmpdir(), 'read90-'))
  const dbPath = join(dir, 'read90.sqlite')
  const clock = fakeClock(o.start), provider = fakeProvider(), events: AppEvent[] = [], random = seeded(o.seed ?? 1), vocab = o.vocab ?? null
  const open = () => createApp({ dbPath, dataDir: dir, clock, random, provider, emit: e => { events.push(e) } }, vocab)
  const fast = (app: RigApp): RigApp => { stores.set(app, vocab); app.ctx.db.exec('PRAGMA synchronous=OFF'); return app }
  const r: Rig = {
    app: fast(open()), clock, provider, events, dir, dbPath,
    crash() { if (r.app.ctx.db.isOpen) r.app.ctx.db.close(); return (r.app = fast(open())) },
    dispose() { r.app.close(); rmSync(dir, { recursive: true, force: true }) },
  }
  if (o.ai) r.app.ctx.db.prepare("UPDATE profiles SET aiMode='subscription', aiConsentAt='2026-01-01T00:00:00.000Z', aiDailyLimit=500").run()
  return r
}
