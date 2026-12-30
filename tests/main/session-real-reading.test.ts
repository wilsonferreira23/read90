// Inglês real na leitura extra (docs/INGLES-REAL.md), pelo runtime, com app e SQLite reais. Sem rede e sem Claude.
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test, type TestContext } from 'node:test'
import type { CommandName, Commands, ReadingChoice, Result } from '../../src/shared/api.ts'
import type { VocabStore } from '../../src/domain/types.ts'
import { createApp } from '../../src/main/app.ts'
import { startRuntime } from '../../src/main/shell/runtime.ts'
import { stores } from '../fixtures/app.ts'
import { fakeClock, seeded } from '../fixtures/clock.ts'
import { fakeProvider } from '../fixtures/provider.ts'
import { day, tomorrow } from '../fixtures/student.ts'
import { fakeVocab } from '../fixtures/vocab.ts'

const MIN = 60_000
const talks = [{ id: 'casual-1', topic: 'travel' as const, day: 1 }, { id: 'casual-2', topic: 'tech' as const, day: 1 }, { id: 'casual-3', topic: 'ai' as const, day: 50 }]
  .map(x => ({ ...x, kind: 'daily' as const, title: `Papo ${x.id}`, paragraphs: ['Hey, you up?', 'Yeah, kinda.'], source: null, questions: [] }))
const easy = (d: number) => [1, 2].map(i => ({ id: `e${d}-${i}`, day: d, kind: 'daily' as const, title: `Série ${d}.${i}`, paragraphs: ['Leo has a dog.'], source: null, questions: [] }))
const vocab: VocabStore = {
  ...fakeVocab(), casual: () => talks, easyReads: d => d === 2 ? [] : easy(d),
  readingById: id => talks.find(x => x.id === id) ?? (id.startsWith('e') ? easy(Number(id.slice(1).split('-')[0])).find(x => x.id === id) ?? null : fakeVocab().readingById(id)),
  // "w<n>" é a palavra de id v<n> no acervo de teste.
  find: form => /^w\d+$/.test(form) ? fakeVocab().word(`v${form.slice(1)}`) : null,
}

async function open(t: TestContext, fetch?: typeof globalThis.fetch) {
  const dir = mkdtempSync(join(process.env.TMPDIR ?? tmpdir(), 'read90-')), clock = fakeClock(), provider = fakeProvider(), random = seeded(1)
  const files = { save: null as string | null, open: null as string | null }
  let app!: ReturnType<typeof createApp>, share = 96
  const boot = () => startRuntime({
    dbPath: join(dir, 'read90.sqlite'), dataDir: dir, clock, random, provider, fetch, emit() {},
    createApp: o => {
      app = createApp(o, vocab)
      stores.set(app, vocab)
      app.ctx.db.exec('PRAGMA synchronous=OFF')
      app.news.known = (_program, paragraphs) => paragraphs.join().includes('EASY') ? 97 : share
      return app
    },
    host: { saveFile: async () => files.save, openFile: async () => files.open, speak: async () => new Uint8Array(4), dictate: () => {}, openExternal: async () => {} },
  })
  let runtime = await boot()
  t.after(async () => { await runtime.close(); rmSync(dir, { recursive: true, force: true }) })
  const call = <K extends CommandName>(name: K, input?: unknown) => runtime.call(name, input) as Promise<Result<Commands[K]['out']>>
  return {
    dir, clock, files, provider, call, get app() { return app }, set share(n: number) { share = n },
    async ok<K extends CommandName>(name: K, input?: unknown): Promise<Commands[K]['out']> { const r = await call(name, input); assert.ok(r.ok, `${name}: ${JSON.stringify(r)}`); return r.data },
    async code(name: CommandName, input?: unknown) { const r = await call(name, input); return r.ok ? 'ok' : r.errorCode },
    /** Queda do processo no meio do uso. */
    async crash() { app.ctx.db.close(); runtime = await boot() },
    train: () => day(app, clock),
    all: (sql: string, ...p: (string | number)[]) => app.ctx.db.prepare(sql).all(...p).map(x => ({ ...x })),
    n: (sql: string, ...p: (string | number)[]) => (app.ctx.db.prepare(sql).get(...p) as { n: number }).n,
    news(id: string, topic: string, extra: Record<string, string | number | null> = {}) {
      const row: Record<string, string | number | null> = {
        id, origin: 'news', title: `Title ${id}`, paragraphs: JSON.stringify([`Secret body ${id}. It ends here.`, 'word '.repeat(300).trim()]), topic, sourceId: 's', sourceLabel: 'Fonte Teste', author: 'Ana', license: 'CC BY',
        url: `https://example.org/${id}`, publishedAt: new Date(clock.now()).toISOString(), addedAt: new Date(clock.now()).toISOString(), ...extra,
      }
      app.ctx.db.prepare(`INSERT INTO library_texts(${Object.keys(row).join()}) VALUES(${Object.keys(row).map(() => '?').join()})`).run(...Object.values(row))
    },
  }
}
const ids = (list: ReadingChoice[]) => list.map(x => x.id)
const TOPICS = ['tech', 'ai', 'travel', 'curiosities']

