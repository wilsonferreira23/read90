import { statSync } from 'node:fs'
import type { DatabaseSync } from 'node:sqlite'
import pkg from '../../../package.json' with { type: 'json' }
import type { Tutor } from '../../ai/tutor.ts'
import type { SettingsPatch, SettingsView } from '../../shared/api.ts'
import type { AiService, Ctx, News } from '../ports.ts'
import { listSnapshots } from './backup.ts'

export const APP_VERSION = pkg.version

/** Estado mostrado em recuperação, sem banco aberto. */
export const TUTOR_OFF: SettingsView['tutor'] = { enabled: false, consentAt: null, statusLine: 'Desligado', notes: '', notesAt: null }

export const NEWS_OFF: SettingsView['news'] = { enabled: false, topics: [], query: '', sources: [], statusLine: 'Desligado' }

/** Sem banco aberto (recuperação) não há como saber se a última conclusão ficou sem cópia. */
export function storageView(dbPath: string, dataDir: string, db?: DatabaseSync): SettingsView['storage'] {
  const size = (path: string) => statSync(path, { throwIfNoEntry: false })?.size ?? 0
  const lastBackupAt = listSnapshots(dataDir)[0]?.at ?? null
  // Deduzido, não gravado: com o disco cheio, o registro da falha também falharia. Vale após reabrir o app.
  // shortcut: durante a própria cópia o aviso aparece por instantes; se incomodar, passar o estado da cópia.
  const done = (db?.prepare("SELECT max(completedAt) at FROM sessions WHERE status='COMPLETED'").get() as { at: string | null } | undefined)?.at ?? null
  return { path: dbPath, bytes: size(dbPath) + size(`${dbPath}-wal`), lastBackupAt, backupFailedAt: done && (!lastBackupAt || lastBackupAt < done) ? done : null }
}

export function createSettings(ctx: Ctx, ai: Pick<AiService, 'settings'>, tutor: Pick<Tutor, 'settings'>, news: Pick<News, 'settings'>) {
  const { db } = ctx
  function get(): SettingsView {
    const profile = db.prepare('SELECT name, timezone, interests FROM profiles LIMIT 1').get() as { name: string; timezone: string; interests: string }
    const adaptive = db.prepare("SELECT a.enabled, a.asked, a.revision FROM adaptive_settings a JOIN programs p ON p.id=a.programId WHERE p.status <> 'ARCHIVED'").get() as
      { enabled: number; asked: number; revision: number } | undefined
    return {
      version: APP_VERSION, name: profile.name, timezone: profile.timezone, interests: JSON.parse(profile.interests) as string[],
      ai: ai.settings(),
      adaptive: adaptive ? { enabled: !!adaptive.enabled, asked: !!adaptive.asked, revision: adaptive.revision } : { enabled: false, asked: false, revision: 0 },
      news: news.settings(), tutor: tutor.settings(),
      storage: storageView(db.location()!, ctx.dataDir, db),
    }
  }
  /** A forma já foi validada na fronteira IPC. */
  function update(patch: SettingsPatch): SettingsView {
    db.prepare('UPDATE profiles SET name=coalesce(?, name), timezone=coalesce(?, timezone), interests=coalesce(?, interests), aiDailyLimit=coalesce(?, aiDailyLimit)')
      .run(patch.name?.trim() ?? null, patch.timezone ?? null, patch.interests ? JSON.stringify(patch.interests) : null, patch.dailyLimit ?? null)
    return get()
  }
  return { get, update }
}
