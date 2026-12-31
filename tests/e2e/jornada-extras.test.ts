// Palavras, leitura extra e professor no app real. O professor fala só com a CLI falsa.
import assert from 'node:assert/strict'
import test from 'node:test'
import type { Page } from 'playwright'
import type { SessionView } from '../../src/shared/api.ts'
import { verdictFor } from '../fixtures/provider.ts'
import { createVocab } from '../../src/content/vocab/index.ts'
import { rig } from '../fixtures/app.ts'
import type { Rig } from '../fixtures/app.ts'
import { begin, day, itemIn, play, tomorrow } from '../fixtures/student.ts'
import { button, byMouse, emit, enter, lapse, mainText, open, pause, plant, profile, shot, shown, turned, walk, putMusic } from './apoio.ts'
import type { Profile } from './apoio.ts'

const vocab = createVocab()
const words = Array.from({ length: 89 }, (_, i) => [...vocab.words(i + 1), ...vocab.cognates!(i + 1)]).flat()
async function days(r: Rig, n: number): Promise<void> {
  for (let i = 0; i < n; i++) {
    if (i) tomorrow(r.clock)
    assert.equal((await day(r.app, r.clock)).screen.type, 'summary')
  }
}

test('palavras: apresentar, escolher o sentido e escrever, com correção na tela, dúvida e registro no banco', { timeout: 240_000 }, async t => {
  const p = profile(), r = rig({ vocab, ai: true })
  await days(r, 5)
  tomorrow(r.clock)
  const now = plant(p, r)
  const events = () => p.query<{ step: string; answer: string; correct: number | null }>(`SELECT step, answer, correct FROM vocab_events WHERE at>='${now}' ORDER BY rowid`)
  const { page } = await open(t, p.env(now))
  const press = byMouse(page), steps = new Set<string>()
  await enter(page)
  await walk(page, p, { press, until: s => s === 'word' })
  let missed = false
  const doubtButton = button(page, 'Tirar uma dúvida'), question = page.getByLabel('Sua dúvida, em português')
  const doubts = () => p.calls().filter(c => c.kind === 'inference' && c.stdin!.includes('"question"')).map(c => JSON.parse(c.stdin!) as { stimulus: string; answer: string | null })
  const state = () => JSON.stringify([events(), p.query('SELECT * FROM vocab_cards'), p.query('SELECT state FROM sessions ORDER BY rowid DESC LIMIT 1').map(s => JSON.parse(s.state as string).words.at)])
  /** Pergunta com Enter: a resposta aparece, a palavra continua na tela e nada é registrado. */
  const ask = async (name: string) => {
    const before = state(), heading = await page.getByRole('heading', { level: 1 }).innerText(), sent = doubts().length
    await press(doubtButton)
    await question.fill('Quando uso essa palavra?')
    await page.keyboard.press('Enter')
    await page.getByText('Artigo é a palavrinha').waitFor()
    assert.equal(await page.getByRole('heading', { level: 1 }).innerText(), heading, 'Enter no campo não continua')
    assert.equal(state(), before)
    assert.equal(doubts().length, sent + 1)
    await question.scrollIntoViewIfNeeded()
    await shot(page, `${name}-claro`)
    await page.evaluate(() => document.documentElement.classList.add('night'))
    await shot(page, `${name}-escuro`)
    await page.evaluate(() => document.documentElement.classList.remove('night'))
  }
  let askedNew = false, askedBack = false
  /** No retorno: pergunta uma vez, e a conversa não passa para a palavra seguinte. */
  const back = async () => {
    await doubtButton.waitFor()
    if (askedBack) return
    askedBack = true
    await ask('palavra-duvida-retorno')
    assert.ok(doubts().at(-1)!.answer, 'a resposta dada vai junto')
    await press(button(page, 'Continuar'))
    await page.locator('.talk').waitFor({ state: 'detached' })
  }
  /** Durante a pergunta não há botão, e o motor recusa mesmo se pedirem. */
  let refused = false
  const closed = async () => {
    assert.equal(await doubtButton.count(), 0)
    if (refused) return
    refused = true
    const [open] = p.query<{ state: string }>('SELECT state FROM sessions ORDER BY rowid DESC LIMIT 1').map(s => JSON.parse(s.state).words as { at: number; queue: { id: string }[] })
    const sent = doubts().length
    const reply = await page.evaluate(wordId => (window as unknown as { read90: { call(n: string, i: object): Promise<{ ok: boolean }> } }).read90.call('askDoubt', { wordId, question: 'Qual é?', history: [] }), open!.queue[open!.at]!.id)
    assert.equal(reply.ok, false)
    assert.equal(doubts().length, sent)
  }
  for (let i = 0; i < 400 && await shown(page) === 'word'; i++) {
    const field = page.getByLabel('Palavra em inglês'), options = page.getByRole('group', { name: 'O que a palavra significa nesta frase?' })
    if (await button(page, 'Continuar').isVisible()) {
      if (await page.getByText('Palavra nova').isVisible()) { if (!steps.has('present')) await shot(page, 'palavra-nova'); steps.add('present') }
      if (!askedNew && await page.getByText('Palavra nova').isVisible()) { await ask('palavra-duvida-nova'); askedNew = true }
      await press(button(page, 'Continuar'))
      continue
    }
    await closed()
    const text = await mainText(page)
    if (await field.isVisible()) {
      const w = words.find(x => text.includes(x.recallPt))
      assert.ok(w, text)
      assert.doesNotMatch(text.toLowerCase(), new RegExp(`\\b${w.recallForm.toLowerCase()}\\b`), 'a resposta não aparece antes')
      if (!steps.has('recall')) await shot(page, 'palavra-escrever')
      steps.add('recall')
      await field.fill(w.recallForm)
      await press(button(page, 'Verificar'))
      await page.getByRole('heading', { name: 'Certo' }).waitFor()
      await back()
    } else {
      const lemma = await page.locator('.lemma').innerText(), w = words.find(x => x.lemma === lemma)!
      if (!steps.has('meaning')) await shot(page, 'palavra-sentido')
      steps.add('meaning')
      const pick = missed ? w.meaningPt : w.distractorsPt[0]!
      await press(options.getByRole('button').nth((await options.getByRole('button').allTextContents()).findIndex(o => o.replace(/^\d/, '') === pick)))
      await page.getByRole('heading', { name: missed ? 'Certo' : 'A rever' }).waitFor()
      missed = true
      await back()
    }
  }
  assert.ok(askedNew && askedBack && refused)
  assert.deepEqual([...steps].sort(), ['meaning', 'present', 'recall'])
  assert.notEqual(await shown(page), 'word', 'a prática de palavras termina e o treino segue')
  const log = events()
  assert.equal(log.filter(e => e.correct === 0).length, 1)
  assert.ok(log.some(e => e.step === 'recall' && e.correct === 1))
})