test('opções só do que já está no Mac, só depois do treino; notícia aparece quando o aluno liga', async t => {
  const r = await open(t)
  assert.deepEqual(await r.ok('readingChoices'), [])
  r.news('n1', 'tech'); r.news('n2', 'ai')
  await r.train()
  assert.deepEqual(ids(await r.ok('readingChoices')), ['casual-1', 'casual-2', 'r1'])
  assert.equal(await r.code('startReading', { choiceId: 'n1' }), 'NOT_FOUND')
  const settings = await r.ok('setNews', { enabled: true, topics: ['ai', 'tech'] })
  assert.deepEqual([settings.news.enabled, [...settings.news.topics].sort()], [true, ['ai', 'tech']])
  assert.deepEqual(ids(await r.ok('readingChoices')).sort(), ['casual-1', 'casual-2', 'n1', 'n2', 'r1'])
  const v = await r.ok('startReading', { choiceId: 'n1' })
  assert.deepEqual([v.origin, v.easy, v.kind, v.questions, v.title], ['news', false, 'daily', [], 'Title n1'])
  assert.deepEqual([v.source?.url, v.source?.author, v.source?.license], ['https://example.org/n1', 'Ana', 'CC BY'])
  assert.deepEqual(await r.ok('readingChoices'), [], 'com um texto aberto não há outra escolha')
  assert.equal((await r.ok('startReading', { choiceId: 'n2' })).readingId, v.readingId)
  assert.equal(r.n('SELECT COUNT(*) n FROM readings'), 1)
  await r.ok('setNews', { enabled: false, topics: ['ai'] })
  assert.equal((await r.ok('startReading')).title, 'Title n1', 'desligar não fecha a leitura aberta')
})

test('abaixo de 95% só entra a versão fácil, com título original e link; sem ela a notícia não aparece', async t => {
  const r = await open(t)
  await r.train()
  await r.ok('setNews', { enabled: true, topics: TOPICS })
  r.share = 94
  r.news('hard', 'tech')
  r.news('soft', 'ai', { easyTitle: 'Simple title', easyParagraphs: JSON.stringify(['EASY text.']) })
  const choices = await r.ok('readingChoices')
  assert.ok(!ids(choices).includes('hard'))
  assert.deepEqual([choices[0]!.id, choices[0]!.easy, choices[0]!.known, choices[0]!.title], ['soft', true, 97, 'Simple title'])
  const v = await r.ok('startReading', { choiceId: 'soft' })
  assert.deepEqual([v.easy, v.paragraphs, v.excerpt], [true, ['EASY text.'], false])
  assert.match(v.source!.label, /Title soft/)
  assert.deepEqual([v.original?.title, v.original?.paragraphs[0], v.original?.excerpt], ['Title soft', 'Secret body soft. It ends here.', false])
  await r.crash()
  assert.deepEqual((await r.ok('startReading')).original, v.original)
})

