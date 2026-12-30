// Única porta de abertura do banco em produção: confere, faz a cópia pré-migração e migra.
// Se algo falhar, preserva o original e devolve 'recovery'; nunca começa uma jornada vazia no lugar de outra.
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, statfsSync } from 'node:fs'
import { basename, join } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import { listSnapshots, snapshot } from '../data/backup.ts'
import { migrate, openDb, SCHEMA_VERSION, schemaVersion } from './open.ts'

export type Opening = { state: 'ok' } | { state: 'recovery'; message: string }

/** Copia banco, -wal e -shm para preservados/<hash>/. Repetir com o mesmo conteúdo não duplica. */
export function preserve(dbPath: string, dataDir: string): string | null {
  if (!existsSync(dbPath)) return null
  const hash = createHash('sha256').update(readFileSync(dbPath))
  if (existsSync(`${dbPath}-wal`)) hash.update(readFileSync(`${dbPath}-wal`))
  const dir = join(dataDir, 'preservados', hash.digest('hex').slice(0, 16))
  if (existsSync(dir)) return dir
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  for (const suffix of ['', '-wal', '-shm']) {
    if (existsSync(dbPath + suffix)) copyFileSync(dbPath + suffix, join(dir, basename(dbPath) + suffix))
  }
  return dir
}

const primary = (e: unknown) => ((e as { errcode?: number }).errcode ?? 0) & 0xff
export const isDiskFull = (e: unknown) => primary(e) === 13 || (e as { code?: string }).code === 'ENOSPC'
/** Sem espaço para o -wal ou -shm, o SQLite responde CANTOPEN ou IOERR em vez de FULL. */
function noRoom(e: unknown, dir: string): boolean {
  if (isDiskFull(e)) return true
  if (![10, 14].includes(primary(e))) return false
  try { const { bavail, bsize } = statfsSync(dir); return bavail * bsize < 4 * 1024 ** 2 } catch { return false }
}
export const isStorageError = (e: unknown) =>
  isDiskFull(e) || [5, 6, 8, 10, 11, 14, 26].includes(primary(e)) || ['EACCES', 'EPERM', 'EIO', 'EROFS', 'ENOENT'].includes((e as { code?: string }).code ?? '')

export async function openWithRecovery({ dbPath, dataDir, now, allowNew = false }: { dbPath: string; dataDir: string; now: number; allowNew?: boolean }): Promise<Opening> {
  const kept = 'O arquivo original foi mantido.'
  let db: DatabaseSync | undefined
  let migrating = false
  try {
    mkdirSync(dataDir, { recursive: true, mode: 0o700 })
    const missing = !existsSync(dbPath)
    // Checar antes de abrir: abrir criaria um arquivo vazio e, na próxima vez, esconderia a perda.
    if (missing && !allowNew && listSnapshots(dataDir).length) {
      return { state: 'recovery', message: 'O banco da sua jornada não foi encontrado, mas há cópias de segurança. Restaure a mais recente para continuar.' }
    }
    db = openDb(dbPath)
    const from = schemaVersion(db)
    const empty = from === 0 && !db.prepare('SELECT 1 FROM sqlite_schema').get()
    if (empty && !allowNew && listSnapshots(dataDir).length) {
      return { state: 'recovery', message: `O banco está vazio, mas há cópias de segurança. ${kept} Restaure a mais recente para continuar.` }
    }
    if (from > SCHEMA_VERSION) return { state: 'recovery', message: `Este banco foi criado por uma versão mais nova do Read90. ${kept} Atualize o aplicativo.` }
    const check = db.prepare('PRAGMA quick_check').get() as { quick_check: string }
    if (check.quick_check !== 'ok' || db.prepare('PRAGMA foreign_key_check').get()) throw Object.assign(new Error('Banco inconsistente'), { errcode: 11 })
    if (from < SCHEMA_VERSION) {
      migrating = true
      if (!empty) await snapshot(db, dataDir, now, `pre-migracao-v${from}`)
      migrate(db)
      if (db.prepare('PRAGMA foreign_key_check').get()) throw Object.assign(new Error('Migração inconsistente'), { errcode: 11 })
    }
    return { state: 'ok' }
  } catch (e) {
    if (noRoom(e, dataDir)) return { state: 'recovery', message: `O Mac está sem espaço livre para abrir sua jornada com segurança. ${kept} Libere espaço e abra o Read90 de novo.` }
    let copy = ''
    try { copy = preserve(dbPath, dataDir) ? ' Uma cópia foi guardada na pasta “preservados”.' : '' } catch { /* o original continua no lugar */ }
    if (migrating) return { state: 'recovery', message: `A atualização do banco não terminou. ${kept}${copy} Abra o Read90 de novo ou restaure um backup.` }
    if (primary(e) === 11 || primary(e) === 26) return { state: 'recovery', message: `O banco da sua jornada está danificado. ${kept}${copy} Restaure um backup para continuar.` }
    return { state: 'recovery', message: `Não foi possível abrir o banco da sua jornada. ${kept}${copy}` }
  } finally {
    try { db?.close() } catch { /* já falhou antes */ }
  }
}
