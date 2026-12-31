import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import type { AppEvent, Result, SettingsView } from '../../src/shared/api.ts'
import type { App, AppOptions, Ctx } from '../../src/main/ports.ts'
import type { SessionEngine } from '../../src/main/session/engine.ts'
import { migrate, openDb } from '../../src/main/db/open.ts'
import { allowedLink } from '../../src/main/shell/links.ts'
import { startRuntime } from '../../src/main/shell/runtime.ts'
import { dump, NOW, seed, smallDisk, tempDir } from './data-helpers.ts'

const ai: SettingsView['ai'] = { mode: 'local', status: 'unchecked', statusLine: '', execPath: '/bin/claude', consentAt: null, requested: 'Sonnet 5.6 · Médio', usedToday: 0, dailyLimit: 60, failuresToday: 0, queue: 0, renewsAt: null }

/** Dublê das peças dos outros donos sobre SQLite real; o que se testa aqui é a fronteira e a troca do banco. */
async function start(dir: string, handlers: Record<string, (input: never) => unknown> = {}) {
  const log: string[] = [], events: AppEvent[] = []
  const files = { save: null as string | null, open: null as string | null }
  const createApp = (o: AppOptions) => {
    const db = openDb(o.dbPath)
    migrate(db)
    const engine = new Proxy({}, { get: (_t, name: string) => (input: never) => {
      log.push(name)
      return handlers[name]?.(input) ?? { ok: true, data: { name, input } }
    } })
    return {
      ctx: { db, dataDir: o.dataDir } as Ctx, engine, ai: { settings: () => ai, configure: async () => { log.push('configure') } },
      tutor: {
        settings: () => ({ enabled: false, consentAt: null, statusLine: '', notes: 'nota', notesAt: null }),
        configure: (i: { consent?: boolean }) => { log.push('tutor'); return !!i.consent }, erase: () => { log.push('erase') },
      },
      news: { settings: () => ({ enabled: false, topics: [], sources: [], statusLine: '' }), refresh: () => {} },
      close: () => { log.push('close'); db.close() },
    } as unknown as App & { engine: SessionEngine }
  }
  const runtime = await startRuntime({
    dbPath: join(dir, 'read90.sqlite'), dataDir: dir, clock: { now: () => NOW, mono: () => 0 }, random: () => 0, provider: {} as never, createApp, emit: e => events.push(e),
    host: { saveFile: async () => files.save, openFile: async () => files.open, speak: async () => new Uint8Array(4), dictate: () => {}, openExternal: async url => { log.push(url) } },
  })
  const call = (name: string, input?: unknown) => runtime.call(name, input) as Promise<Result<never> & { errorCode?: string; data?: unknown }>
  return { runtime, call, log, events, files }
}

test('AC49 IPC recusa comando fora da lista e forma inválida antes de chegar às peças', async () => {
  const dir = tempDir(); seed(join(dir, 'read90.sqlite')).close()
  const { call, log, runtime } = await start(dir)
  const cmd = { commandId: 'c', sessionId: 's', expectedRevision: 1 }
  const bad: [string, unknown][] = [
    ['constructor', undefined], ['__proto__', undefined], ['tick', undefined], ['applyVerdict', {}],
    ['startOrResume', { programId: 'g', ordinal: 91 }], ['startOrResume', { programId: 'g', ordinal: 1, relogio: 1 }],
    ['saveDraft', { presentationId: 'p', text: 'x'.repeat(1_000_001), draftRevision: 0 }], ['saveDraft', { presentationId: 'p', text: 1, draftRevision: 0 }],
    ['nextItem', { ...cmd, expectedRevision: '1' }], ['requestHint', { ...cmd, presentationId: 'p', grade: 5 }], ['getToday', { x: 1 }],
    ['newProgram', { confirm: 'sim' }], ['updateSettings', { timezone: 'Marte/Base' }], ['updateSettings', { name: '  ' }], ['updateSettings', { dailyLimit: 1.5 }], ['nextItem', [cmd]],
    ['answerReading', { readingId: 'r', answers: [{ id: 'q', option: 'a' }] }], ['answerWord', { ...cmd, wordId: 'w', text: 'x'.repeat(201), unknown: false }],
  ]
  for (const [name, input] of bad) assert.equal((await call(name, input)).errorCode, 'INVALID_INPUT', `${name} ${JSON.stringify(input)?.slice(0, 60)}`)
  assert.deepEqual(log, [])
  assert.equal((await call('nextItem', cmd)).ok, true)
  assert.deepEqual(log, ['nextItem'])
  await runtime.close()
})

