// Versão 2.3 no app real: texto corrido, mensagem do dia com reescrita, palavras com família e cognato, leitura extra com notícia e texto colado, e atualização de um banco 2.2.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { copyFileSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import test from 'node:test'
import type { ElectronApplication, Page } from 'playwright'
import { createVocab } from '../../src/content/vocab/index.ts'
import { createApp } from '../../src/main/app.ts'
import { SCHEMA_VERSION } from '../../src/main/db/open.ts'
import { rig, stores } from '../fixtures/app.ts'
import type { Rig } from '../fixtures/app.ts'
import { fakeClock, seeded } from '../fixtures/clock.ts'
import { fakeProvider } from '../fixtures/provider.ts'
import { begin, day, play, tomorrow } from '../fixtures/student.ts'
import type { SessionView } from '../../src/shared/api.ts'
import { answer, button, byMouse, enter, expand, mainText, open, pause, plant, profile, root, shot, shown, turned, walk } from './apoio.ts'
import type { Press, Profile } from './apoio.ts'

const vocab = createVocab()
async function days(r: Rig, n: number): Promise<void> {
  for (let i = 0; i < n; i++) {
    if (i) tomorrow(r.clock)
    assert.equal((await day(r.app, r.clock)).screen.type, 'summary')
  }
}
type Shown23 = { id: string; slot: string; itemId: string }
const onScreen = (p: Profile): Shown23 => p.query<Shown23>("SELECT p.id, p.slot, p.itemId FROM sessions s JOIN presentations p ON p.id=json_extract(s.state,'$.pid') WHERE s.status<>'COMPLETED'")[0]!
const atSlot = (p: Profile, slot: string) => (s: string) => s === 'item' && onScreen(p).slot === slot
const ISSUES = { version: '1' as const, issues: [{ code: 'TENSE_PAST', quote: null, advicePt: 'Confira o tempo do verbo.' }, { code: 'ARTICLE', quote: null, advicePt: 'Falta um artigo.' }] }
const ADVICE = ['Confira o tempo do verbo.', 'Falta um artigo.']
const field = (page: Page) => page.locator('#answer')
const revise = (page: Page) => page.locator('.revise li').allInnerTexts()
async function quit(app: ElectronApplication): Promise<void> {
  const gone = once(app.process(), 'exit')
  app.process().kill('SIGTERM')
  await gone
}
/** Escreve fora do gabarito: só o Claude decide. */
async function write(page: Page, text: string, press: Press): Promise<void> {
  await field(page).fill(text)
  await press(button(page, 'Verificar'))
}

