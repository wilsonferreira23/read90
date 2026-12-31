// Música do aluno no app real, com um tom curto no lugar do arquivo dele. A janela fica muda e escondida.
import assert from 'node:assert/strict'
import { readFileSync, renameSync, symlinkSync } from 'node:fs'
import test from 'node:test'
import type { ElectronApplication, Page } from 'playwright'
import { rig } from '../fixtures/app.ts'
import { day, tomorrow } from '../fixtures/student.ts'
import { button, byMouse, enter, open, plant, profile, putMusic, shown, walk } from './apoio.ts'

/** Terceiro treino por iniciar: já é treino comum, com música, e fica pronto em segundos. */
async function third() {
  const r = rig()
  for (let i = 0; i < 2; i++) { await day(r.app, r.clock); tomorrow(r.clock) }
  return r
}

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
  const p = profile()
  const now = plant(p, await third()), file = putMusic(p.dataDir, 40), bytes = readFileSync(file)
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
  assert.deepEqual([first.volume, first.loop, first.players], [1, true, 1])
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

/** Ouve o que sai para o alto-falante, antes do mudo da janela. */
const listen = (page: Page) => page.evaluate(() => {
  const w = window as unknown as { ear?: AnalyserNode }, connect = AudioNode.prototype.connect as (this: AudioNode, to: AudioNode) => AudioNode
  AudioNode.prototype.connect = function (this: AudioNode, to: AudioNode) {
    if (to instanceof AudioDestinationNode) { w.ear = new AnalyserNode(this.context, { fftSize: 32768 }); connect.call(this, w.ear) }
    return connect.call(this, to)
  } as typeof AudioNode.prototype.connect
})
/** Volume médio e pico do último segundo, com a escala do arquivo: 1 é o limite do som. */
const heard = async (page: Page) => {
  await page.waitForTimeout(1200)
  return page.evaluate(() => {
    const { ear } = window as unknown as { ear?: AnalyserNode }, x = new Float32Array(32768)
    ear?.getFloatTimeDomainData(x)
    return { rms: Math.sqrt(x.reduce((a, v) => a + v * v, 0) / x.length), peak: x.reduce((a, v) => Math.max(a, Math.abs(v)), 0) }
  })
}
const near = (got: number, want: number, what: string) => assert.ok(Math.abs(got - want) <= want * 0.04, `${what}: ${got}, esperado ${want}`)

test('volume: vai do silêncio ao dobro do arquivo sem estourar, guarda a escolha e aproveita a antiga', { timeout: 180_000 }, async t => {
  const p = profile(), tone = 3000 / 32768 / Math.SQRT2
  const now = plant(p, await third())
  putMusic(p.dataDir, 40)
  const slider = (page: Page) => page.getByRole('slider', { name: 'Volume da música' })
  let { app, page } = await open(t, p.env(now))
  const start = async () => { await watch(page); await listen(page); await enter(page); await playing(page, 0.3) }
  // Quem já tinha escolhido segue ouvindo no mesmo nível, com a trilha no lugar certo.
  await page.evaluate(() => localStorage.setItem('music-volume', '0.3'))
  await start()
  assert.equal(await slider(page).inputValue(), '0.39')
  assert.equal(await slider(page).getAttribute('aria-valuetext'), '39%')
  near((await heard(page)).rms, tone * 0.3, 'nível antigo')
  await app.close()
  ;({ app, page } = await open(t, p.env(now)))
  await start()
  near((await heard(page)).rms, tone * 0.3, 'nível antigo depois de reabrir')

  // Teclado: as duas pontas, passo fino, e o zero é mudo com a música ligada.
  await slider(page).focus()
  await page.keyboard.press('Home')
  assert.equal(await slider(page).inputValue(), '0')
  assert.ok((await heard(page)).peak < 0.0001)
  assert.equal((await state(page)).paused, false)
  await page.keyboard.press('ArrowRight')
  assert.equal(await slider(page).inputValue(), '0.01')
  await page.keyboard.press('End')
  assert.equal(await slider(page).inputValue(), '1')
  near((await heard(page)).rms, tone * 2, 'máximo, o dobro do arquivo')

  // Mouse: arrastar chega às duas pontas.
  const box = (await slider(page).boundingBox())!, y = box.y + box.height / 2
  await page.mouse.move(box.x + box.width - 8, y)
  await page.mouse.down()
  await page.mouse.move(box.x + 1, y, { steps: 8 })
  assert.equal(await slider(page).inputValue(), '0')
  await page.mouse.move(box.x + box.width - 1, y, { steps: 8 })
  assert.equal(await slider(page).inputValue(), '1')
  await page.mouse.up()
  await slider(page).fill('0.8')
  await app.close()

  // Arquivo que já chega ao limite: no máximo, não estoura. A escolha nova continua.
  putMusic(p.dataDir, 40, 32767)
  ;({ app, page } = await open(t, p.env(now)))
  await start()
  assert.equal(await slider(page).inputValue(), '0.8')
  await slider(page).fill('1')
  const loud = await heard(page)
  assert.ok(loud.peak > 0.9 && loud.peak <= 1, `pico ${loud.peak}`)
  await app.close()

  // Sem Web Audio, a música toca pelo volume comum.
  ;({ app, page } = await open(t, p.env(now)))
  await page.evaluate(() => { window.AudioContext = class { constructor() { throw new Error('sem saída') } } as unknown as typeof AudioContext })
  await start()
  assert.equal((await state(page)).volume, 1)
  await slider(page).fill('0.5')
  assert.equal((await state(page)).volume, 0.5)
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
    const p = profile()
    const now = plant(p, await third())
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
