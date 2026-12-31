// Falhas relatadas na 2.11, pela tela: correção interrompida, retomada da revisão, dúvida pelo teclado, limite, teste de envio e texto longo.
import assert from 'node:assert/strict'
import test from 'node:test'
import type { SessionView } from '../../src/shared/api.ts'
import { createVocab } from '../../src/content/vocab/index.ts'
import { rig } from '../fixtures/app.ts'
import { begin, cmd, must, play, tomorrow } from '../fixtures/student.ts'
import { button, enter, expand, mainText, open, pause, plant, profile, shot, shown, walk } from './apoio.ts'
import type { Profile } from './apoio.ts'

const TEXT = 'Yesterday I went to the park.'
const writing = (x: SessionView) => x.screen.type === 'item' && x.screen.item.mode === 'answer' && !x.screen.item.assessment && !x.screen.item.options.length && x.screen.item.kind === 'compose'
/** Treino parado em um texto livre, com as correções ligadas. */
async function atWriting(): Promise<{ p: Profile; now: string }> {
  const p = profile(), r = rig({ ai: true, vocab: createVocab() })
  assert.ok(writing(await play(r.app, r.clock, begin(r.app), { until: writing })))
  return { p, now: plant(p, r) }
}
const grades = (p: Profile) => p.calls().filter(c => c.kind === 'inference' && c.stdin!.includes('"attemptId"')).length

test('fechar durante a correção: na volta a resposta está guardada, o treino segue e a correção pendente é recuperável', { timeout: 120_000 }, async t => {
  const { p, now } = await atWriting()
  p.script({ default: { mode: 'hang' } })
  const first = await open(t, p.env(now))
  await enter(first.page)
  await first.page.locator('#answer').fill(TEXT)
  await button(first.page, 'Verificar').click()
  await first.page.getByRole('heading', { name: 'Corrigindo sua resposta' }).waitFor()
  for (let i = 0; i < 40 && !grades(p); i++) await pause(100)
  await first.app.close()

  p.script({})
  const { page } = await open(t, p.env(now))
  await enter(page)
  await page.locator('.verdict').waitFor()
  assert.match(await mainText(page), /Yesterday I went to the park\./)
  await shot(page, 'correcao-interrompida')
  assert.equal(grades(p), 1, 'nada é reenviado sozinho')
  await button(page, /^(Continuar|Completar resposta|Reescrever|Tentar de novo)$/).click()
  await page.locator('.verdict').waitFor({ state: 'detached' })
  await button(page, 'Pausar').click()
  await button(page, 'Salvar e sair').click()
  await button(page, 'Preferências').click()
  await expand(page, 'Conta Claude')
  await button(page, /^Tentar de novo/).first().click()
  for (let i = 0; i < 60 && p.query("SELECT 1 FROM grades WHERE status='judged' AND source='ai'").length === 0; i++) await pause(100)
  assert.equal(p.query("SELECT 1 FROM grades WHERE status='judged' AND source='ai'").length, 1)
  assert.equal(grades(p), 2)
})

test('revisão de 20 min interrompida: o botão de Hoje abre a mesma revisão, também com pouco tempo', { timeout: 90_000 }, async t => {
  const p = profile(), r = rig({ vocab: createVocab() })
  await play(r.app, r.clock, begin(r.app))
  tomorrow(r.clock)
  const { page } = await open(t, p.env(plant(p, r)))
  await page.locator('.lead.focus').click()
  await button(page, 'Só revisar, 20 min').click()
  await page.locator('.session-top').waitFor()
  await button(page, 'Pausar').click()
  await button(page, 'Salvar e sair').click()
  await page.locator('#start', { hasText: 'Retomar revisão' }).click()
  await page.locator('.session-top').waitFor()
  assert.match(await page.locator('.session-top').innerText(), /^Revisão/)
  await button(page, 'Pausar').click()
  await button(page, 'Hoje tenho pouco tempo').click()
  await button(page, 'Pausar').waitFor()
  assert.deepEqual(p.query("SELECT kind, status FROM sessions WHERE status<>'COMPLETED'"), [{ kind: 'maintenance', status: 'ACTIVE' }])
})