test('dias de medição 2, 32, 62 e 89: sem opções, e a escolha enviada não troca a medição', async t => {
  const r = await open(t)
  await r.train()
  await r.ok('setNews', { enabled: true, topics: TOPICS })
  r.news('n1', 'tech')
  const own = await r.ok('addOwnText', { title: 'Meu', text: 'My own text.' })
  for (const ordinal of [2, 32, 62, 89]) {
    r.app.ctx.db.exec('DELETE FROM readings')
    r.app.ctx.db.prepare("UPDATE sessions SET ordinal=? WHERE kind='day'").run(ordinal)
    assert.deepEqual(await r.ok('readingChoices'), [], String(ordinal))
    const v = await r.ok('startReading', { choiceId: ordinal === 2 ? 'n1' : own.id })
    assert.deepEqual([v.kind, v.origin, v.title, v.source], ['check', 'app', `Texto ${ordinal}`, null])
    assert.equal(await r.code('saveReadingWord', { readingId: v.readingId, word: 'w500' }), 'NOT_ALLOWED')
    assert.equal(await r.code('explainExcerpt', { readingId: v.readingId, text: 'quiet' }), 'NOT_ALLOWED')
    assert.equal(await r.code('rateReading', { readingId: v.readingId, rating: 'liked' }), 'NOT_ALLOWED')
    assert.equal((await r.ok('endReading', { readingId: v.readingId })).questions.length, 6)
  }
})

test('queda no meio de uma leitura escolhida: volta igual, mesmo com a notícia já apagada da biblioteca', async t => {
  const r = await open(t)
  await r.train()
  await r.ok('setNews', { enabled: true, topics: TOPICS })
  r.news('n1', 'tech')
  const v = await r.ok('startReading', { choiceId: 'n1' })
  for (let i = 0; i < 12; i++) { r.clock.advance(5000); await r.ok('readingBeat', { readingId: v.readingId }); r.app.engine.tick() }
  await r.crash()
  r.app.ctx.db.exec("DELETE FROM library_texts WHERE id='n1'")
  const back = await r.ok('startReading')
  assert.deepEqual({ ...back, activeMs: 0 }, { ...v, activeMs: 0 })
  assert.equal(back.activeMs, MIN)
  assert.equal((await r.ok('endReading', { readingId: v.readingId })).status, 'done')
  assert.equal((await r.ok('getSettings')).news.enabled, true)
})

test('texto escolhido respeita o que resta dos 110 minutos', async t => {
  const r = await open(t)
  await r.train()
  const used = r.n('SELECT SUM(activeMs) n FROM activity_segments')
  r.app.ctx.db.prepare('UPDATE activity_segments SET activeMs=activeMs+? WHERE rowid=(SELECT MIN(rowid) FROM activity_segments)').run(102 * MIN - used)
  const v = await r.ok('startReading', { choiceId: 'casual-1' })
  assert.deepEqual([v.origin, v.budgetMs], ['casual', 8 * MIN])
  r.app.ctx.db.exec('DELETE FROM readings; UPDATE activity_segments SET activeMs=activeMs+420000 WHERE rowid=(SELECT MIN(rowid) FROM activity_segments)')
  assert.deepEqual(await r.ok('readingChoices'), [])
  assert.equal(await r.code('startReading', { choiceId: 'casual-1' }), 'NOT_ALLOWED')
})

test('meu texto: só texto puro, pode voltar noutro dia, e apagar não quebra a leitura aberta nem a feita', async t => {
  const r = await open(t)
  const added = await r.ok('addOwnText', { title: '  ', text: 'First\u0000 line <b>x</b>.\r\n\r\nSecond\u202e   line.\n' })
  assert.deepEqual([added.origin, added.title, added.known], ['own', 'First line <b>x</b>.', 96])
  for (const text of ['', ' \n ', '123 ...', 'x'.repeat(20_001)]) assert.equal(await r.code('addOwnText', { title: 'T', text }), 'INVALID_INPUT', text.slice(0, 5))
  await r.train()
  let v = await r.ok('startReading', { choiceId: added.id })
  assert.deepEqual(v.paragraphs, ['First line <b>x</b>.', 'Second line.'])
  await r.ok('endReading', { readingId: v.readingId })
  tomorrow(r.clock); await r.train()
  tomorrow(r.clock); await r.train()
  v = await r.ok('startReading', { choiceId: added.id })
  assert.equal(v.status, 'reading', 'o mesmo texto continua noutro dia')
  await r.ok('deleteOwnText', { choiceId: added.id })
  assert.equal(await r.code('deleteOwnText', { choiceId: added.id }), 'NOT_FOUND')
  await r.crash()
  assert.deepEqual((await r.ok('startReading')).paragraphs, v.paragraphs, 'a leitura aberta continua')
  assert.equal((await r.ok('endReading', { readingId: v.readingId })).status, 'done')
  await r.ok('getProgress')
  assert.equal(r.n("SELECT COUNT(*) n FROM readings WHERE copy LIKE '%Second line%'"), 0, 'o texto apagado não fica guardado')
  r.news('n1', 'tech')
  assert.equal(await r.code('deleteOwnText', { choiceId: 'n1' }), 'NOT_FOUND')
})

