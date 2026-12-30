import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import test from 'node:test'
import { BackupError, exportBackup, listSnapshots, prepareRestore, snapshot, swapDb } from '../../src/main/data/backup.ts'
import { unzip, zip } from '../../src/main/data/zip.ts'
import { openDb, SCHEMA_VERSION, schemaVersion } from '../../src/main/db/open.ts'
import { dump, NOW, seed, tempDir } from './data-helpers.ts'

const HISTORY = ['sessions', 'presentations', 'attempts', 'grades', 'cards']
const ADAPTIVE = ['adaptive_settings', 'method_pairs', 'method_assignments']

async function exported() {
  const dir = tempDir(), db = seed(join(dir, 'read90.sqlite')), file = join(dir, 'b.zip')
  db.exec('UPDATE profiles SET newsEnabled=1')
  await exportBackup(db, dir, NOW, '2.3.0', file)
  return { dir, db, file }
}

test('AC30 AC72 exportar e restaurar em perfil limpo preserva respostas, cartões, rascunhos, sorteios e preferência', async () => {
  const { db, file } = await exported()
  const before = dump(db, [...HISTORY, ...ADAPTIVE])
  const clean = tempDir(), target = join(clean, 'read90.sqlite')
  const prepared = prepareRestore(file, clean)
  assert.deepEqual({ ...prepared.preview, token: '' }, { token: '', createdAt: new Date(NOW).toISOString(), completed: 1, attempts: 2, cards: 1, pending: 1, version: '2.3.0' })
  swapDb(target, prepared).done()
  const restored = openDb(target)
  assert.equal(dump(restored, [...HISTORY, ...ADAPTIVE]), before)
  assert.deepEqual({ ...restored.prepare('SELECT aiMode, aiConsentAt, aiExecPath, newsEnabled FROM profiles').get() }, { aiMode: 'local', aiConsentAt: null, aiExecPath: null, newsEnabled: 0 })
  assert.equal((restored.prepare('SELECT status FROM jobs').get() as { status: string }).status, 'queued')
  restored.close(); db.close()
})

test('AC30 o backup é um ZIP comum, legível pelo sistema e com aviso de texto claro', async () => {
  const { db, file } = await exported()
  assert.match(execFileSync('/usr/bin/unzip', ['-t', file], { encoding: 'utf8' }), /No errors detected/)
  assert.match(execFileSync('/usr/bin/unzip', ['-p', file, 'LEIA-ME.txt'], { encoding: 'utf8' }), /texto claro/)
  db.close()
})

test('AC30 arquivo adulterado, truncado, alheio ou com gatilho plantado é recusado', async () => {
  const { dir, db, file } = await exported()
  const good = readFileSync(file)
  const files = unzip(good, ['LEIA-ME.txt', 'manifesto.json', 'read90.sqlite'], 1e8)
  const manifest = JSON.parse(files['manifesto.json']!.toString()) as Record<string, unknown>
  const bad = join(dir, 'ruim.zip')
  const refuse = (data: Buffer, message: RegExp) => {
    writeFileSync(bad, data)
    assert.throws(() => prepareRestore(bad, dir), (e: Error) => e instanceof BackupError && message.test(e.message))
    assert.equal(existsSync(join(dir, 'restauracao')), false)
  }
  refuse(good.subarray(0, good.length / 2), /não é um backup válido/)
  refuse(Buffer.from('oi'), /não é um backup válido/)
  const flipped = Buffer.from(files['read90.sqlite']!); flipped[5000]! ^= 1
  refuse(zip({ ...files, 'read90.sqlite': flipped }), /não confere/)
  refuse(zip({ ...files, 'manifesto.json': Buffer.from(JSON.stringify({ ...manifest, format: 9 })) }), /versão mais nova/)
  const counts = { ...(manifest.counts as object), attempts: 99 }
  refuse(zip({ ...files, 'manifesto.json': Buffer.from(JSON.stringify({ ...manifest, counts })) }), /contagens/)

  const variant = (sql: string) => {
    const path = join(dir, `v${readdirSync(dir).length}.sqlite`)
    writeFileSync(path, files['read90.sqlite']!)
    const v = new DatabaseSync(path, { enableForeignKeyConstraints: false }); v.exec(sql); v.close()
    return readFileSync(path)
  }
  refuse(variant('CREATE TRIGGER t AFTER INSERT ON jobs BEGIN DELETE FROM attempts; END'), /estrutura/)
  refuse(variant(`PRAGMA user_version = ${SCHEMA_VERSION + 1}`), /versão mais nova/)
  refuse(variant("UPDATE attempts SET presentationId='nada' WHERE id='a1'"), /sem ligação/)
  refuse(variant("UPDATE cards SET dueAt='amanhã'"), /datas/)
  const torn = Buffer.from(files['read90.sqlite']!); torn.fill(0x5a, 4096 * 2, 4096 * 6)
  refuse(torn, /corrompido|estrutura/)
  db.close()
})