test('treino 6: palavras com família e cognato, depois texto corrido com perguntas seguidas', { timeout: 420_000 }, async t => {
  const p = profile(), r = rig({ ai: true, vocab })
  await days(r, 5)
  tomorrow(r.clock)
  const { page } = await open(t, p.env(plant(p, r)))
  const press = byMouse(page)
  await enter(page)

  // Palavras: responde certo pela tela.
  await walk(page, p, { press, until: s => s === 'word' })
  let family = 0, cognates = 0
  for (let i = 0; i < 400 && await shown(page) === 'word'; i++) {
    const options = page.locator('.senses button'), recall = page.getByLabel('Palavra em inglês')
    if (await recall.isVisible()) {
      const text = await mainText(page), w = [...Array(89).keys()].flatMap(d => vocab.words(d + 1)).find(x => text.includes(x.recallPt))
      assert.ok(w, text)
      assert.equal(await page.locator('.family').count(), 0, 'família só no retorno')
      await recall.fill(w.recallForm)
      await press(button(page, 'Verificar'))
    } else if (await options.count()) {
      const lemma = await page.locator('.lemma').innerText(), labels = (await options.allInnerTexts()).map(x => x.replace(/^\d\s*/, ''))
      const cognate = [...Array(89).keys()].flatMap(d => vocab.cognates!(d + 1)).find(x => x.lemma === lemma && labels.includes(x.meaningPt))
      const w = cognate ?? [...Array(89).keys()].flatMap(d => vocab.words(d + 1)).find(x => x.lemma === lemma && labels.includes(x.meaningPt))
      assert.ok(w, `${lemma}: ${labels}`)
      assert.equal(await page.locator('.family').count(), 0, 'família só no retorno')
      if (cognate && !cognates++) await shot(page, '23-cognato')
      await press(options.nth(labels.indexOf(w.meaningPt)))
      await page.getByRole('heading', { name: 'Certo' }).waitFor()
    } else {
      if (await page.getByText('Da mesma família').isVisible()) {
        assert.ok(await page.locator('.family li').count() > 0)
        if (!family++) await shot(page, '23-familia')
      }
      await press(button(page, 'Continuar'))
    }
  }
  assert.ok(cognates > 0, 'nenhum cognato apareceu')
  assert.ok(family > 0, 'nenhuma família apareceu')
  assert.ok(p.query("SELECT 1 FROM vocab_events WHERE wordId LIKE 'k-%' AND correct=1").length > 0)

  // Texto corrido: todas as perguntas do mesmo texto, uma depois da outra.
  const seen: { place: string; passage: string }[] = []
  await walk(page, p, {
    press,
    until: async s => {
      if (s !== 'item') return false
      const place = /Questão \d+ de \d+/.exec(await page.locator('main').innerText())?.[0]
      if (!place) return seen.length > 0
      if (!seen.length) await shot(page, '23-texto-corrido')
      if (seen.at(-1)?.place !== place) seen.push({ place, passage: await page.locator('.passage').innerText() })
      return false
    },
  })
  t.diagnostic(seen.map(x => x.place).join(', '))
  // Mais de um texto pode vir em seguida; cada um vai da primeira à última pergunta, sem outro no meio.
  const texts = Map.groupBy(seen, x => x.passage)
  assert.ok(texts.size >= 1)
  assert.deepEqual(seen.map(x => x.place), [...texts.values()].flatMap(x => x.map((_, i) => `Questão ${i + 1} de ${x.length}`)))
})

/** Terceiro treino, parado na mensagem do dia. */
async function atMessage(r: Rig): Promise<void> {
  await days(r, 2)
  tomorrow(r.clock)
  const slot = (id: string) => (r.app.ctx.db.prepare('SELECT slot FROM presentations WHERE id=?').get(id) as { slot: string }).slot
  const v = await play(r.app, r.clock, begin(r.app), { until: x => x.screen.type === 'item' && slot(x.screen.item.presentationId) === 'message' })
  assert.equal(v.screen.type, 'item')
}
test('mensagem do dia: correção, reescrita com o texto do aluno e os ajustes, e fechar no meio sem perder nada', { timeout: 300_000 }, async t => {
  const p = profile({ default: { verdict: ISSUES } }), r = rig({ ai: true, vocab })
  await atMessage(r)
  const now = plant(p, r), text = 'I am writing to say that everything is fine here today. Thank you very much!'
  let { app, page } = await open(t, p.env(now))
  let press = byMouse(page)
  await enter(page)
  const first = onScreen(p)
  await shot(page, '23-mensagem')
  await write(page, text, press)
  await button(page, 'Reescrever').waitFor()
  for (const a of ADVICE) await page.locator('.points li').filter({ hasText: a }).waitFor()
  await shot(page, '23-correcao')
  await press(button(page, 'Reescrever'))
  await page.getByText('Reescreva seu texto', { exact: true }).waitFor()
  assert.equal(await field(page).inputValue(), text)
  assert.deepEqual(await revise(page), ADVICE)
  await shot(page, '23-reescrita')
  // Fecha logo depois de digitar, sem esperar o rascunho aparecer como salvo.
  await field(page).fill(`${text} See you soon.`)
  await quit(app)
  assert.equal(p.query<{ draft: string }>(`SELECT draft FROM presentations WHERE id='${first.id}'`)[0]!.draft, `${text} See you soon.`)
  ;({ app, page } = await open(t, p.env(now)))
  press = byMouse(page)
  await enter(page)
  await page.getByText('Reescreva seu texto', { exact: true }).waitFor()
  assert.equal(onScreen(p).id, first.id)
  assert.equal(await field(page).inputValue(), `${text} See you soon.`)
  assert.deepEqual(await revise(page), ADVICE)
  await press(button(page, 'Verificar'))
  await button(page, 'Continuar').waitFor()
  assert.equal(await button(page, 'Reescrever').count(), 0)
  assert.deepEqual(p.query(`SELECT attemptNo, text FROM attempts WHERE presentationId='${first.id}' ORDER BY attemptNo`), [{ attemptNo: 1, text }, { attemptNo: 2, text: `${text} See you soon.` }])
  assert.equal(p.query(`SELECT 1 FROM evidence WHERE presentationId='${first.id}' AND current=1 AND firstTry=1`).length, 1)

  await press(button(page, 'Continuar'))
  assert.notEqual(onScreen(p)?.id, first.id, 'o treino segue')
  assert.equal(p.query("SELECT 1 FROM presentations WHERE slot='rewrite'").length, 0)
})