test('AC31 falha de gravação vira STORAGE_FAILED sem fingir que salvou; erro interno não vaza texto', async t => {
  const dir = tempDir(); seed(join(dir, 'read90.sqlite')).close()
  const logged: string[] = []
  t.mock.method(console, 'error', (...a: unknown[]) => { logged.push(a.join(' ')) })
  const { call, runtime } = await start(dir, {
    saveDraft: () => { throw Object.assign(new Error('database or disk is full'), { errcode: 13 }) },
    nextItem: () => { throw new Error('resposta secreta do aluno') },
  })
  const draft = await call('saveDraft', { presentationId: 'p', text: 'oi', draftRevision: 0 })
  assert.equal(draft.errorCode, 'STORAGE_FAILED')
  assert.match((draft as { message: string }).message, /Nada foi salvo/)
  const internal = await call('nextItem', { commandId: 'c', sessionId: 's', expectedRevision: 1 })
  assert.equal(internal.errorCode, 'INTERNAL')
  assert.doesNotMatch(JSON.stringify(internal) + logged.join(), /secreta/)
  await runtime.close()
})

test('AC30 conclusão gera um snapshot por sessão, sem segurar a resposta', async () => {
  const dir = tempDir(); seed(join(dir, 'read90.sqlite')).close()
  const { call, runtime } = await start(dir, { finish: () => ({ ok: true, data: { sessionId: 's1', status: 'COMPLETED' } }) })
  const cmd = { commandId: 'c', sessionId: 's1', expectedRevision: 1 }
  await call('finish', cmd); await call('finish', cmd)
  assert.equal(existsSync(join(dir, 'backups')), false)
  await new Promise(resolve => { setTimeout(resolve, 50) })
  await runtime.close()
  assert.equal(readdirSync(join(dir, 'backups')).length, 1)
})

test('AC30 AC31 backup automático que falha com o disco cheio aparece em Preferências, continua depois de reabrir e some com o próximo', { skip: process.platform !== 'darwin' }, async t => {
  t.mock.method(console, 'error', () => {})
  await smallDisk(async ({ dir, fill, free }) => {
    seed(join(dir, 'read90.sqlite')).close()
    const finish = () => ({ ok: true, data: { sessionId: 's1', status: 'COMPLETED' } }), cmd = { commandId: 'c', sessionId: 's1', expectedRevision: 1 }
    const storage = (x: { data?: unknown }) => (x.data as SettingsView).storage
    const settled = async (events: AppEvent[]) => {
      for (let i = 0; i < 200; i++) {
        const event = events.findLast(e => e.type === 'settings')
        if (event) return event
        await new Promise(resolve => { setTimeout(resolve, 50) })
      }
    }
    const first = await start(dir, { finish })
    fill()
    await first.call('finish', cmd)
    const told = await settled(first.events)
    assert.equal(told?.type === 'settings' && told.view.storage.backupFailedAt, '2026-03-01T12:00:00.000Z', 'a tela aberta é avisada')
    assert.deepEqual(existsSync(join(dir, 'backups')) ? readdirSync(join(dir, 'backups')) : [], [], 'nada pela metade')
    await first.runtime.close()

    free()
    const again = await start(dir, { finish })
    assert.equal(storage(await again.call('getSettings')).backupFailedAt, '2026-03-01T12:00:00.000Z')
    await again.call('finish', cmd)
    await settled(again.events)
    const { backupFailedAt, lastBackupAt } = storage(await again.call('getSettings'))
    assert.deepEqual([backupFailedAt, lastBackupAt], [null, new Date(NOW).toISOString()])
    await again.runtime.close()
  })
})

test('AC30 AC72 exportar, prever, restaurar com troca atômica e conferir; cancelar ou token velho não muda nada', async () => {
  const dir = tempDir(), dbPath = join(dir, 'read90.sqlite'); seed(dbPath).close()
  const { call, files, runtime, log, events } = await start(dir)
  assert.equal((await call('exportBackup')).errorCode, 'CANCELLED')
  files.save = join(dir, 'b.zip')
  assert.equal((await call('exportBackup')).ok, true)
  const other = openDb(dbPath); const original = dump(other, ['attempts', 'cards', 'method_pairs']); other.exec("UPDATE attempts SET text='mudou depois'"); other.close()

  files.open = join(dir, 'lixo.zip'); writeFileSync(files.open, 'lixo')
  assert.equal((await call('previewRestore')).errorCode, 'BACKUP_INVALID')
  assert.equal((await call('restoreBackup', { token: 'velho' })).errorCode, 'NOT_FOUND')
  assert.deepEqual(log, [])

  files.open = files.save
  const preview = await call('previewRestore')
  const { token } = (preview as unknown as { data: { token: string } }).data
  assert.deepEqual(await call('restoreBackup', { token }), { ok: true, data: { restored: true } })
  assert.deepEqual(log, ['lifecycle', 'close'])
  assert.deepEqual(events.at(-1), { type: 'today-changed' })
  assert.equal((await call('restoreBackup', { token })).errorCode, 'NOT_FOUND')
  await runtime.close()
  const db = openDb(dbPath)
  assert.equal(dump(db, ['attempts', 'cards', 'method_pairs']), original)
  db.close()
  assert.ok(readdirSync(join(dir, 'backups')).some(f => f.includes('antes-de-restaurar')))
  assert.equal(existsSync(`${dbPath}.anterior`), false)
})