test('vários textos na mesma data até completar o tempo; queda no segundo; releitura quando acabam os novos', async t => {
  const r = await open(t)
  await r.train()
  const read = async (minutes: number, choiceId?: string) => {
    const v = await r.ok('startReading', choiceId ? { choiceId } : undefined)
    for (let i = 0; i < minutes * 12; i++) { r.clock.advance(5000); await r.ok('readingBeat', { readingId: v.readingId }); r.app.engine.tick() }
    await r.ok('endReading', { readingId: v.readingId })
    return v
  }
  const extra = async () => (await r.ok('getToday')).extraReading
  assert.equal((await read(3)).title, 'Texto 1')
  assert.deepEqual(await extra(), { minutes: 12, kind: 'daily', status: 'available' })
  assert.deepEqual(ids(await r.ok('readingChoices')), ['casual-1', 'casual-2', 'e1-1'])
  const second = await r.ok('startReading')
  assert.deepEqual([second.title, second.budgetMs, second.origin], ['Série 1.1', 27 * MIN, 'app'])
  assert.equal(await r.code('startReading', { choiceId: 'casual-1' }), 'ok')
  assert.equal((await r.ok('startReading', { choiceId: 'casual-1' })).readingId, second.readingId, 'um texto aberto por vez')
  await r.crash()
  assert.equal((await r.ok('startReading')).readingId, second.readingId)
  assert.equal((await extra())?.status, 'open')
  await read(4)
  assert.equal((await read(7)).title, 'Série 1.2')
  assert.deepEqual([await extra(), ids(await r.ok('readingChoices'))], [{ minutes: 16, kind: 'daily', status: 'available' }, ['casual-1', 'casual-2']], 'passou da sugestão, a série acabou e ainda pode ler')
  assert.equal((await read(15)).title, 'Papo casual-1')
  assert.deepEqual([(await extra())?.status, (await extra())?.minutes, await r.ok('readingChoices')], ['done', 29, []])
  assert.equal((await r.ok('startReading')).title, 'Papo casual-1', 'sem tempo, volta o último texto lido')
  assert.equal(await r.code('startReading', { choiceId: 'casual-2' }), 'NOT_ALLOWED')
  assert.equal(r.n('SELECT SUM(activeMs) n FROM readings'), 29 * MIN)
  assert.equal((await r.ok('getProgress')).vocabulary.textsRead, 4)

  // Medição: uma só, e nada depois dela.
  tomorrow(r.clock); await r.train()
  const check = await r.ok('startReading')
  assert.equal(check.kind, 'check')
  await r.ok('endReading', { readingId: check.readingId })
  await r.ok('answerReading', { readingId: check.readingId, answers: Array.from({ length: 6 }, (_, i) => ({ id: `q${i}`, option: null })) })
  assert.deepEqual([await r.ok('readingChoices'), (await extra())?.status], [[], 'done'])
  assert.equal((await r.ok('startReading')).readingId, check.readingId)

  tomorrow(r.clock); await r.train()
  for (const title of ['Texto 3', 'Série 3.1', 'Série 3.2']) assert.equal((await read(1)).title, title)
  tomorrow(r.clock); await r.train()
  for (const title of ['Texto 4', 'Série 4.1', 'Série 4.2']) assert.equal((await read(1)).title, title)
  const again = (await r.ok('readingChoices')).find(x => x.origin === 'app')!
  assert.deepEqual([again.title, again.again], ['Texto 1', true])
  assert.equal((await read(1, again.id)).title, 'Texto 1')
  assert.equal((await r.ok('readingChoices')).find(x => x.origin === 'app')!.title, 'Série 1.1')
})

