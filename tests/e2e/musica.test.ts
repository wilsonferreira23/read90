// Música do aluno no app real, com um tom curto no lugar do arquivo dele. A janela fica muda e escondida.
import assert from 'node:assert/strict'
import { readFileSync, renameSync, symlinkSync } from 'node:fs'
import test from 'node:test'
import type { ElectronApplication, Page } from 'playwright'
import { day17 } from '../fixtures/day17.ts'
import { button, byMouse, enter, open, plant, profile, putMusic, shown, walk } from './apoio.ts'

type W = { players: HTMLAudioElement[] }
/** Guarda cada reprodutor usado e cala a voz do Mac, que não passa pelo mudo da janela. */
const watch = (page: Page) => page.evaluate(() => {
  const w = window as unknown as W, play = HTMLMediaElement.prototype.play
  w.players = []
  HTMLMediaElement.prototype.play = function () { if (this.src.endsWith('musica.m4a') && !w.players.includes(this as HTMLAudioElement)) w.players.push(this as HTMLAudioElement); return play.call(this) }
  speechSynthesis.speak = u => { setTimeout(() => u.onend?.(new Event('end') as SpeechSynthesisEvent), 1500) }
})
const state = (page: Page) => page.evaluate(() => {
  const all = (window as unknown as W).players, p = all[0]
  return { players: all.length, paused: p?.paused ?? true, at: p?.currentTime ?? 0, volume: p?.volume, loop: p?.loop, long: p?.duration ?? 0 }
})
const playing = (page: Page, after = 0) => page.waitForFunction(t => { const p = (window as unknown as W).players[0]; return !!p && !p.paused && p.currentTime > t }, after)
const stopped = (page: Page) => page.waitForFunction(() => (window as unknown as W).players.every(p => p.paused))
const get = (app: ElectronApplication, range: string | null) => app.evaluate(async ({ net }, r) => {
  const res = await net.fetch('read90://app/musica.m4a', r ? { headers: { range: r } } : {})
  return { status: res.status, range: res.headers.get('content-range'), body: Buffer.from(await res.arrayBuffer()).toString('base64') }
}, range)

test('começa sozinha no treino, segue entre questões, repete, cala quando deve e lembra a escolha', { timeout: 180_000 }, async t => {
  const p = profile(), { rig } = await day17()
  const now = plant(p, rig), file = putMusic(p.dataDir, 40), bytes = readFileSync(file)
  let { app, page } = await open(t, p.env(now))

  // Range: o trecho certo, com 206; o resto do endereço não dá acesso a outro arquivo.
  assert.deepEqual(await get(app, 'bytes=10-19'), { status: 206, range: `bytes 10-19/${bytes.length}`, body: bytes.subarray(10, 20).toString('base64') })
  assert.equal((await get(app, 'bytes=-8')).body, bytes.subarray(-8).toString('base64'))
  assert.equal((await get(app, `bytes=${bytes.length}-`)).status, 416)
  assert.equal((await get(app, null)).body, bytes.toString('base64'))

  await watch(page)
  await enter(page)
  await button(page, 'Parar música').waitFor()
  await playing(page, 0.3)
  const first = await state(page)
  assert.deepEqual([first.volume, first.loop, first.players], [0.3, true, 1])
  assert.ok(first.long > 30)

  // Entre atividades o mesmo reprodutor segue, sem voltar ao começo.
  await page.evaluate(() => { (window as unknown as W).players[0]!.currentTime = 10 })
  let steps = 0
  await walk(page, p, { until: s => s === 'item' && steps++ > 2 })
  await playing(page, 10)
  assert.equal((await state(page)).players, 1)

  // No fim, repete.
  await page.evaluate(() => { const a = (window as unknown as W).players[0]!; a.currentTime = a.duration - 0.3 })
  await page.waitForFunction(() => { const a = (window as unknown as W).players[0]!; return !a.paused && a.currentTime < 5 })

  // Voz do Mac: cala enquanto fala.
  const speak = page.getByRole('button', { name: /^Ouvir a/ }).first()
  if (await speak.isVisible()) { await speak.click(); await stopped(page); await playing(page) }

  // Pausa: para; ao retomar, continua de onde estava.
  await button(page, 'Pausar').click()
  await stopped(page)
  const at = (await state(page)).at
  await button(page, 'Retomar').click()
  await playing(page, at)

  // Ditado: o microfone não ouve a música.
  await app.evaluate(({ Menu }) => { Menu.sendActionToFirstResponder = () => {} })
  const talk = button(page, 'Responder falando')
  await walk(page, p, { until: async () => await talk.isVisible() })
  await playing(page)
  await talk.click()
  await stopped(page)
  await page.locator('#answer').blur()
  await playing(page)

  // Desligar vale também depois de reabrir.
  await button(page, 'Parar música').click()
  await stopped(page)
  await app.close()
  ;({ app, page } = await open(t, p.env(now)))
  await watch(page)
  await enter(page)
  await button(page, 'Música de fundo').waitFor()
  assert.equal((await state(page)).players, 0)
  // Religada, retoma de onde parou antes de fechar.
  const saved = Number(await page.evaluate(() => localStorage.getItem('music-at')))
  assert.ok(saved > 0)
  await byMouse(page)(button(page, 'Música de fundo'))
  await playing(page, saved)
  assert.ok((await state(page)).at < saved + 5)
})

test('na prova não toca nem aparece; sem arquivo ou com link no lugar, o controle some sem erro', { timeout: 120_000 }, async t => {
  const exam = profile()
  putMusic(exam.dataDir, 5)
  let { page } = await open(t, exam.env())
  await watch(page)
  await button(page, /Começar diagnóstico/).click()
  await button(page, 'Ainda não sei').waitFor()
  await page.waitForTimeout(800)
  assert.equal((await state(page)).players, 0)
  assert.equal(await button(page, 'Parar música').count() + await button(page, 'Música de fundo').count(), 0)

  for (const link of [false, true]) {
    const p = profile(), { rig } = await day17()
    const now = plant(p, rig)
    if (link) { const file = putMusic(p.dataDir, 5); renameSync(file, `${file}.real`); symlinkSync(`${file}.real`, file) }
    const opened = await open(t, p.env(now))
    page = opened.page
    assert.equal((await get(opened.app, null)).status, 404)
    await watch(page)
    await enter(page)
    assert.notEqual(await shown(page), 'today')
    await page.waitForTimeout(800)
    assert.equal(await button(page, 'Parar música').count() + await button(page, 'Música de fundo').count() + await page.getByRole('alert').count(), 0, link ? 'link' : 'sem arquivo')
  }
})
