import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, rmSync, truncateSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { listSnapshots, snapshot } from '../../src/main/data/backup.ts'
import { openWithRecovery } from '../../src/main/db/recovery.ts'
import { migrations } from '../../src/main/db/migrations.ts'
import { migrate, openDb, SCHEMA_VERSION, schemaVersion } from '../../src/main/db/open.ts'
import { dump, NOW, seed, smallDisk, tempDir } from './data-helpers.ts'

const at = (dir: string) => ({ dbPath: join(dir, 'read90.sqlite'), dataDir: dir, now: NOW })

test('AC38 banco anterior migra com cópia recuperável e progresso intacto', async () => {
  const dir = tempDir(), { dbPath } = at(dir)
  const old = seed(dbPath, 1), before = dump(old, ['sessions', 'attempts', 'cards'])
  old.close()
  assert.deepEqual(await openWithRecovery(at(dir)), { state: 'ok' })
  const db = openDb(dbPath)
  assert.equal(schemaVersion(db), SCHEMA_VERSION)
  assert.equal(dump(db, ['sessions', 'attempts', 'cards']), before)
  db.close()
  const [copy] = listSnapshots(dir)
  assert.equal(copy!.reason, 'pre-migracao-v1')
  const saved = openDb(copy!.path)
  assert.equal(schemaVersion(saved), 1)
  saved.close()
})

// Congeladas antes do primeiro uso real: uma mudança de esquema entra como migração nova, nunca editando estas.
test('AC38 as migrações distribuídas não mudaram e cada versão anterior chega ao mesmo esquema', () => {
  assert.deepEqual(migrations.slice(0, 4).map(m => createHash('sha256').update(m.sql).digest('hex').slice(0, 16)), ['5d340e9cafe43746', 'f8224ff1d45c05fd', '67acfd1f8e984dd1', 'ffd2646b4abe6004'])
  const schema = (from: number) => {
    const db = seed(join(tempDir(), 'm.sqlite'), from), before = dump(db, ['sessions', 'attempts', 'cards'])
    migrate(db)
    assert.equal(dump(db, ['sessions', 'attempts', 'cards']), before)
    const all = JSON.stringify(db.prepare('SELECT type, name, sql FROM sqlite_master ORDER BY type, name').all())
    db.close()
    return all
  }
  const fresh = schema(SCHEMA_VERSION)
  for (let v = 1; v < SCHEMA_VERSION; v++) assert.equal(schema(v), fresh, `a partir da versão ${v}`)
})

test('banco 2.2 com progresso chega à 2.3 sem perder leitura, palavra, fila ou resposta', async () => {
  const dir = tempDir(), { dbPath } = at(dir), old = seed(dbPath, 4), when = '2026-03-01T12:00:00.000Z'
  old.exec(`INSERT INTO vocab_cards VALUES('g','v-house','${when}','{"d":2}','2026-03-05T12:00:00.000Z','fsrs');
    INSERT INTO vocab_events VALUES('e1','c1','g','s1','v-house','meaning','casa',1,'Good','${when}');
    INSERT INTO readings VALUES('r2','g','check-2','check',2,'2026-03-02','done',900000,61000,0,'[{"id":"q1","option":2}]',4,6,'${when}','${when}'),('r1','g','daily-1','daily',1,'2026-03-01','reading',900000,5000,3,NULL,NULL,NULL,'${when}',NULL);
    INSERT INTO jobs(id,uniqueKey,type,status,priority,attemptCount,inputRef,retryAt,lastErrorCode,createdAt,updatedAt) VALUES('j9','a1:x','dispute','failed',5,2,'a1','${when}','offline','${when}','${when}'),('j2','t','tutor','queued',15,0,'s1',NULL,NULL,'${when}','${when}');
    INSERT INTO usage VALUES('u1','2026-03-01','grade','ok','m','medium','m',10,NULL,'${when}')`)
  const names = (old.prepare("SELECT name FROM sqlite_schema WHERE type='table' ORDER BY name").all() as { name: string }[]).map(t => t.name)
  const columns = Object.fromEntries(names.map(n => [n, (old.prepare(`PRAGMA table_info(${n})`).all() as { name: string }[]).map(c => c.name).join(',')]))
  const read = (db: typeof old) => names.map(n => [n, db.prepare(`SELECT ${columns[n]} FROM ${n} ORDER BY rowid`).all()])
  const before = JSON.stringify(read(old))
  old.close()
  assert.deepEqual(await openWithRecovery(at(dir)), { state: 'ok' })
  const db = openDb(dbPath)
  assert.equal(schemaVersion(db), SCHEMA_VERSION)
  assert.equal(JSON.stringify(read(db)), before)
  assert.deepEqual({ ...db.prepare("SELECT origin, easy, copy, rating FROM readings WHERE id='r2'").get() }, { origin: 'app', easy: 0, copy: null, rating: null })
  assert.equal((db.prepare('SELECT newsEnabled n FROM profiles').get() as { n: number }).n, 0)
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), [])
  const another = db.prepare("INSERT INTO readings(id,programId,textId,kind,ordinal,localDate,status,budgetMs,startedAt) VALUES(?,'g','t',?,2,'2026-03-02','done',1,'x')")
  another.run('r3', 'daily'); another.run('r4', 'daily')
  assert.throws(() => another.run('r5', 'check'), /UNIQUE/, 'uma medição por data')
  assert.equal((db.prepare('PRAGMA integrity_check').get() as { integrity_check: string }).integrity_check, 'ok')
  db.close()
  assert.equal(listSnapshots(dir)[0]!.reason, 'pre-migracao-v4')
})