test('palavra guardada abre a fila do próximo treino, dentro das 12 vagas e com até 3 por leitura', async t => {
  const r = await open(t)
  await r.train()
  const v = await r.ok('startReading', { choiceId: 'casual-1' }), save = async (word: string) => (await r.ok('saveReadingWord', { readingId: v.readingId, word })).status
  assert.equal(await save('blockchain'), 'outside')
  assert.equal(await save('w0'), 'known')
  assert.deepEqual([await save('w500'), await save('w500'), await save('w501'), await save('w502'), await save('w503')], ['saved', 'saved', 'saved', 'saved', 'limit'])
  assert.equal((await r.ok('startReading')).savedWords, 3)
  const before = r.n('SELECT COUNT(*) n FROM vocab_cards')
  tomorrow(r.clock); await r.train()
  const fresh = r.all('SELECT wordId FROM vocab_cards ORDER BY rowid').slice(before).map(x => x.wordId)
  assert.ok(fresh.length <= 12, String(fresh.length))
  for (const id of ['v500', 'v501', 'v502']) assert.ok(fresh.includes(id), id)
})

test('opinião: só depois de ler; muda a ordem dos temas e o tamanho da próxima notícia, sem nota nem evidência', async t => {
  const r = await open(t)
  await r.train()
  await r.ok('setNews', { enabled: true, topics: TOPICS })
  for (const topic of TOPICS) { r.news(`${topic}-1`, topic); r.news(`${topic}-2`, topic) }
  const evidence = r.n('SELECT COUNT(*) n FROM evidence')
  const v = await r.ok('startReading', { choiceId: 'travel-1' })
  assert.equal(await r.code('rateReading', { readingId: v.readingId, rating: 'liked' }), 'NOT_ALLOWED')
  await r.ok('endReading', { readingId: v.readingId })
  assert.equal((await r.ok('rateReading', { readingId: v.readingId, rating: 'liked' })).rating, 'liked')
  assert.equal(r.n('SELECT COUNT(*) n FROM evidence'), evidence)
  tomorrow(r.clock); await r.train(); tomorrow(r.clock); await r.train()
  let list = await r.ok('readingChoices')
  assert.equal(list[0]!.id, 'travel-2')
  assert.ok(!ids(list).includes('travel-1'), 'notícia lida não volta')
  const next = await r.ok('startReading', { choiceId: 'travel-2' })
  assert.deepEqual([next.paragraphs.length, next.excerpt], [2, false])
  await r.ok('endReading', { readingId: next.readingId })
  await r.ok('rateReading', { readingId: next.readingId, rating: 'hard' })
  tomorrow(r.clock); await r.train()
  list = await r.ok('readingChoices')
  const short = await r.ok('startReading', { choiceId: list[0]!.id })
  assert.deepEqual([short.paragraphs.length, short.excerpt], [1, true])
})

test('explicar trecho: sai só o trecho e a frase dele; trecho de fora é recusado antes da IA', async t => {
  const r = await open(t)
  await r.train()
  const own = await r.ok('addOwnText', { title: 'T', text: 'Private start. She gave up on it. Private end.' })
  const v = await r.ok('startReading', { choiceId: own.id })
  assert.equal((await r.ok('explainExcerpt', { readingId: v.readingId, text: 'gave up' })).status, 'unavailable', 'sem Claude ligado')
  const sent: unknown[] = []
  r.app.ai.explain = async req => { sent.push(req); return { status: 'ready', notePt: 'desistiu' } }
  assert.deepEqual(await r.ok('explainExcerpt', { readingId: v.readingId, text: ' gave\n up ' }), { status: 'ready', notePt: 'desistiu' })
  assert.deepEqual(sent, [{ text: 'gave up', context: 'She gave up on it.' }])
  for (const text of ['not here', 'x'.repeat(301), ' ']) assert.equal(await r.code('explainExcerpt', { readingId: v.readingId, text }), 'INVALID_INPUT')
  assert.equal(sent.length, 1)
})

test('entradas inválidas não chegam ao engine', async t => {
  const r = await open(t)
  for (const [name, input] of [
    ['startReading', { choiceId: 1 }], ['startReading', { x: 1 }], ['setNews', { enabled: true, topics: ['sports'] }], ['setNews', { enabled: true, topics: ['ai', 'ai'] }], ['setNews', { enabled: 1, topics: [] }],
    ['rateReading', { readingId: 'r', rating: 'ok' }], ['addOwnText', { title: 'x'.repeat(201), text: 'a' }], ['readingChoices', { x: 1 }], ['saveReadingWord', { readingId: 'r', word: '' }],
  ] as [CommandName, unknown][]) assert.equal(await r.code(name, input), 'INVALID_INPUT', name)
})