test('AC31 em recuperação: Hoje explica, treino não abre, backup restaura e jornada nova só com confirmação', async () => {
  const dir = tempDir(), dbPath = join(dir, 'read90.sqlite'); seed(dbPath).close()
  const first = await start(dir)
  first.files.save = join(dir, 'b.zip')
  await first.call('exportBackup'); await first.runtime.close()
  const broken = Buffer.from(readFileSync(dbPath)); broken.fill(0x5a, 4096, 4096 * 8); writeFileSync(dbPath, broken)

  const { call, files, log, runtime } = await start(dir)
  const today = (await call('getToday')) as unknown as { data: { state: string; recoveryMessage: string } }
  assert.equal(today.data.state, 'recovery')
  assert.match(today.data.recoveryMessage, /danificado/)
  assert.equal((await call('startOrResume', { programId: 'g', ordinal: 1 })).errorCode, 'STORAGE_FAILED')
  assert.equal((await call('getSettings')).ok, true)
  files.open = first.files.save
  const { token } = ((await call('previewRestore')) as unknown as { data: { token: string } }).data
  assert.equal((await call('restoreBackup', { token })).ok, true)
  await call('getToday')
  assert.deepEqual(log, ['getToday'])
  await runtime.close()

  writeFileSync(dbPath, broken)
  const again = await start(dir)
  assert.equal((await again.call('newProgram', { confirm: 'NOVA JORNADA' })).ok, true)
  await again.runtime.close()
  const kept = readdirSync(join(dir, 'preservados'))
  assert.equal(kept.length, 1)
  assert.deepEqual(readFileSync(join(dir, 'preservados', kept[0]!, 'read90.sqlite')), broken)
})

test('AC29 executável só entra pelo seletor nativo; preferências validadas e persistidas', async () => {
  const dir = tempDir(); seed(join(dir, 'read90.sqlite')).close()
  const { call, files, log, runtime } = await start(dir)
  assert.equal((await call('configureAI', { mode: 'local', execPath: '/tmp/mal' })).errorCode, 'NOT_ALLOWED')
  assert.equal((await call('pickExecutable')).errorCode, 'CANCELLED')
  assert.deepEqual(log, [])
  files.open = '/opt/claude'
  assert.equal((await call('pickExecutable')).ok, true)
  assert.deepEqual(log, ['configure'])
  const saved = (await call('updateSettings', { name: ' Will ', interests: ['trens'], dailyLimit: 10 })) as unknown as { data: SettingsView }
  assert.equal(saved.data.name, 'Will')
  assert.equal(saved.data.timezone, 'America/Sao_Paulo')
  assert.deepEqual(saved.data.interests, ['trens'])
  assert.deepEqual(saved.data.adaptive, { enabled: false, asked: true, revision: 4 })
  assert.ok(saved.data.storage.bytes > 0)
  await runtime.close()
})

test('professor: liga só com consentimento, apaga notas e recusa forma inválida', async () => {
  const dir = tempDir(); seed(join(dir, 'read90.sqlite')).close()
  const { call, log, runtime } = await start(dir)
  assert.equal((await call('setTutor', { enabled: 'sim' })).errorCode, 'INVALID_INPUT')
  assert.equal((await call('setTutor', { enabled: true })).errorCode, 'NOT_ALLOWED')
  const on = (await call('setTutor', { enabled: true, consent: true })) as unknown as { ok: boolean; data: SettingsView }
  assert.equal(on.data.tutor.notes, 'nota')
  assert.equal((await call('eraseTutorNotes')).ok, true)
  assert.deepEqual(log, ['tutor', 'tutor', 'erase'])
  await runtime.close()
})

test('AC49 links externos: fontes do conteúdo e páginas oficiais do Claude, nada mais', () => {
  for (const url of ['https://ask.loc.gov/faq/420132', 'https://www.newgeneralservicelist.com/', 'https://claude.ai/settings/usage', 'https://code.claude.com/docs/en/setup', 'https://support.claude.com/en/', 'https://theconversation.com/some-article-1']) assert.equal(allowedLink(url), url)
  for (const url of ['http://claude.ai/settings', 'https://claude.ai/public/artifacts/x', 'https://claude.ai/settingsx', 'http://theconversation.com/a', 'https://theconversation.com.evil.com/a', 'https://claude.ai@evil.com/settings', 'https://code.claude.com.evil.com/', 'https://ask.loc.gov/outra', 'file:///etc/passwd', 'javascript:alert(1)', 'nada']) assert.equal(allowedLink(url), null, url)
})