test('dúvida: ⌘ Enter envia a pergunta sem avançar o treino; com o limite atingido, a primeira resposta já diz por quê', { timeout: 120_000 }, async t => {
  const { p, now } = await atWriting()
  const { page } = await open(t, p.env(now))
  await enter(page)
  await page.locator('#answer').fill(TEXT)
  // Fora de um formulário, o atalho continua enviando a resposta.
  await page.keyboard.press('ControlOrMeta+Enter')
  await page.locator('.verdict').waitFor()
  const asked = () => p.calls().filter(c => c.kind === 'inference' && c.stdin!.includes('"question"')).length
  await button(page, 'Tirar uma dúvida').click()
  await page.locator('#doubt').fill('Por que usei went?')
  await page.keyboard.press('ControlOrMeta+Enter')
  await page.locator('.talk [role=log] .asked').waitFor()
  await page.waitForFunction(() => document.querySelectorAll('.talk [role=log] p').length === 2 && !document.querySelector('.talk .checking'))
  assert.deepEqual([asked(), await shown(page)], [1, 'feedback'])

  p.script({ default: { mode: 'limit' } })
  await page.locator('#doubt').fill('E no plural?')
  await page.keyboard.press('Enter')
  await page.locator('.talk [role=status]').waitFor()
  assert.equal(await page.locator('.talk [role=status]').innerText(), 'O Claude está indisponível agora. Veja o motivo em Preferências.')
  assert.equal(await page.locator('#doubt').inputValue(), 'E no plural?')
})

test('na palavra, ⌘ Enter na dúvida também envia, sem passar à palavra seguinte', { timeout: 120_000 }, async t => {
  const p = profile(), r = rig({ vocab: createVocab(), ai: true })
  await play(r.app, r.clock, begin(r.app))
  tomorrow(r.clock)
  const { page } = await open(t, p.env(plant(p, r)))
  await enter(page)
  await walk(page, p, { until: async s => s === 'word' && await button(page, 'Tirar uma dúvida').isVisible() })
  const title = await page.getByRole('heading', { level: 1 }).innerText(), events = () => p.query('SELECT 1 FROM vocab_events').length, before = events()
  await button(page, 'Tirar uma dúvida').click()
  await page.locator('#doubt').fill('Isso é formal?')
  await page.keyboard.press('ControlOrMeta+Enter')
  await page.locator('.talk [role=log] .asked').waitFor()
  assert.deepEqual([await page.getByRole('heading', { level: 1 }).innerText(), events()], [title, before])
})

test('testar com um envio diz na tela se funcionou ou por que falhou', { timeout: 60_000 }, async t => {
  const p = profile()
  const { page } = await open(t, p.env())
  await button(page, 'Preferências').click()
  await expand(page, 'Conta Claude')
  await button(page, 'Usar minha conta Claude').click()
  await button(page, 'Autorizar envios').click()
  await button(page, 'Usar modo local').waitFor()
  await expand(page, 'Avançado')
  for (const [script, expected] of [[{}, /^Teste concluído\. O Claude respondeu ao Read90\.$/], [{ default: { mode: 'refusal' } }, /^O teste falhou\./], [{ default: { mode: 'limit' } }, /limite do plano foi atingido/]] as const) {
    p.script(script)
    await button(page, 'Testar com um envio').click()
    await button(page, 'Fazer o teste').click()
    await page.locator('.result').waitFor({ state: 'detached' })
    await page.locator('.result').waitFor()
    assert.match(await page.locator('.result').innerText(), expected)
  }
})

test('texto maior que o limite de envio: o aviso diz o tamanho, o rascunho é salvo, dá para pausar e nada se perde', { timeout: 90_000 }, async t => {
  const { p, now } = await atWriting()
  const { app, page } = await open(t, p.env(now))
  await enter(page)
  const long = 'I went to the market and it was fine. '.repeat(700).trim()
  await page.locator('#answer').fill(long)
  await page.locator('#field-note .problem').waitFor()
  assert.match(await page.locator('#field-note .problem').innerText(), /O texto tem 26\.\d{3} caracteres e o limite é 20\.000\. Encurte para enviar\./)
  await shot(page, 'texto-longo')
  await button(page, 'Verificar').click()
  assert.equal(await shown(page), 'item')
  assert.equal(await page.locator('.error').count(), 0)
  assert.equal(p.query('SELECT 1 FROM attempts').length, p.query('SELECT 1 FROM attempts WHERE length(text)<20001').length)
  await button(page, 'Pausar').click()
  await button(page, 'Retomar').waitFor()
  await app.close()
  const again = await open(t, p.env(now))
  await enter(again.page)
  assert.equal(await again.page.locator('#answer').inputValue(), long)
  await again.page.locator('#answer').fill(TEXT)
  await button(again.page, 'Verificar').click()
  await again.page.locator('.verdict').waitFor()
})

/** Tempo do treino em segmentos, igual ao saldo dele. */
const added = (p: Profile, ordinal: number) => p.query<{ active: number; seg: number; status: string }>(`SELECT s.activeMs active, s.status, (SELECT SUM(activeMs) FROM activity_segments g WHERE g.sessionId=s.id) seg FROM sessions s WHERE s.ordinal=${ordinal}`)[0]!