test('backup e restauração levam os dados novos; os relatórios trazem título, fonte e link, nunca o texto', async t => {
  const r = await open(t)
  await r.train()
  await r.ok('setNews', { enabled: true, topics: ['tech'] })
  r.news('n1', 'tech')
  const own = await r.ok('addOwnText', { title: 'Meu', text: 'My own text.' })
  const v = await r.ok('startReading', { choiceId: 'n1' })
  await r.ok('saveReadingWord', { readingId: v.readingId, word: 'w500' })
  await r.ok('endReading', { readingId: v.readingId })
  await r.ok('rateReading', { readingId: v.readingId, rating: 'liked' })
  for (const format of ['html', 'csv'] as const) {
    r.files.save = join(r.dir, `out.${format}`)
    await r.ok('exportReport', { format })
    const out = readFileSync(r.files.save, 'utf8')
    for (const x of ['Title n1', 'Fonte Teste', 'https://example.org/n1', 'Gostei']) assert.ok(out.includes(x), `${format}: ${x}`)
    assert.doesNotMatch(out, /Secret body|My own text/)
  }
  const tables = ['library_texts', 'readings', 'vocab_saved'], state = () => tables.map(x => r.all(`SELECT * FROM ${x}`))
  const saved = state()
  r.files.save = r.files.open = join(r.dir, 'copia.read90backup')
  await r.ok('exportBackup')
  await r.ok('deleteOwnText', { choiceId: own.id })
  const preview = await r.ok('previewRestore')
  await r.ok('restoreBackup', { token: preview.token })
  assert.deepEqual(state(), saved)
  assert.deepEqual((await r.ok('getSettings')).news.topics, ['tech'])
})

const offline = (seen: string[] = []) => (async (url: string) => { seen.push(url); throw new TypeError('sem rede') }) as unknown as typeof fetch

test('restaurar com notícias ligadas e notícia já vencida funciona: a limpeza só vem depois da conferência', async t => {
  const r = await open(t, offline())
  await r.train()
  await r.ok('setNews', { enabled: true, topics: ['tech'] })
  r.news('velha', 'tech', { addedAt: new Date(r.clock.now() - 13.5 * 86_400_000).toISOString() })
  r.files.save = r.files.open = join(r.dir, 'copia.zip')
  await r.ok('exportBackup')
  r.clock.advance(86_400_000)
  const preview = await r.ok('previewRestore')
  assert.equal(await r.code('restoreBackup', { token: preview.token }), 'ok')
})

test('abrir o banco não toca nas notícias; quem busca é o runtime, depois de aberto', async t => {
  const seen: string[] = [], r = await open(t, offline(seen))
  await r.ok('setNews', { enabled: true, topics: ['tech'] })
  await new Promise(done => setTimeout(done, 50))
  r.news('velha', 'tech', { addedAt: new Date(r.clock.now() - 20 * 86_400_000).toISOString() })
  const other = createApp({ dbPath: join(r.dir, 'read90.sqlite'), dataDir: r.dir, clock: r.clock, random: seeded(1), provider: r.provider, fetch: offline(seen), emit() {} }, vocab)
  seen.length = 0
  await new Promise(done => setTimeout(done, 50))
  assert.deepEqual([r.n("SELECT COUNT(*) n FROM library_texts WHERE id='velha'"), seen.length], [1, 0])
  other.close()
  await r.crash()
  await new Promise(done => setTimeout(done, 50))
  assert.ok(seen.length > 0, 'o app aberto pelo runtime busca')
  assert.equal(r.n("SELECT COUNT(*) n FROM library_texts WHERE id='velha'"), 0)
})

test('apagar o texto próprio limpa também a leitura que ficou aberta numa data anterior', async t => {
  const r = await open(t)
  await r.train()
  const own = await r.ok('addOwnText', { title: 'Diário', text: 'My private diary line.' })
  await r.ok('startReading', { choiceId: own.id })
  tomorrow(r.clock)
  await r.ok('deleteOwnText', { choiceId: own.id })
  assert.equal(r.n("SELECT COUNT(*) n FROM readings WHERE copy LIKE '%private diary%'"), 0)
})