test('AC31 migração que falha no meio volta inteira, preserva o original e abre em recuperação', async () => {
  const dir = tempDir(), { dbPath } = at(dir)
  const old = seed(dbPath, 1), before = dump(old, ['sessions', 'attempts'])
  // Colide com a última tabela da migração 2, depois de várias já criadas.
  old.exec('CREATE TABLE method_costs(x)')
  old.close()
  const result = await openWithRecovery(at(dir))
  assert.equal(result.state, 'recovery')
  assert.match((result as { message: string }).message, /atualização do banco não terminou/)
  const db = openDb(dbPath)
  assert.equal(schemaVersion(db), 1)
  assert.equal(db.prepare("SELECT count(*) n FROM sqlite_schema WHERE name='method_pairs'").get()!.n, 0)
  assert.equal(dump(db, ['sessions', 'attempts']), before)
  db.close()
})

test('AC31 banco corrompido, vazio ou sumido nunca vira jornada nova em silêncio', async () => {
  const dir = tempDir(), { dbPath } = at(dir)
  const db = seed(dbPath)
  await snapshot(db, dir, NOW, 'conclusao-x')
  db.close()
  const good = readFileSync(dbPath)

  const torn = Buffer.from(good); torn.fill(0x5a, 4096, 4096 * 8)
  writeFileSync(dbPath, torn)
  const corrupt = await openWithRecovery(at(dir))
  assert.match((corrupt as { message: string }).message, /danificado/)
  assert.deepEqual(readFileSync(dbPath), torn)
  await openWithRecovery(at(dir))
  assert.equal(readdirSync(join(dir, 'preservados')).length, 1, 'reabrir não duplica a cópia')

  for (const suffix of ['-wal', '-shm']) rmSync(dbPath + suffix, { force: true })
  truncateSync(dbPath, 0)
  assert.match(((await openWithRecovery(at(dir))) as { message: string }).message, /vazio/)

  for (const suffix of ['', '-wal', '-shm']) rmSync(dbPath + suffix, { force: true })
  assert.match(((await openWithRecovery(at(dir))) as { message: string }).message, /não foi encontrado/)
  assert.equal(existsSync(dbPath), false)
  assert.deepEqual(await openWithRecovery({ ...at(dir), allowNew: true }), { state: 'ok' })
})

test('AC31 disco cheio de verdade durante a migração preserva o original e explica o motivo', { skip: process.platform !== 'darwin' }, async () => {
  await smallDisk(async ({ dir, fill, free }) => {
    const old = seed(join(dir, 'read90.sqlite'), 1), before = dump(old, ['attempts'])
    old.close()
    fill()
    const result = await openWithRecovery(at(dir))
    assert.match((result as { message: string }).message, /sem espaço/)
    free()
    const db = openDb(join(dir, 'read90.sqlite'))
    assert.equal(schemaVersion(db), 1)
    assert.equal(dump(db, ['attempts']), before)
    db.close()
    assert.deepEqual(await openWithRecovery(at(dir)), { state: 'ok' })
  })
})