async function reading(page: Page): Promise<void> {
  await page.locator('#extra-reading').click()
  // Leitura nova passa pela escolha; a aberta e a medição vão direto ao texto.
  const read = button(page, 'Ler')
  await read.or(page.locator('.article')).first().waitFor()
  if (await read.isVisible()) await read.click()
  await page.locator('.article').waitFor()
}
test('situação no app real: a instrução de escrita é contada nas duas vozes', { timeout: 90_000 }, async t => {
  const p = profile(), r = rig({ vocab })
  const until = (x: SessionView) => x.screen.type === 'item' && !!x.screen.item.situation?.flat().some(q => q.en)
  let v = await play(r.app, r.clock, begin(r.app), { until })
  // A primeira instrução com inglês só aparece depois de uns dias de treino.
  for (let i = 1; i < 30 && !until(v); i++) { tomorrow(r.clock); v = await play(r.app, r.clock, begin(r.app), { until }) }
  assert.ok(v.screen.type === 'item' && v.screen.item.situation, 'falta uma situação com inglês no treino semeado')
  const { page } = await open(t, p.env(plant(p, r)))
  await enter(page)
  await page.evaluate(() => {
    const w = window as unknown as { played: number[] }, start = AudioBufferSourceNode.prototype.start
    w.played = []
    AudioBufferSourceNode.prototype.start = function (...a: Parameters<typeof start>) { w.played.push(this.buffer!.duration); start.apply(this, a) }
  })
  await button(page, 'Ouvir narração').click()
  await page.waitForFunction(() => (window as unknown as { played: number[] }).played.length >= 2, undefined, { timeout: 30_000 })
  await shot(page, 'situacao')
  await button(page, 'Parar narração').click()
  await button(page, 'Ouvir narração').waitFor()
})

