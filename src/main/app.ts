// Liga as peças do processo principal. Sem electron: serve ao shell, aos testes e à simulação.
import { randomUUID } from 'node:crypto'
import { createAiService } from '../ai/queue.ts'
import { createTutor } from '../ai/tutor.ts'
import { createContent } from '../content/index.ts'
import { createVocab } from '../content/vocab/index.ts'
import { createAdaptive } from './adaptive/service.ts'
import { createProgress } from './data/progress.ts'
import { createSettings } from './data/settings.ts'
import { migrate, openDb } from './db/open.ts'
import { createNews } from './news/service.ts'
import type { App, AppOptions, Ctx } from './ports.ts'
import type { VocabStore } from '../domain/types.ts'
import { createEngine, type SessionEngine } from './session/engine.ts'

export function createApp({ dbPath, dataDir, clock, random, provider, emit, fetch }: AppOptions, vocab: VocabStore | null = createVocab()): App & { engine: SessionEngine } {
  const db = openDb(dbPath)
  try {
    migrate(db)
    const ctx: Ctx = { db, clock, random, dataDir, emit, content: createContent(), newId: randomUUID }
    // O engine enfileira na IA e a IA devolve pareceres ao engine: referência tardia fecha o ciclo.
    let engine: SessionEngine
    const tutor = createTutor(ctx)
    const ai = createAiService(ctx, provider, () => engine, { tutor, onChange: () => { if (db.isOpen) emit({ type: 'settings', view: settings.get() }) } })
    const news = createNews(ctx, { ai, fetch })
    const settings = createSettings(ctx, ai, tutor, news)
    const adaptive = createAdaptive(ctx)
    engine = createEngine(ctx, { adaptive, ai, vocab, tutor, news })
    return {
      ctx, engine, ai, tutor, news, adaptive, provider, progress: createProgress(ctx, adaptive, tutor, vocab ?? undefined),
      close() {
        if (!db.isOpen) return
        engine.lifecycle('quit')
        news.cancel()
        ai.cancelAll()
        db.close()
      },
    }
  } catch (e) {
    if (db.isOpen) db.close()
    throw e
  }
}