test('correção atrasada: não mexe na tela em curso; a reescrita entra depois, uma vez', { timeout: 300_000 }, async t => {
  const p = profile({ default: { verdict: ISSUES } }), r = rig({ ai: true, vocab })
  await atMessage(r)
  const { page } = await open(t, p.env(plant(p, r)))
  const press = byMouse(page)
  await enter(page)
  const first = onScreen(p), ask = await page.getByRole('heading', { level: 1 }).innerText(), text = 'Hello! I am late today, but I will be there soon. Thank you!'
  p.script({ default: { delayMs: 20_000, verdict: ISSUES } })
  await field(page).fill(text)
  await press(button(page, 'Verificar'))
  await page.getByText('Corrigindo sua resposta').waitFor()
  // A tela não oferece adiar; o comando existe no motor e leva ao mesmo estado de uma correção que chega tarde.
  const s = p.query<{ id: string; revision: number }>(`SELECT id, revision FROM sessions WHERE id=(SELECT sessionId FROM presentations WHERE id='${first.id}')`)[0]!
  const late = await page.evaluate(i => window.read90.call('deferGrade', i), { commandId: randomUUID(), sessionId: s.id, expectedRevision: s.revision, presentationId: first.id })
  assert.ok(late.ok, JSON.stringify(late))
  await page.reload()
  await enter(page)
  await walk(page, p, { press, until: s => s === 'item' })
  const judged = () => p.query(`SELECT 1 FROM grades g JOIN attempts a ON a.id=g.attemptId WHERE a.presentationId='${first.id}' AND g.current=1 AND g.status='judged'`).length
  assert.equal(judged(), 0, 'a correção chegou cedo demais para o teste')
  const here = onScreen(p).id, before = await mainText(page)
  for (let i = 0; i < 200 && !judged(); i++) await pause(250)
  assert.equal(judged(), 1)
  await pause(1500)
  assert.equal(onScreen(p).id, here)
  assert.equal(await mainText(page), before, 'a tela em curso não muda')
  p.script({ default: { verdict: ISSUES } })
  await walk(page, p, { press, steps: 400, until: atSlot(p, 'rewrite') })
  await page.getByText('Reescreva seu texto', { exact: true }).waitFor()
  assert.equal(await page.getByRole('heading', { level: 1 }).innerText(), ask)
  assert.equal(await field(page).inputValue(), text)
  assert.deepEqual(await revise(page), ADVICE)
  await write(page, `${text} Bye.`, press)
  // Uma chamada lenta iniciada antes da troca ainda pode estar na frente.
  await button(page, 'Continuar').waitFor({ timeout: 45_000 })
  let more = 0
  await walk(page, p, { press, until: s => s === 'item' && ++more > 5 })
  assert.equal(p.query("SELECT 1 FROM presentations WHERE slot='rewrite'").length, 1)
})