test('nova tentativa no app real: a resposta aberta volta para completar, sem contar como colagem, e a lacuna volta vazia', { timeout: 120_000 }, async t => {
  for (const open_ of [true, false]) {
    const p = profile(), r = rig({ vocab, ai: true })
    const until = (x: SessionView) => {
      if (x.screen.type !== 'item') return false
      const i = x.screen.item
      return i.mode === 'answer' && !i.assessment && !i.options.length && i.responseLocale === 'en-US' && !i.timedReading && i.attemptNo === 1 && (i.kind === 'cloze') !== open_
    }
    let v = await play(r.app, r.clock, begin(r.app), { until })
    for (let i = 1; i < 30 && !until(v); i++) { tomorrow(r.clock); v = await play(r.app, r.clock, begin(r.app), { until }) }
    assert.ok(until(v), 'falta a questão no treino semeado')
    const text = open_ ? 'She zzz the wrong thing' : 'zzz'
    // A CLI falsa aprova por padrão; aqui o parecer da resposta errada é de erro.
    const { itemId: _, attemptId: __, ...miss } = verdictFor({ item: itemIn(r.app, v.screen.type === 'item' ? v.screen.item.presentationId : ''), attemptId: '', text })
    p.script({ answers: { [text]: miss } })
    const { page } = await open(t, p.env(plant(p, r)))
    await enter(page)
    const field = page.locator('#answer')
    await field.fill(text)
    await button(page, 'Verificar').click()
    await button(page, open_ ? 'Completar resposta' : 'Tentar de novo').click()
    await button(page, 'Verificar').waitFor()
    await page.waitForFunction(x => (document.querySelector('#answer') as HTMLTextAreaElement | null)?.value === x, open_ ? text : '')
    assert.equal(await field.evaluate(e => (e as HTMLTextAreaElement).selectionStart), open_ ? text.length : 0)
    assert.equal(await page.getByText('Você colou texto').count(), 0)
  }
})