test('AC30 AC38 backup do esquema 2 migra; consentimento importado do tutor e da IA não vale aqui', async () => {
  const dir = tempDir(), old = join(dir, 'v2.sqlite')
  const v2 = seed(old, 2), before = dump(v2, [...HISTORY, ...ADAPTIVE])
  v2.close()
  const upgraded = openDb(prepareRestore(old, dir).path)
  assert.equal(schemaVersion(upgraded), SCHEMA_VERSION)
  assert.equal(dump(upgraded, [...HISTORY, ...ADAPTIVE]), before)
  upgraded.close()

  const { dir: other, db } = await exported()
  db.exec("INSERT INTO tutor_settings VALUES('g',1,'2026-03-01T12:00:00.000Z','nota','2026-03-01T12:00:00.000Z')")
  db.exec("INSERT INTO vocab_cards VALUES('g','w1','2026-03-01T12:00:00.000Z','{}','2026-03-02T12:00:00.000Z','fsrs')")
  await exportBackup(db, other, NOW, '2.3.0', join(other, 't.zip'))
  const restored = openDb(prepareRestore(join(other, 't.zip'), other).path)
  assert.deepEqual({ ...restored.prepare('SELECT enabled, consentAt, notes FROM tutor_settings').get() }, { enabled: 0, consentAt: null, notes: 'nota' })
  assert.equal(dump(restored, ['vocab_cards']), dump(db, ['vocab_cards']))
  restored.close(); db.close()
})

test('AC38 AC72 backup do esquema 1 migra sem inventar atribuições', () => {
  const dir = tempDir(), old = join(dir, 'antigo.sqlite')
  const db = seed(old, 1), before = dump(db, HISTORY)
  db.close()
  const prepared = prepareRestore(old, dir)
  const restored = openDb(prepared.path)
  assert.equal(schemaVersion(restored), SCHEMA_VERSION)
  assert.equal(dump(restored, HISTORY), before)
  assert.equal(dump(restored, [...ADAPTIVE, 'method_decisions', 'method_outcomes']), '[[],[],[],[],[]]')
  restored.close()
})

test('AC30 snapshots: consistentes com escrita aberta, sete recentes e pré-migração preservada', async () => {
  const dir = tempDir(), db = seed(join(dir, 'read90.sqlite'))
  await snapshot(db, dir, NOW - 1, 'pre-migracao-v1')
  for (let i = 0; i < 9; i++) await snapshot(db, dir, NOW + i, `conclusao-${i}`)
  const kept = listSnapshots(dir)
  assert.deepEqual(kept.map(s => s.reason), [8, 7, 6, 5, 4, 3, 2].map(i => `conclusao-${i}`).concat('pre-migracao-v1'))
  assert.equal(kept[0]!.at, new Date(NOW + 8).toISOString())
  assert.equal(readdirSync(join(dir, 'backups')).length, 8)
  assert.equal(prepareRestore(kept[0]!.path, dir).preview.createdAt, kept[0]!.at)
  db.close()
})