// O tema sai do texto e a escolha mostra uma notícia por tema: aqui, IA e tecnologia.
const HARD = 'The committee scrutinized unprecedented artificial intelligence discrepancies before Anna Reed published her findings. '
const PLAIN = 'The man was at home and he had a good day with the family. '
const EASY = 'Anna Reed looked at the work. She was with the family and she had a good day. '
const saved = [84, 85, 86, 87].flatMap(d => vocab.words(d)).find(w => !w.cognate && /^[a-z]{4,}$/.test(w.lemma) && vocab.find(w.lemma)?.id === w.id)!
const feed = (now: string, slug: string, title: string, text: string) => `<?xml version="1.0"?><feed><title>F</title><entry><published>${new Date(Date.parse(now) - 86_400_000).toISOString()}</published>
<link rel="alternate" type="text/html" href="https://theconversation.com/${slug}"/><title>${title}</title><content type="html">&lt;p&gt;${text}&lt;/p&gt;</content><author><name>Ana Prado, Professor</name></author></entry></feed>`

test('leitura extra: ligar notícias, versão fácil e original, guardar palavra, explicar trecho, outro texto e texto colado', { timeout: 300_000 }, async t => {
  const easy = { title: 'Anna Reed and the work', paragraphs: [EASY.repeat(4).trim(), `${EASY.repeat(3)}Here is one new word: ${saved.lemma}.`] }
  const p = profile({ default: { easy, note: { notePt: 'Quer dizer que ela olhou o trabalho com atenção.' } } }), r = rig({ ai: true, vocab })
  await days(r, 1)
  // O aluno já sabe as palavras dos dias 1 a 80.
  const { db } = r.app.ctx, s = db.prepare('SELECT id, programId FROM sessions').get() as { id: string; programId: string }
  const known = db.prepare("INSERT INTO vocab_events VALUES(?,?,?,?,?,'meaning','x',1,'Good','2026-01-01T00:00:00.000Z')")
  for (const w of [...Array(80).keys()].flatMap(d => vocab.words(d + 1))) known.run(`t-${w.id}`, `t-${w.id}`, s.programId, s.id, w.id)
  db.prepare("INSERT OR IGNORE INTO vocab_cards SELECT programId, 'v-family', '2026-01-01T00:00:00.000Z', state, dueAt, schedulerVersion FROM vocab_cards LIMIT 1").run()
  const now = plant(p, r), net = mkdtempSync(join(tmpdir(), 'read90-rede-'))
  writeFileSync(join(net, 'pedidos.txt'), '')
  writeFileSync(join(net, 'respostas.json'), JSON.stringify({
    'https://theconversation.com/topics/artificial-intelligence-ai-90/articles.atom': feed(now, 'hard-1', 'Unprecedented algorithmic discrepancies', HARD.repeat(12)),
    'https://theconversation.com/us/technology/articles.atom': feed(now, 'plain-1', 'A good day at home', `${PLAIN.repeat(9)}He had a computer.`),
  }))
  const requests = () => readFileSync(join(net, 'pedidos.txt'), 'utf8').split('\n').filter(Boolean)
  const env = { ...p.env(now), READ90_REDE: net }, network = ['-r', join(root, 'tests/e2e/rede-falsa.cjs')]
  let { app, page } = await open(t, env, network)
  let press = byMouse(page)
  await page.locator('#extra-reading').waitFor()
  assert.deepEqual(requests(), [], 'desligado não toca a rede')
  await button(page, 'Preferências').click()
  await expand(page, 'Notícias reais')
  const news = page.getByRole('switch', { name: 'Buscar notícias novas' })
  await news.click()
  await turned(news, true)
  for (let i = 0; i < 150 && !p.query('SELECT 1 FROM library_texts WHERE easyParagraphs IS NOT NULL').length; i++) await pause(200)
  assert.deepEqual(p.query('SELECT title, easyTitle FROM library_texts ORDER BY title'), [{ title: 'A good day at home', easyTitle: null }, { title: 'Unprecedented algorithmic discrepancies', easyTitle: easy.title }])
  assert.equal(requests().length, 8, 'uma busca por fonte')
  // Assunto escrito à mão: o Claude pesquisa, só com a ferramenta de busca, e o texto entra na escolha.
  const found = { title: 'A new tool for people who write code', paragraphs: ['A company showed a new tool today. It helps people who write code.'], url: 'https://example.com/tool', site: 'Example News', date: now.slice(0, 10) }
  p.script({ default: { search: { articles: [found] }, easy, note: { notePt: 'Quer dizer que ela olhou o trabalho com atenção.' } } })
  await page.getByLabel('O que você quer ler?').fill('inteligência artificial e programação')
  await page.keyboard.press('Enter')
  for (let i = 0; i < 150 && !p.query("SELECT 1 FROM library_texts WHERE sourceId='search'").length; i++) await pause(200)
  const searched = p.calls().filter(c => c.kind === 'inference' && c.stdin!.includes('"request"'))
  assert.equal(searched.length, 1)
  assert.equal(JSON.parse(searched[0]!.stdin!).request, 'inteligência artificial e programação')
  const tools = (argv: string[]) => [argv[argv.indexOf('--tools') + 1], argv[argv.indexOf('--allowedTools') + 1]]
  assert.deepEqual(tools(searched[0]!.argv!), ['WebSearch', 'WebSearch'])
  assert.ok(p.calls().filter(c => c.kind === 'inference' && c !== searched[0] && !c.stdin!.includes('"request"')).every(c => c.argv![c.argv!.indexOf('--tools') + 1] === ''), 'nenhuma outra chamada tem ferramenta')
  await shot(page, '23-preferencias-noticias')
  await button(page, 'Hoje').click()

  const choose = async (name: RegExp) => {
    await page.getByRole('heading', { name: 'O que você quer ler?' }).waitFor()
    await page.getByRole('radio', { name }).check()
    await press(button(page, 'Ler'))
    await page.locator('.article').waitFor()
  }
  await page.locator('#extra-reading').click()
  await page.getByRole('radio', { name: /A good day at home/ }).waitFor()
  await page.getByRole('radio', { name: /A new tool for people who write code/ }).waitFor()
  await shot(page, '23-escolha')
  await choose(/Anna Reed and the work.*versão fácil/)
  await page.getByText('Versão fácil feita pelo Claude.').waitFor()
  await shot(page, '23-noticia-facil')
  await press(button(page, 'Ver o original'))
  await page.getByRole('heading', { level: 1, name: 'Unprecedented algorithmic discrepancies' }).waitFor()
  assert.match(await page.locator('.passage').innerText(), /scrutinized/)
  await press(button(page, 'Voltar à versão fácil'))
  assert.doesNotMatch(await page.locator('.passage').innerText(), /scrutinized/)
  assert.match(await page.locator('.source').innerText(), /The Conversation: Unprecedented algorithmic discrepancies.*Ana Prado.*CC BY-ND/)

  await press(page.locator('.passage [data-w]').filter({ hasText: new RegExp(`^${saved.lemma}$`) }))
  await press(button(page, 'Guardar para revisar'))
  await page.locator('.near').filter({ hasText: 'Guardada para revisar.' }).waitFor()
  await press(page.locator('.passage [data-w]').filter({ hasText: /^family$/ }).first())
  await press(button(page, 'Guardar para revisar'))
  await page.locator('.near').filter({ hasText: 'Já está nas suas palavras.' }).waitFor()
  assert.deepEqual(p.query('SELECT wordId FROM vocab_saved'), [{ wordId: saved.id }])

  // Seleciona com o mouse, da primeira à sexta palavra.
  const word = (i: number) => page.locator(`.passage [data-w="${i}"]`)
  await word(0).scrollIntoViewIfNeeded()
  const [a, b] = [(await word(0).boundingBox())!, (await word(5).boundingBox())!]
  await page.mouse.move(a.x + 1, a.y + a.height / 2)
  await page.mouse.down()
  await page.mouse.move(b.x + b.width - 1, b.y + b.height / 2, { steps: 8 })
  await page.mouse.up()
  const explained = () => p.calls().filter(c => c.kind === 'inference' && c.stdin!.includes('"excerpt"'))
  await press(button(page, 'Explicar trecho'))
  await page.getByText('Quer dizer que ela olhou o trabalho com atenção.').waitFor()
  await shot(page, '23-explicar')
  assert.deepEqual(explained().map(c => JSON.parse(c.stdin!)), [{ excerpt: 'Anna Reed looked at the work', context: 'Anna Reed looked at the work.' }])
  await press(button(page, 'Fechar'))

  await press(button(page, 'Terminei de ler'))
  await page.getByText('1 palavra guardada para revisar.').waitFor()
  await press(button(page, 'Gostei'))
  await page.getByRole('button', { name: 'Gostei', pressed: true }).waitFor()
  await shot(page, '23-fim-da-leitura')
  await press(button(page, 'Ler outro texto'))
  await choose(/A good day at home/)
  await page.getByText(/Fonte: The Conversation, por Ana Prado/).waitFor()
  assert.equal(await page.getByText('Versão fácil feita pelo Claude.').count(), 0, 'acima de 95% entra o original')
  await press(button(page, 'Terminei de ler'))

  await press(button(page, 'Ler outro texto'))
  await button(page, 'Colar um texto').click()
  await page.getByLabel('Título').fill('My post')
  await page.getByLabel('Texto em inglês').fill('tbh I kinda like this game.\n<img src=x onerror="window.vazou=1"> It is fun with friends.')
  await shot(page, '23-colar')
  await press(button(page, 'Guardar texto'))
  await choose(/My post/)
  await page.getByText('Texto colado por você.').waitFor()
  assert.match(await page.locator('.passage').innerText(), /tbh I kinda like this game/)
  assert.deepEqual(await page.evaluate(() => [document.querySelectorAll('.passage img').length, 'vazou' in window]), [0, false])
  await press(button(page, 'Terminei de ler'))
  await press(page.getByRole('main').getByRole('button', { name: 'Voltar para Hoje' }))
  assert.deepEqual(p.query('SELECT origin, easy, status, rating FROM readings ORDER BY rowid'), [
    { origin: 'news', easy: 1, status: 'done', rating: 'liked' }, { origin: 'news', easy: 0, status: 'done', rating: null }, { origin: 'own', easy: 0, status: 'done', rating: null }])
  assert.deepEqual([p.query('SELECT 1 FROM sessions').length, requests().length], [1, 8])
  await quit(app)

  // No treino 2, dia de prova, as palavras vêm depois da prova: a guardada é a primeira nova.
  ;({ app, page } = await open(t, { ...p.env(new Date(Date.parse(now) + 86_400_000).toISOString()), READ90_REDE: net }, network))
  press = byMouse(page)
  await enter(page)
  await walk(page, p, { press, steps: 400, until: async s => s === 'word' && await page.getByText('Palavra nova').isVisible() })
  assert.equal(await page.locator('.lemma').innerText(), saved.lemma)
})