test('acerto com ajuste no app real: a nota passa e o aviso do Claude continua na tela', { timeout: 90_000 }, async t => {
  const p = profile(), r = rig({ vocab, ai: true })
  const until = (x: SessionView) => {
    if (x.screen.type !== 'item') return false
    const i = x.screen.item
    return i.mode === 'answer' && !i.assessment && !i.options.length && i.responseLocale === 'en-US' && !i.timedReading && i.attemptNo === 1 && i.kind !== 'cloze'
  }
  let v = await play(r.app, r.clock, begin(r.app), { until })
  for (let i = 1; i < 30 && !until(v); i++) { tomorrow(r.clock); v = await play(r.app, r.clock, begin(r.app), { until }) }
  assert.ok(until(v), 'falta a questão no treino semeado')
  const text = 'Hello, I am Lucas. a you?', advicePt = 'Esse final ficou incompleto. Comece com “And”.'
  p.script({ answers: { [text]: { issues: [{ code: 'INCOMPLETE_QUESTION', quote: 'a you?', advicePt }], suggestionEn: 'Hello, I am Lucas. And you?' } } })
  const { page } = await open(t, p.env(plant(p, r)))
  await enter(page)
  await page.locator('#answer').fill(text)
  await button(page, 'Verificar').click()
  await page.getByText(advicePt).waitFor()
  assert.equal(await page.locator('.ruled mark').innerText(), 'a you?')
  const seen = await mainText(page)
  assert.match(seen, /Falta só um ajuste\./)
  assert.match(seen, /Frase certa: Hello, I am Lucas\. And you\?/)
  assert.doesNotMatch(seen, /Certo\.|Outra forma de dizer/)
  await shot(page, 'acerto-com-ajuste')
  // Corrigir agora: volta à mesma questão com o texto, e o reenvio é corrigido de novo.
  const fixed = 'Hello, I am Lucas. And you?'
  await button(page, 'Corrigir agora').click()
  assert.equal(await page.locator('#answer').inputValue(), text)
  await page.locator('#answer').fill(fixed)
  await button(page, 'Verificar').click()
  await page.getByText(fixed).first().waitFor()
  await button(page, 'Continuar').waitFor()
  assert.equal(await button(page, 'Corrigir agora').count(), 0)
})

test('narração do exemplo no app real: grava as duas vozes do Mac, toca em ordem e para com o botão', { timeout: 90_000 }, async t => {
  const p = profile(), r = rig({ vocab })
  const v = await play(r.app, r.clock, begin(r.app), { until: x => x.screen.type === 'item' && x.screen.item.mode === 'exposure' && !!x.screen.item.model })
  assert.equal(v.screen.type, 'item', 'falta a tela do exemplo no treino semeado')
  const { page } = await open(t, p.env(plant(p, r)))
  putMusic(p.dataDir, 150)
  // A música do arquivo do aluno vem ligada e anda de verdade.
  await page.evaluate(() => {
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () { (window as unknown as { player: HTMLMediaElement }).player = this; return play.call(this) }
  })
  await enter(page)
  assert.equal(await shown(page), 'exposure')
  // O som é montado de verdade e só não chega ao alto-falante.
  await page.evaluate(() => {
    const w = window as unknown as { played: number[] }
    w.played = []
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.connect = function (to: unknown) { return to as AudioNode } as typeof AudioNode.prototype.connect
    AudioBufferSourceNode.prototype.start = function (...a: Parameters<typeof start>) { w.played.push(this.buffer!.duration); start.apply(this, a) }
  })
  const music = () => page.evaluate(() => { const p = (window as unknown as { player: HTMLAudioElement }).player; return { at: p.currentTime, paused: p.paused, long: p.duration } })
  await page.waitForFunction(() => (window as unknown as { player: HTMLAudioElement }).player?.currentTime > 0.3)
  assert.ok((await music()).long > 120)
  await shot(page, 'narracao')
  await button(page, 'Ouvir narração').click()
  await page.waitForFunction(() => (window as unknown as { played: number[] }).played.length >= 4, undefined, { timeout: 20_000 })
  assert.ok(await page.evaluate(() => (window as unknown as { player: HTMLAudioElement }).player.paused), 'a música cala durante a narração')
  const played = await page.evaluate(() => (window as unknown as { played: number[] }).played)
  assert.ok(played[0]! > 0.5 && played.every(x => x > 0.2), String(played))
  await button(page, 'Parar narração').click()
  await button(page, 'Ouvir narração').waitFor()
  assert.equal((await music()).paused, false, 'e volta quando a voz para')
  // Sair da tela no meio da fala também a encerra.
  const count = () => page.evaluate(() => (window as unknown as { played: number[] }).played.length)
  const before = await count()
  await button(page, 'Ouvir narração').click()
  await page.waitForFunction(n => (window as unknown as { played: number[] }).played.length > n, before)
  // O exemplo vem em uma ou mais cenas; a última leva à questão.
  while (!await button(page, 'Verificar').isVisible()) { await button(page, 'Continuar').click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(100) }
  const left = await count()
  await page.waitForTimeout(2500)
  assert.equal(await count(), left)
})