test('treino pausado pelo limite por data das versões antigas: abre em Retomar, com o rascunho, e vai até o fim', { timeout: 400_000 }, async t => {
  const p = profile(), r = rig({ ai: true, vocab: createVocab() }), { db } = r.app.ctx
  await play(r.app, r.clock, begin(r.app))
  // O treino 2 atravessa a meia-noite; o 3 começa na noite da mesma data.
  r.clock.set('2026-01-06T23:50:00-03:00')
  await play(r.app, r.clock, begin(r.app), { seconds: () => 110 })
  const late = (db.prepare("SELECT SUM(activeMs) n FROM activity_segments WHERE localDate='2026-01-07'").get() as { n: number }).n
  assert.ok(late >= 50 * 60_000, `${late / 60_000} min depois da meia-noite`)
  r.clock.set('2026-01-07T19:00:00-03:00')
  const v = await play(r.app, r.clock, begin(r.app), { until: x => x.activeMs >= 106 * 60_000 - late && x.screen.type === 'item' && x.screen.item.mode === 'answer' && !x.screen.item.options.length })
  assert.ok(v.screen.type === 'item' && v.activeMs < v.budgetMs)
  must(r.app.engine.saveDraft({ ...cmd(v), presentationId: v.screen.item.presentationId, text: 'Yesterday I', draftRevision: v.screen.item.draftRevision }))
  must(r.app.engine.pause({ ...cmd(v), reason: 'user' }))
  const { state } = db.prepare('SELECT state FROM sessions WHERE id=?').get(v.sessionId) as { state: string }
  db.prepare('UPDATE sessions SET state=? WHERE id=?').run(JSON.stringify({ ...JSON.parse(state) as object, blockedDate: '2026-01-07', pauseReason: 'Você chegou ao limite de 110 minutos desta data. Seu rascunho está salvo para amanhã.' }), v.sessionId)

  const { page } = await open(t, p.env(plant(p, r)))
  await page.locator('#start', { hasText: 'Retomar dia 3' }).waitFor()
  await shot(page, 'retomar-mesma-data')
  await enter(page)
  assert.equal(await page.locator('#answer').inputValue(), 'Yesterday I')
  assert.ok(added(p, 3).active >= v.activeMs)
  await button(page, 'Pausar').click()
  // O enunciado também pode dizer “amanhã”: só vale a tela de pausa.
  await button(page, 'Retomar').waitFor()
  assert.doesNotMatch(await mainText(page), /amanhã|limite/)
  await button(page, 'Retomar').click()
  await page.locator('#answer').waitFor()
  await walk(page, p, { steps: 500, until: s => s === 'summary' })
  const end = added(p, 3)
  assert.deepEqual([end.status, end.active], ['COMPLETED', end.seg])
  assert.ok(end.active > v.activeMs)
})

test('treino que passa de 110 min sozinho: conta o tempo, não pausa de novo e fecha depois do que faltava', { timeout: 200_000 }, async t => {
  const p = profile(), r = rig({ ai: true, vocab: createVocab() }), { db } = r.app.ctx, cap = 110 * 60_000
  await play(r.app, r.clock, begin(r.app))
  tomorrow(r.clock)
  const v = await play(r.app, r.clock, begin(r.app), { until: x => x.screen.type === 'item' && x.screen.item.modality === 'WRITE' && x.screen.item.mode === 'answer' && !x.screen.item.options.length && !(JSON.parse((db.prepare('SELECT state FROM sessions WHERE id=?').get(x.sessionId) as { state: string }).state) as { did: { WRITE: boolean } }).did.WRITE })
  assert.ok(v.screen.type === 'item')
  const add = cap - 4000 - v.activeMs
  db.prepare('UPDATE activity_segments SET activeMs=activeMs+? WHERE rowid=(SELECT MAX(rowid) FROM activity_segments)').run(add)
  db.prepare('UPDATE sessions SET activeMs=activeMs+? WHERE id=?').run(add, v.sessionId)
  const { page } = await open(t, p.env(plant(p, r)))
  await enter(page)
  await page.locator('#answer').fill(TEXT)
  for (let i = 0; i < 200 && added(p, 2).active <= cap + 2000; i++) await pause(100)
  assert.ok(added(p, 2).active > cap, String(added(p, 2).active))
  assert.equal(await shown(page), 'item', 'sem nova pausa no teto')
  await walk(page, p, { steps: 80, until: s => s === 'summary' })
  const end = added(p, 2)
  assert.deepEqual([end.status, end.active], ['COMPLETED', end.seg])
  // Sem tempo na data, a leitura extra diz por quê, e o treino seguinte começa, pausa e retoma.
  await button(page, 'Concluir').click()
  await page.locator('#extra-full').waitFor()
  await shot(page, 'leitura-extra-sem-tempo')
  await enter(page)
  await button(page, 'Pausar').click()
  await button(page, 'Retomar').click()
  await button(page, 'Pausar').waitFor()
  assert.doesNotMatch(await mainText(page), /DAY_CLOSED/)
})
