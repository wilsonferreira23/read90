import { DatabaseSync } from 'node:sqlite'
import { migrations } from './migrations.ts'

export const SCHEMA_VERSION = migrations.at(-1)!.version

export function schemaVersion(db: DatabaseSync): number {
  return (db.prepare('PRAGMA user_version').get() as { user_version: number }).user_version
}

/** Executa `fn` em BEGIN IMMEDIATE. Reentrante: dentro de outra transação, apenas roda. */
export function tx<T>(db: DatabaseSync, fn: () => T): T {
  if (db.isTransaction) return fn()
  db.exec('BEGIN IMMEDIATE')
  try {
    const out = fn()
    db.exec('COMMIT')
    return out
  } catch (e) {
    if (db.isTransaction) db.exec('ROLLBACK')
    throw e
  }
}

export function migrate(db: DatabaseSync, target = SCHEMA_VERSION): void {
  const from = schemaVersion(db)
  if (from > SCHEMA_VERSION) throw new Error(`Banco criado por versão mais nova (${from}).`)
  for (const m of migrations) {
    if (m.version <= from || m.version > target) continue
    tx(db, () => {
      db.exec(m.sql)
      db.exec(`PRAGMA user_version = ${m.version}`)
    })
  }
}

export function openDb(path: string): DatabaseSync {
  const db = new DatabaseSync(path)
  db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;')
  return db
}