test('o que foi aprendido aparece: palavras novas no resumo e sublinhadas na leitura', { timeout: 60_000 }, async t => {
  const p = profile(), r = rig({ vocab })
  await days(r, 5)
  const now = plant(p, r)
  const { page } = await open(t, p.env(now))
  await button(page, 'Ver resumo').click()
  const [last] = p.query<{ id: string }>("SELECT id FROM sessions ORDER BY startedAt DESC LIMIT 1")
  const events = p.query<{ wordId: string; sessionId: string; correct: number | null }>('SELECT wordId, sessionId, correct FROM vocab_events ORDER BY rowid')
  const old = new Set(events.filter(e => e.sessionId !== last!.id).map(e => e.wordId))
  const won = [...new Set(events.filter(e => e.sessionId === last!.id && e.correct === 1 && !old.has(e.wordId) && !e.wordId.startsWith('k-')).map(e => e.wordId))].map(id => vocab.word(id)!.lemma)
  assert.ok(won.length > 0)
  assert.deepEqual((await page.locator('.won b').allInnerTexts()).sort(), won.sort())
  await shot(page, 'resumo-palavras')
  await button(page, 'Voltar para Hoje').click()
  await reading(page)
  const right = new Map(events.filter(e => e.correct !== null).map(e => [e.wordId, e.correct === 1]))
  const mine = await page.locator('.mine').allInnerTexts()
  assert.ok(mine.length > 0 && mine.length <= 12, String(mine))
  for (const form of mine) { const w = vocab.find(form.replace(/['’]s?$/, ''))!; assert.ok(right.get(w.id) && !w.cognate, form) }
  await shot(page, 'leitura-sublinhadas')
})

test('leitura diária: abre depois do treino, consulta palavra, guarda o lugar e termina sem perguntas', { timeout: 60_000 }, async t => {
  const p = profile(), r = rig({ vocab })
  await days(r, 1)
  const now = plant(p, r)
  const { app, page } = await open(t, p.env(now))
  const press = byMouse(page)
  await reading(page)
  await emit(app, 'focus')
  await shot(page, 'leitura-extra')
  await press(page.locator('.passage [data-w]').filter({ hasText: /^street$/ }).first())
  await page.locator('.near').filter({ hasText: 'rua' }).waitFor()
  // Um batimento a cada 5 s com a janela em foco vira tempo de leitura.
  await pause(6500)
  await press(button(page, 'Voltar para Hoje'))
  assert.equal(await page.locator('#extra-reading').innerText(), 'Continuar a leitura')
  const [row] = p.query<{ status: string; activeMs: number; lookups: number }>('SELECT status, activeMs, lookups FROM readings')
  assert.equal(row!.status, 'reading')
  assert.ok(row!.lookups >= 1 && row!.activeMs >= 4000 && row!.activeMs < 30_000, JSON.stringify(row))
  await reading(page)
  // O texto em voz alta só começa com clique. O som é montado de verdade e não chega ao alto-falante.
  await page.evaluate(() => {
    const w = window as unknown as { played: number }, start = AudioBufferSourceNode.prototype.start
    w.played = 0
    AudioNode.prototype.connect = function (to: unknown) { return to as AudioNode } as typeof AudioNode.prototype.connect
    AudioBufferSourceNode.prototype.start = function (...a: Parameters<typeof start>) { w.played++; start.apply(this, a) }
  })
  const listen = button(page, 'Ouvir o texto')
  await listen.waitFor()
  await shot(page, 'leitura-ouvir-claro')
  await page.evaluate(() => document.documentElement.classList.add('night'))
  await shot(page, 'leitura-ouvir-escuro')
  await page.evaluate(() => document.documentElement.classList.remove('night'))
  assert.equal(await page.evaluate(() => (window as unknown as { played: number }).played), 0)
  await press(listen)
  await page.waitForFunction(() => (window as unknown as { played: number }).played >= 2, undefined, { timeout: 30_000 })
  assert.equal(await page.evaluate(() => localStorage.getItem('narration-off')), '1', 'a narração das questões não muda')
  await press(button(page, 'Parar'))
  await listen.waitFor()
  await press(button(page, 'Terminei de ler'))
  await page.getByRole('heading', { name: 'Leitura concluída' }).waitFor()
  await press(page.getByRole('main').getByRole('button', { name: 'Voltar para Hoje' }))
  assert.equal(await page.locator('#extra-reading').count(), 1, 'sobra tempo na data: cabe outro texto')
  assert.deepEqual(p.query('SELECT status, hits, total FROM readings'), [{ status: 'done', hits: null, total: null }])
  assert.deepEqual(p.query('SELECT count(*) n FROM sessions'), [{ n: 1 }])
})

test('medição de leitura: sem glossário, o texto some e as seis perguntas são corrigidas no fim', { timeout: 60_000 }, async t => {
  const p = profile(), r = rig({ vocab })
  await days(r, 2)
  const { page } = await open(t, p.env(plant(p, r)))
  const press = byMouse(page), text = vocab.reading(2)!
  assert.equal(text.kind, 'check')
  await reading(page)
  assert.equal(await page.getByText('Clique em uma palavra para ver o sentido.').count(), 0)
  assert.equal(await button(page, 'Ouvir o texto').count(), 0, 'medição é sem áudio')
  await press(button(page, 'Terminei de ler'))
  await page.getByRole('heading', { name: 'O que você entendeu?' }).waitFor()
  assert.ok(!(await mainText(page)).includes(text.paragraphs[0]!), 'o texto some')
  for (const [i, q] of text.questions.entries()) {
    if (i === 5) break
    await page.getByRole('group', { name: q.promptPt }).getByRole('radio', { name: q.options[i === 0 ? (q.answer + 1) % 4 : q.answer]!, exact: true }).check()
  }
  await page.getByText('1 pergunta sem resposta conta como “Não sei”.').waitFor()
  await shot(page, 'leitura-perguntas')
  await press(button(page, 'Enviar respostas'))
  await page.getByText('Você acertou 4 de 6 perguntas.').waitFor()
  assert.deepEqual(p.query('SELECT status, hits, total FROM readings'), [{ status: 'done', hits: 4, total: 6 }])
})

const dossiers = (p: Profile) => p.calls().filter(c => c.kind === 'inference' && c.stdin!.includes('"tutor.1"'))
test('professor: pede autorização própria, analisa depois do treino, mostra as anotações e as apaga', { timeout: 100_000 }, async t => {
  const p = profile(), r = rig({ ai: true, vocab })
  await days(r, 2)
  tomorrow(r.clock)
  const start = begin(r.app)
  await lapse(r, start, start.budgetMs, 40 * 60_000)
  const { page } = await open(t, p.env(plant(p, r)))
  const press = byMouse(page), teacher = page.getByRole('switch', { name: 'Professor' })
  await button(page, 'Preferências').click()
  await teacher.click()
  assert.equal(await teacher.isChecked(), false, 'não liga antes da autorização')
  await press(button(page, 'Agora não'))
  assert.equal(p.query<{ consentAt: string | null }>('SELECT consentAt FROM tutor_settings')[0]?.consentAt ?? null, null)
  await teacher.click()
  await press(button(page, 'Autorizar e ligar'))
  await turned(teacher, true)
  await button(page, 'Hoje').click()
  await enter(page)
  assert.equal(dossiers(p).length, 0, 'nada é enviado durante o treino')
  await walk(page, p, { press, until: s => s === 'summary' })
  for (let i = 0; i < 100 && !p.query("SELECT 1 FROM tutor_reviews WHERE status='ready'").length; i++) await pause(200)
  const [call] = dossiers(p)
  assert.ok(call)
  assert.deepEqual([call.argv[call.argv.indexOf('--model') + 1], call.argv[call.argv.indexOf('--effort') + 1]], ['claude-sonnet-5-6', 'medium'])
  await press(button(page, 'Concluir'))
  await button(page, 'Preferências').click()
  await page.locator('summary').filter({ hasText: 'Professor' }).click()
  await page.getByText('Notas do treino 3.').waitFor()
  await shot(page, 'professor')
  await press(button(page, 'Apagar anotações'))
  await press(page.getByRole('dialog').getByRole('button', { name: 'Apagar anotações' }))
  await page.getByText('Notas do treino 3.').waitFor({ state: 'detached' })
  assert.deepEqual(p.query('SELECT enabled, notes FROM tutor_settings'), [{ enabled: 1, notes: '' }])
  await teacher.click()
  await turned(teacher, false)
  assert.deepEqual(p.query('SELECT enabled FROM tutor_settings'), [{ enabled: 0 }])
})

test('jogo no app real: volta no mesmo jogo depois de fechar, joga até o fim, registra sem nota e o treino segue', { timeout: 240_000 }, async t => {
  const p = profile(), r = rig({ vocab })
  let v = await play(r.app, r.clock, begin(r.app), { until: x => x.screen.type === 'game' && x.screen.game.kind === 'robot' })
  for (let d = 1; v.screen.type !== 'game'; d++) {
    assert.ok(d < 10 && v.screen.type === 'summary')
    tomorrow(r.clock)
    v = await play(r.app, r.clock, begin(r.app), { until: x => x.screen.type === 'game' && x.screen.game.kind === 'robot' })
  }
  assert.ok(v.screen.type === 'game' && v.screen.game.kind === 'robot')
  const { missions, gameId } = v.screen.game
  const now = plant(p, r)
  const games = () => (JSON.parse(p.query<{ state: string }>(`SELECT state FROM sessions WHERE id='${v.sessionId}'`)[0]!.state) as { games: { list: { id: string; solved: number; misses: number; skipped: boolean }[]; open: unknown } }).games
  const evidence = () => p.query<{ n: number }>('SELECT count(*) n FROM evidence')[0]!.n
  const before = evidence()

  const first = await open(t, p.env(now))
  await enter(first.page)
  assert.equal(await shown(first.page), 'game')
  assert.ok((await mainText(first.page)).includes(missions[0]!.ask))
  await first.app.close()

  const { page } = await open(t, p.env(now))
  const press = byMouse(page)
  await enter(page)
  assert.ok((await mainText(page)).includes(missions[0]!.ask), 'o mesmo jogo volta')
  await page.fill('#order', 'opening the chest')
  await press(button(page, 'Enviar'))
  await page.waitForFunction(() => document.querySelector('.said')!.textContent !== '')
  for (const m of missions) {
    await page.getByText(m.ask, { exact: false }).first().waitFor()
    for (const [i, order] of m.answer.entries()) {
      await page.fill('#order', order)
      await button(page, 'Enviar').click()
      await page.getByText(i === m.answer.length - 1 ? 'Missão cumprida.' : 'Feito. Ainda falta alguma coisa.').waitFor()
    }
    await shot(page, 'jogo-robo-real')
    await press(button(page, 'Continuar'))
  }
  for (let i = 0; i < 40 && games().open; i++) await pause(100)
  assert.notEqual(await shown(page), 'game', 'o treino segue')
  const { list } = games()
  assert.deepEqual(list.map(g => [g.id, g.solved, g.misses, g.skipped]).at(-1), [gameId, missions.length, 1, false])
  assert.equal(evidence(), before, 'jogo não vira evidência')
})