const readAll = (path: string, columns?: Record<string, string>) => {
  const db = new DatabaseSync(path, { readOnly: true })
  try {
    const names = columns ? Object.keys(columns) : (db.prepare("SELECT name FROM sqlite_schema WHERE type='table' ORDER BY name").all() as { name: string }[]).map(x => x.name)
    const cols = columns ?? Object.fromEntries(names.map(n => [n, (db.prepare(`PRAGMA table_info(${n})`).all() as { name: string }[]).map(c => c.name).join(',')]))
    return { cols, rows: Object.fromEntries(names.map(n => [n, JSON.stringify(db.prepare(`SELECT ${cols[n]} FROM ${n} ORDER BY rowid`).all())])) }
  } finally { db.close() }
}
/** READ90_BANCO troca o banco sintético por uma cópia de outro banco 2.2; READ90_AGORA diz quando abrir. */
const source = process.env.READ90_BANCO ?? join(root, 'tests/fixtures/banco-2.2.sqlite'), when = process.env.READ90_AGORA ?? '2026-03-12T12:55:00.000Z'
test('atualização: banco 2.2 com treino pausado abre na 2.3 sem mudar um dado, com cópia antes da migração, e o treino continua', { timeout: 420_000 }, async t => {
  const p = profile(), path = join(p.dataDir, 'read90.sqlite')
  copyFileSync(source, path)
  const old = readAll(path), paused = p.query<{ id: string; activeMs: number; ordinal: number }>("SELECT id, activeMs, ordinal FROM sessions WHERE status='PAUSED'")[0]!
  const at = onScreen(p), draft = p.query<{ draft: string }>(`SELECT draft FROM presentations WHERE id='${at.id}'`)[0]!.draft
  assert.equal(p.query<{ user_version: number }>('PRAGMA user_version')[0]!.user_version, 4)
  const { app, page } = await open(t, p.env(when))
  const press = byMouse(page)
  await page.locator('#start').waitFor()
  assert.match(await page.locator('#start').innerText(), new RegExp(`^Retomar dia ${paused.ordinal} `))
  assert.equal(p.query<{ user_version: number }>('PRAGMA user_version')[0]!.user_version, SCHEMA_VERSION)
  const now = readAll(path, old.cols)
  // A agenda de revisão (2.7.4) e o que cada resposta prova sobre a habilidade são refeitos uma vez, sem tocar em respostas nem notas.
  const agenda = ['cards', 'review_events', 'diagnostic_observations', 'diagnostic_probes', 'meta']
  for (const table of Object.keys(old.cols)) if (!agenda.includes(table)) assert.equal(now.rows[table] === old.rows[table], true, `${table} mudou na atualização`)
  assert.deepEqual(p.query("SELECT count(*) n FROM cards WHERE schedulerVersion NOT LIKE '%first-of-day'"), [{ n: 0 }])
  assert.deepEqual(p.query('PRAGMA integrity_check'), [{ integrity_check: 'ok' }])
  assert.deepEqual(p.query('PRAGMA foreign_key_check'), [])
  const copies = readdirSync(join(p.dataDir, 'backups')).filter(f => f.includes('pre-migracao-v4'))
  assert.equal(copies.length, 1, `cópias: ${copies}`)
  assert.deepEqual(readAll(join(p.dataDir, 'backups', copies[0]!)), old, 'a cópia é o banco de antes')

  await enter(page)
  assert.equal(onScreen(p).id, at.id)
  if (draft && await field(page).count()) assert.equal(await field(page).inputValue(), draft)
  assert.ok(p.query<{ activeMs: number }>(`SELECT activeMs FROM sessions WHERE id='${paused.id}'`)[0]!.activeMs >= paused.activeMs)
  if (await shown(page) === 'item') await answer(page, p, 'right', press)
  await walk(page, p, { press, steps: 400, until: s => s === 'summary' })
  assert.deepEqual(p.query(`SELECT status FROM sessions WHERE id='${paused.id}'`), [{ status: 'COMPLETED' }])
  await quit(app)

  // O dia seguinte inteiro, pelo motor da 2.3 com relógio falso.
  const clock = fakeClock(new Date(Date.parse(when) + 3_600_000).toISOString())
  const next = createApp({ dbPath: path, dataDir: p.dataDir, clock, random: seeded(1), provider: fakeProvider(), emit: () => {} }, vocab)
  t.after(() => next.close())
  stores.set(next, vocab)
  tomorrow(clock)
  const after = await day(next, clock)
  assert.deepEqual([after.screen.type, after.ordinal], ['summary', paused.ordinal + 1])
})

