import { createHash, randomUUID } from 'node:crypto'
import { closeSync, existsSync, fsyncSync, linkSync, mkdirSync, openSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { DatabaseSync, backup } from 'node:sqlite'
import type { RestorePreview } from '../../shared/api.ts'
import { migrations } from '../db/migrations.ts'
import { migrate, SCHEMA_VERSION, schemaVersion } from '../db/open.ts'
import { unzip, zip } from './zip.ts'

const FORMAT = 1
const KEEP = 7
const MAX_BYTES = 1024 ** 3
const DB_NAME = 'read90.sqlite', MANIFEST = 'manifesto.json', README = 'LEIA-ME.txt'

type Counts = Record<string, number>
type Manifest = { format: number; app: string; appVersion: string; schemaVersion: number; createdAt: string; counts: Counts; sha256: Record<string, string> }
export type Prepared = { preview: RestorePreview; path: string; counts: Counts }

/** Arquivo inválido ou incompatível. `message` é segura para mostrar. */
export class BackupError extends Error {}

const sha256 = (data: Buffer) => createHash('sha256').update(data).digest('hex')
const backupsDir = (dataDir: string) => join(dataDir, 'backups')

function fsyncPath(path: string): void {
  const fd = openSync(path, 'r')
  try { fsyncSync(fd) } finally { closeSync(fd) }
}

export function writeAtomic(path: string, data: Buffer | string): void {
  const temp = `${path}.${randomUUID()}.tmp`
  try {
    writeFileSync(temp, data, { mode: 0o600 })
    fsyncPath(temp)
    renameSync(temp, path)
  } catch (e) {
    rmSync(temp, { force: true })
    throw e
  }
}

/** Cópia consistente em arquivo único (sem -wal), conferida antes de aparecer com o nome final. */
async function copyDb(db: DatabaseSync, path: string): Promise<void> {
  const temp = `${path}.tmp`
  rmSync(temp, { force: true })
  // O node:sqlite resolve a promessa sem acordar a fila de microtarefas: com o processo ocioso, a cópia pronta esperava ~8 s.
  const wake = setInterval(() => {}, 10)
  try {
    await backup(db, temp, { rate: 1000 }).finally(() => clearInterval(wake))
    const copy = new DatabaseSync(temp)
    try {
      copy.exec('PRAGMA journal_mode = DELETE')
      assertSound(copy)
    } finally { copy.close() }
    fsyncPath(temp)
    renameSync(temp, path)
  } catch (e) {
    for (const suffix of ['', '-wal', '-shm', '-journal']) rmSync(temp + suffix, { force: true })
    throw e
  }
}

export function assertSound(db: DatabaseSync): void {
  const check = db.prepare('PRAGMA integrity_check').get() as { integrity_check: string }
  if (check.integrity_check !== 'ok') throw new BackupError('O banco deste arquivo está corrompido.')
  if (db.prepare('PRAGMA foreign_key_check').get()) throw new BackupError('O arquivo tem registros sem ligação com a jornada.')
}

export type Snapshot = { path: string; at: string; reason: string }
export function listSnapshots(dataDir: string): Snapshot[] {
  if (!existsSync(backupsDir(dataDir))) return []
  return readdirSync(backupsDir(dataDir)).flatMap(name => {
    const m = /^read90-(\d{4}-\d\d-\d\d)T(\d\d)(\d\d)(\d\d)(\d{3})Z-([a-z0-9-]+)\.sqlite$/.exec(name)
    return m ? [{ path: join(backupsDir(dataDir), name), at: `${m[1]}T${m[2]}:${m[3]}:${m[4]}.${m[5]}Z`, reason: m[6]! }] : []
  }).sort((a, b) => b.at.localeCompare(a.at))
}

/** Mantém os sete mais recentes; cópias pré-migração ficam fora da conta e nunca são apagadas aqui. */
export async function snapshot(db: DatabaseSync, dataDir: string, now: number, reason: string): Promise<string> {
  mkdirSync(backupsDir(dataDir), { recursive: true, mode: 0o700 })
  const path = join(backupsDir(dataDir), `read90-${new Date(now).toISOString().replace(/[:.]/g, '')}-${reason}.sqlite`)
  await copyDb(db, path)
  for (const old of listSnapshots(dataDir).filter(s => !s.reason.startsWith('pre-migracao')).slice(KEEP)) rmSync(old.path)
  return path
}

function counts(db: DatabaseSync): Counts {
  const tables = db.prepare("SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\' ORDER BY name").all() as { name: string }[]
  return Object.fromEntries(tables.map(({ name }) => [name, (db.prepare(`SELECT count(*) n FROM "${name}"`).get() as { n: number }).n]))
}

export async function exportBackup(db: DatabaseSync, dataDir: string, now: number, appVersion: string, path: string): Promise<void> {
  const temp = join(dataDir, `exportacao-${randomUUID()}.sqlite`)
  try {
    await copyDb(db, temp)
    const copy = new DatabaseSync(temp, { readOnly: true })
    const data = readFileSync(temp)
    const readme = Buffer.from(`Backup do Read90, criado em ${new Date(now).toISOString()}.

ATENÇÃO: este arquivo guarda suas respostas em texto claro, sem criptografia. Quem abrir pode ler tudo. Guarde em local seguro.

Para restaurar: no Read90, abra Preferências, escolha "Restaurar backup" e selecione este arquivo .zip inteiro. Não é preciso extrair.

${DB_NAME}: toda a jornada (respostas, notas, revisões, sorteios e pendências).
${MANIFEST}: versão, contagens e somas SHA-256 usadas na conferência.

O arquivo não contém senha, chave nem sessão do Claude. Depois de restaurar, o envio de respostas ao Claude fica desligado até você autorizar de novo, e a busca de notícias, até você ligar.
`)
    const manifest: Manifest = {
      format: FORMAT, app: 'read90', appVersion, schemaVersion: schemaVersion(copy), createdAt: new Date(now).toISOString(),
      counts: counts(copy), sha256: { [DB_NAME]: sha256(data), [README]: sha256(readme) },
    }
    copy.close()
    writeAtomic(path, zip({ [README]: readme, [MANIFEST]: Buffer.from(JSON.stringify(manifest, null, 2)), [DB_NAME]: data }))
  } finally { rmSync(temp, { force: true }) }
}

function schemaOf(db: DatabaseSync): string {
  return JSON.stringify(db.prepare("SELECT type, name, sql FROM sqlite_schema WHERE name NOT LIKE 'sqlite\\_%' ESCAPE '\\' ORDER BY type, name").all())
}

/** Comparar com o esquema criado pelas próprias migrações também barra gatilhos e views plantados. */
function assertStructure(db: DatabaseSync, version: number): void {
  const reference = new DatabaseSync(':memory:')
  try {
    migrate(reference, version)
    if (schemaOf(reference) !== schemaOf(db)) throw new BackupError('A estrutura do arquivo não é a de uma jornada do Read90.')
  } finally { reference.close() }
}

const DATES: [string, string[], boolean][] = [
  ['programs', ['createdAt', 'startedAt', 'finishedAt'], false], ['sessions', ['startedAt', 'completedAt'], false],
  ['sessions', ['startLocalDate', 'localCompletionDate'], true], ['attempts', ['submittedAt'], false],
  ['cards', ['dueAt'], false], ['review_events', ['originalAt'], false],
]
function assertDates(db: DatabaseSync): void {
  for (const [table, columns, local] of DATES) for (const column of columns) {
    const pattern = local ? /^\d{4}-\d\d-\d\d$/ : /^\d{4}-\d\d-\d\dT[\d:.]+Z$/
    for (const { v } of db.prepare(`SELECT DISTINCT ${column} v FROM ${table} WHERE ${column} IS NOT NULL`).iterate() as Iterable<{ v: string }>) {
      if (!pattern.test(v) || Number.isNaN(Date.parse(v))) throw new BackupError('O arquivo tem datas inválidas.')
    }
  }
}

function readSource(source: string): { data: Buffer; manifest: Manifest | null } {
  if (statSync(source).size > MAX_BYTES) throw new BackupError('O arquivo é grande demais para ser um backup do Read90.')
  const file = readFileSync(source)
  // Snapshots automáticos são bancos simples; servem para recuperação sem passar pela exportação.
  if (file.subarray(0, 16).toString('latin1') === 'SQLite format 3\0') return { data: file, manifest: null }
  let files: Record<string, Buffer>, manifest: Manifest
  try {
    files = unzip(file, [DB_NAME, MANIFEST, README], MAX_BYTES)
    manifest = JSON.parse(files[MANIFEST]!.toString('utf8')) as Manifest
  } catch { throw new BackupError('Este arquivo não é um backup válido do Read90 ou está incompleto.') }
  if (manifest?.app !== 'read90' || typeof manifest.sha256 !== 'object' || !manifest.sha256 || typeof manifest.counts !== 'object' || !manifest.counts || Number.isNaN(Date.parse(manifest.createdAt))) throw new BackupError('O manifesto do backup é inválido.')
  if (!(manifest.format <= FORMAT)) throw new BackupError('Este backup foi criado por uma versão mais nova do Read90. Atualize o aplicativo.')
  for (const name of [DB_NAME, README]) {
    if (!files[name] || sha256(files[name]) !== manifest.sha256[name]) throw new BackupError('O conteúdo do backup não confere com o manifesto. O arquivo foi alterado ou está corrompido.')
  }
  return { data: files[DB_NAME]!, manifest }
}

const restoreDir = (dataDir: string) => join(dataDir, 'restauracao')
export const clearPrepared = (dataDir: string) => rmSync(restoreDir(dataDir), { recursive: true, force: true })

/** Valida tudo em área temporária. Nada do banco atual é tocado; qualquer problema vira BackupError. */
export function prepareRestore(source: string, dataDir: string): Prepared {
  const { data, manifest } = readSource(source)
  clearPrepared(dataDir)
  mkdirSync(restoreDir(dataDir), { recursive: true, mode: 0o700 })
  const token = randomUUID(), path = join(restoreDir(dataDir), `${token}.sqlite`)
  try {
    writeFileSync(path, data, { mode: 0o600 })
    const db = new DatabaseSync(path)
    try {
      const version = schemaVersion(db)
      if (version > SCHEMA_VERSION) throw new BackupError('Este backup foi criado por uma versão mais nova do Read90. Atualize o aplicativo.')
      if (!migrations.some(m => m.version === version) || (manifest && manifest.schemaVersion !== version)) throw new BackupError('A versão do banco neste backup não é reconhecida.')
      assertStructure(db, version)
      assertSound(db)
      if (manifest && JSON.stringify(manifest.counts) !== JSON.stringify(counts(db))) throw new BackupError('As contagens do backup não conferem com o manifesto.')
      assertDates(db)
      const program = db.prepare("SELECT id FROM programs WHERE status <> 'ARCHIVED'").get() as { id: string } | undefined
      if (!program) throw new BackupError('O backup não contém uma jornada.')
      migrate(db)
      // Pendências ficam na fila, mas nada sai do Mac (IA, professor, notícias) sem o aluno ligar de novo neste computador.
      db.exec("UPDATE profiles SET aiMode='local', aiConsentAt=NULL, aiExecPath=NULL, newsEnabled=0; UPDATE tutor_settings SET enabled=0, consentAt=NULL; UPDATE jobs SET status='queued' WHERE status='running'; PRAGMA journal_mode = DELETE")
      assertSound(db)
      const one = (sql: string) => (db.prepare(sql).get(program.id) as { n: number }).n
      const inProgram = 'JOIN presentations p ON p.id=a.presentationId JOIN sessions s ON s.id=p.sessionId WHERE s.programId=?'
      return {
        path, counts: counts(db),
        preview: {
          token, createdAt: manifest?.createdAt ?? listSnapshotDate(source), version: manifest?.appVersion ?? 'cópia automática',
          completed: one("SELECT count(*) n FROM sessions WHERE programId=? AND kind='day' AND status='COMPLETED'"),
          attempts: one(`SELECT count(*) n FROM attempts a ${inProgram}`),
          cards: one('SELECT count(*) n FROM cards WHERE programId=?'),
          pending: one(`SELECT count(*) n FROM grades g JOIN attempts a ON a.id=g.attemptId ${inProgram} AND g.current=1 AND g.status='pending'`),
        },
      }
    } finally { db.close() }
  } catch (e) {
    clearPrepared(dataDir)
    if (e instanceof BackupError || !isSqliteCorruption(e)) throw e
    throw new BackupError('O banco deste arquivo está corrompido.')
  }
}

function isSqliteCorruption(e: unknown): boolean {
  const code = (e as { errcode?: number }).errcode
  return code !== undefined && [1, 11, 26].includes(code & 0xff)
}

function listSnapshotDate(source: string): string {
  return listSnapshots(dirname(dirname(source))).find(s => basename(s.path) === basename(source))?.at ?? statSync(source).mtime.toISOString()
}

/** Troca com o banco fechado. Devolve como desfazer; o chamador chama `undo` se a reabertura falhar, ou `done`. */
export function swapDb(dbPath: string, prepared: Prepared): { undo(): void; done(): void } {
  const previous = `${dbPath}.anterior`
  rmSync(previous, { force: true })
  // Um -wal restante seria reaplicado sobre o banco novo e o corromperia.
  if (existsSync(`${dbPath}-wal`)) throw new Error('Banco atual ainda aberto')
  if (existsSync(dbPath)) linkSync(dbPath, previous)
  fsyncPath(prepared.path)
  renameSync(prepared.path, dbPath)
  fsyncPath(dirname(dbPath))
  return {
    undo() {
      for (const suffix of ['-wal', '-shm']) rmSync(dbPath + suffix, { force: true })
      if (existsSync(previous)) renameSync(previous, dbPath)
    },
    done() { rmSync(previous, { force: true }) },
  }
}

export function assertCounts(db: DatabaseSync, expected: Counts): void {
  if (JSON.stringify(counts(db)) !== JSON.stringify(expected)) throw new BackupError('A conferência depois da troca falhou.')
}