test('textos que voltam: trocar um texto, reler ouvindo no dia seguinte e sozinho no quarto dia', { timeout: 300_000 }, async t => {
  const r = rig({ ai: true, vocab }), slot = (id: string) => (r.app.ctx.db.prepare('SELECT slot FROM presentations WHERE id=?').get(id) as { slot: string }).slot
  const at = (...slots: string[]) => (x: SessionView) => x.screen.type === 'item' && slots.includes(slot(x.screen.item.presentationId))
  await days(r, 4)
  tomorrow(r.clock)
  // Quinto treino, no texto novo do dia: dá para trocar.
  let v = await play(r.app, r.clock, begin(r.app), { until: at('long') })
  assert.equal(v.screen.type, 'item')
  // Releituras: cada texto volta uma vez com áudio e uma vez sozinho, em datas diferentes, e só a segunda pode ter pergunta.
  const rows = r.app.ctx.db.prepare(`SELECT p.familyId f, p.slot, p.guided, s.startLocalDate d, (SELECT count(*) FROM attempts a WHERE a.presentationId=p.id) n FROM presentations p JOIN sessions s ON s.id=p.sessionId
    WHERE p.slot IN ('long','reread','long-again') ORDER BY p.presentedAt`).all() as { f: string; slot: string; guided: number; d: string; n: number }[]
  const first = new Map(rows.filter(x => x.slot === 'long').map(x => [x.f, rows.find(y => y.f === x.f)!.d]))
  const gap = (x: { f: string; d: string }) => (Date.parse(x.d) - Date.parse(first.get(x.f)!)) / 86_400_000
  const heard = rows.filter(x => x.slot === 'reread'), alone = rows.filter(x => x.slot === 'long-again')
  t.diagnostic(`textos ${first.size}, ouvindo ${heard.map(gap)}, sozinho ${alone.map(gap)}`)
  assert.ok(heard.length && alone.length)
  assert.ok(heard.every(x => gap(x) >= 1 && gap(x) < 3 && x.n === 0) && alone.every(x => gap(x) >= 3))
  for (const list of [heard, alone]) assert.equal(new Set(list.map(x => x.f)).size, list.length, 'cada releitura acontece uma vez')
  const p = profile(), now = plant(p, r)
  const { page } = await open(t, p.env(now)), press = byMouse(page)
  await enter(page)
  const passage = page.locator('.passage'), old = await passage.innerText()
  await shot(page, '28-trocar-texto')
  await press(button(page, 'Trocar de texto'))
  await page.waitForFunction(x => document.querySelector('.passage')?.textContent && (document.querySelector('.passage') as HTMLElement).innerText !== x, old)
  assert.deepEqual(p.query("SELECT invalidReason, (SELECT count(*) FROM attempts a WHERE a.presentationId=p.id) n FROM presentations p WHERE state='INVALID'"), [{ invalidReason: 'texto trocado pelo aluno', n: 0 }])
  assert.equal(p.query('SELECT 1 FROM evidence e JOIN presentations p ON p.id=e.presentationId WHERE p.invalidReason IS NOT NULL').length, 0)


  // Telas das duas releituras.
  const q = rig({ ai: true, vocab })
  const kind = (id: string) => (q.app.ctx.db.prepare('SELECT slot FROM presentations WHERE id=?').get(id) as { slot: string }).slot
  await days(q, 1)
  tomorrow(q.clock)
  v = await play(q.app, q.clock, begin(q.app), { until: x => x.screen.type === 'item' && kind(x.screen.item.presentationId) === 'reread' })
  assert.equal(v.screen.type, 'item')
  const p2 = profile(), when = plant(p2, q), again = (await open(t, p2.env(when))).page
  await enter(again)
  await again.getByRole('heading', { name: 'Releia este texto ouvindo.' }).waitFor()
  await button(again, 'Ouvir o texto').or(button(again, 'Parar')).first().waitFor()
  assert.equal(await again.locator('#answer, .options').count(), 0)
  await shot(again, '28-reler-ouvindo')
  const id = onScreen(p2).id
  await byMouse(again)(button(again, 'Continuar'))
  assert.notEqual(onScreen(p2)?.id, id, 'o treino segue')
  assert.equal(p2.query(`SELECT 1 FROM evidence WHERE presentationId='${id}'`).length, 0)
})

test('texto relido sozinho é contado em inglês, sem ele na tela', { timeout: 300_000 }, async t => {
  const q = rig({ ai: true, vocab }), kind = (id: string) => (q.app.ctx.db.prepare('SELECT slot FROM presentations WHERE id=?').get(id) as { slot: string }).slot
  await days(q, 7)
  tomorrow(q.clock)
  const v = await play(q.app, q.clock, begin(q.app), { until: x => x.screen.type === 'item' && kind(x.screen.item.presentationId) === 'retell' })
  assert.equal(v.screen.type, 'item')
  const p = profile(), when = plant(p, q), { page } = await open(t, p.env(when))
  await enter(page)
  await page.getByRole('heading', { name: /^Agora sem o texto: conte a um amigo/ }).waitFor()
  assert.equal(await page.locator('.passage').count(), 0)
  assert.equal(await page.locator('#answer').count(), 1)
  await shot(page, '28-contar-em-ingles')
})
