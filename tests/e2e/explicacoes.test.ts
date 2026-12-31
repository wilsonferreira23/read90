// Explicações visuais no app real. Com READ90_GRAVAR=<pasta>, grava cada cena em vídeo e em quadros, claro e noite.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import test, { type TestContext } from 'node:test'
import type { Page } from 'playwright'
import { createContent } from '../../src/content/index.ts'
import type { CatalogItem } from '../../src/domain/types.ts'
import { createVocab } from '../../src/content/vocab/index.ts'
import { rig } from '../fixtures/app.ts'
import { begin, day as train, play, tomorrow } from '../fixtures/student.ts'
import { button, enter, mainText, open, plant, profile, tabTo, windowShot, type Profile } from './apoio.ts'

const out = process.env.READ90_GRAVAR
const content = createContent()
const find = (day: number, id: string): CatalogItem => ['s', 't', 'u'].flatMap(s => content.practice(day, s)).find(c => c.item.id === id)!

/** Treino do dia 1 parado numa questão de escrita, com a questão trocada por outra do acervo. */
async function at(c: CatalogItem, exposing = false, script: object = {}): Promise<{ p: Profile; now: string }> {
  const p = profile(script), r = rig({ ai: true, vocab: createVocab() })
  await play(r.app, r.clock, begin(r.app), { until: v => v.screen.type === 'item' && v.screen.item.mode === 'answer' && !v.screen.item.assessment && v.screen.item.kind === 'translate' })
  const now = plant(p, r)
  swap(p, c, exposing)
  return { p, now }
}
function swap(p: Profile, c: CatalogItem, exposing = false): void {
  const db = new DatabaseSync(join(p.dataDir, 'read90.sqlite')), { item } = c
  const s = db.prepare("SELECT id, state FROM sessions WHERE status<>'COMPLETED'").get() as { id: string; state: string }, state = JSON.parse(s.state) as { pid: string; exposing: boolean }
  const { content: old } = db.prepare('SELECT content FROM presentations WHERE id=?').get(state.pid) as { content: string }
  db.prepare("UPDATE presentations SET content=?, itemId=?, skillId=?, modality=?, familyId=?, slot=?, hintsShown=0, assistance='H0', draft='' WHERE id=?")
    .run(JSON.stringify({ ...c, rubricVersion: (JSON.parse(old) as { rubricVersion: string }).rubricVersion }), item.id, item.skillId, item.modality, item.familyId, exposing ? 'demo' : 'write', state.pid)
  db.prepare('UPDATE sessions SET state=? WHERE id=?').run(JSON.stringify({ ...state, exposing }), s.id)
  db.close()
}

async function reply(page: Page, text: string): Promise<void> {
  await page.getByRole('radio').or(page.locator('#answer')).first().waitFor()
  const radio = page.getByRole('radio', { name: text, exact: true })
  if (await page.getByRole('radio').count()) await radio.check()
  else await page.locator('#answer').fill(text)
  await button(page, 'Verificar').click()
  await page.locator('.verdict').waitFor()
}
/** Erra até a explicação aparecer. */
async function miss(page: Page, text: string): Promise<void> {
  await reply(page, text)
  for (let i = 0; i < 3 && !await page.locator('.explain').count(); i++) {
    await button(page, /^(Tentar de novo|Completar resposta)$/).click()
    await reply(page, text)
  }
  await page.locator('.explain').waitFor()
}

const FPS = 30
/** Filma quadro a quadro: o relógio da tela anda 1/30 s por vez, então o vídeo tem o ritmo exato do app mesmo com o Mac ocupado. */
async function film(page: Page, name: string, act: () => Promise<void>, ms: number): Promise<void> {
  if (!out) { await act(); return }
  const dir = join(out, name)
  rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true })
  await page.clock.install()
  await page.clock.pauseAt(Date.now() + 10_000)
  await act()
  for (let i = 0; i < ms * FPS / 1000; i++) {
    await page.clock.runFor(1000 / FPS)
    await page.evaluate(step => { for (const a of document.getAnimations()) { a.pause(); a.currentTime = Math.min(Number(a.currentTime ?? 0) + step, Number(a.effect!.getComputedTiming().endTime)); if (a.currentTime === a.effect!.getComputedTiming().endTime) a.finish() } }, 1000 / FPS)
    await page.screenshot({ path: join(dir, `${String(i).padStart(3, '0')}.png`), animations: 'allow' })
  }
  await page.clock.resume()
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(dir, '%03d.png'), '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', join(out, `${name}.mp4`)])
}

/** O que o corretor devolve: o trecho errado, a dica e a frase certa. */
const verdict = (quote: string, advicePt: string, suggestionEn: string) => ({ default: { verdict: { targetObserved: false, meaningPreserved: true, factResults: [{ id: 'f1', result: 'missing' }], issues: [{ quote, code: 'FORM', advicePt }], suggestionEn } } })
/** `said: null`: a pessoa marca “Ainda não sei”. */
const CASES: { name: string; day: number; id: string; said: string | null; script?: object }[] = [
  { name: '1-a-an', day: 3, id: 'd3-c1', said: 'a' },
  { name: '1b-escrita-por-partes', day: 3, id: 'd3-t1', said: null },
  { name: '1c-escrita-longa', day: 18, id: 'd18-compose', said: null },
  { name: '2-plural', day: 3, id: 'd3-c2', said: 'box' },
  { name: '3-to-be', day: 5, id: 'd5-c1', said: 'is' },
  { name: '4-perguntas', day: 11, id: 'd11-c3', said: 'Does she works on Saturdays?', script: verdict('works', 'Com does, o verbo volta à base.', 'Does she work on Saturdays?') },
  { name: '5-negacao', day: 10, id: 'd10-c3', said: "She doesn't likes coffee.", script: verdict('likes', 'Com doesn\'t, o verbo volta à base.', 'She doesn\'t like coffee.') },
  { name: '6-passado', day: 16, id: 'd16-c3', said: 'Yesterday I call my mother.', script: verdict('call', 'A ação foi ontem. Use called.', 'Yesterday I called my mother.') },
  { name: '6b-passado-irregular', day: 17, id: 'd17-c3', said: 'She haved breakfast at six.', script: verdict('haved', 'O passado de have é had.', 'She had breakfast at six.') },
  { name: '7-pronomes', day: 2, id: 'd2-c3', said: 'My father is a cook. She is at work.', script: verdict('She', 'My father é ele. Use he.', 'My father is a cook. He is at work.') },
  { name: '8-preposicoes', day: 6, id: 'd6-c3', said: 'at' },
  { name: '9-texto-livre', day: 16, id: 'd16-t1', said: 'Yesterday the team tested the website. Then we call the client.', script: { default: { verdict: {
    issues: [{ quote: 'we call', code: 'FORM', advicePt: 'A ação foi ontem. Use called.' }], suggestionEn: 'Yesterday the team tested the website. Then we called the client.' } } } },
]

for (const k of CASES) test(`${k.name}: a frase da pessoa vira a certa, com a regra no fim`, { timeout: 180_000 }, t => scene(t, k))

async function scene(t: TestContext, k: typeof CASES[number]): Promise<void> {
  const c = find(k.day, k.id)
  assert.ok(c, `${k.id} existe no acervo`)
  const { p, now } = await at(c, false, k.script)
  const { app, page } = await open(t, p.env(now))
  await app.evaluate(({ BrowserWindow }) => { BrowserWindow.getAllWindows()[0]!.setContentSize(1440, 815) })
  await enter(page)
  if (k.said === null) { await button(page, 'Ainda não sei').click(); await page.locator('.explain').waitFor() } else await miss(page, k.said)
  if (!await page.locator('.frames').count()) {
    console.log(k.name, '|', (await mainText(page)).replace(/\n+/g, ' ¶ '))
    if (out) for (const night of [false, true]) { await page.evaluate(on => document.documentElement.classList.toggle('night', on), night); await page.screenshot({ path: join(out, `${k.name}${night ? '-noite' : ''}.png`), fullPage: true }) }
    return
  }
  await button(page, 'Rever').waitFor()
  // Tocar de novo não empurra o resto da tela.
  const [rest, playing, name] = await page.evaluate(async () => {
    const box = document.querySelector('.explain')!, control = () => box.querySelector<HTMLElement>('.again button')!, before = box.getBoundingClientRect().height
    control().click()
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
    const seen = [before, box.getBoundingClientRect().height, control().innerText] as const
    control().click()
    return seen
  })
  assert.equal(name, 'Pular animação')
  assert.equal(playing, rest, 'a cena muda a altura da tela')
  for (const night of [false, true]) {
    await page.evaluate(on => document.documentElement.classList.toggle('night', on), night)
    // Um quadro pintado com o tema novo antes de parar o relógio; sem ele, o vídeo guarda a tinta do tema anterior.
    await page.screenshot()
    await film(page, `${k.name}${night ? '-noite' : ''}`, () => button(page, 'Rever').click(), 6500)
    await button(page, 'Rever').waitFor()
  }
  const text = await mainText(page)
  console.log(k.name, '|', text.replace(/\n+/g, ' ¶ '))
  // O último quadro é a frase certa inteira.
  assert.match(await page.locator('.explain .sr').first().innerText(), /Depois: |^[A-Z]/)
  await app.close()
}

const PLACES: [day: number, id: string, said: string, fixed: string][] = [
  [6, 'd6-c1', 'on', ''], [6, 'd6-c4', 'The book is in the table, under the lamp.', 'The book is on the table, under the lamp.'], [6, 'd6-c3', 'at', ''], [6, 'd6-c2', 'on', ''],
  [16, 'd16-t1', 'The cat is on the table.', 'The cat is under the table.'], [16, 'd16-t1', 'The bank is in the park and the school.', 'The bank is between the park and the school.'],
  [16, 'd16-t1', 'The garden is on the house.', 'The garden is behind the house.'], [16, 'd16-t1', 'The bank is on the museum.', 'The bank is next to the museum.'],
]
test('o desenho de lugar combina com a frase e o ponto chega onde a preposição diz', { timeout: 300_000 }, async t => {
  for (const [day, id, said, fixed] of PLACES) {
    const quote = / (?:on|in|at) /.exec(said)?.[0].trim() ?? said, adjust = { default: { verdict: { issues: [{ quote, code: 'FORM', advicePt: 'Confira o lugar.' }], suggestionEn: fixed } } }
    const { p, now } = await at(find(day, id), false, !fixed ? {} : day === 6 ? verdict(quote, 'Confira o lugar.', fixed) : adjust)
    const { app, page } = await open(t, p.env(now))
    await enter(page)
    await miss(page, said)
    await button(page, 'Rever').waitFor()
    await page.waitForTimeout(700)
    // Onde o ponto parou em relação ao objeto do desenho.
    const [dot, thing] = await page.locator('.draw.place').evaluate(s => [s.querySelector('circle')!, s.querySelector('path')!].map(e => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom } })) as [Record<'l' | 'r' | 't' | 'b', number>, Record<'l' | 'r' | 't' | 'b', number>]
    const after = await page.locator('.frames > p[data-on]').innerText(), inside = dot.l > thing.l && dot.r < thing.r, near = (a: number, b: number) => Math.abs(a - b) < 4
    const right = / (?:in|between) /.test(after) ? inside && dot.b <= thing.b : / wall/.test(after) ? near(dot.r, thing.r) && dot.t > thing.t && dot.b < thing.b : / on /.test(after) ? inside && near(dot.b, thing.t) : / under /.test(after) ? inside && dot.t > thing.t + 10
      : / behind /.test(after) ? inside && dot.t < thing.t && dot.b > thing.t : / next to /.test(after) ? dot.l >= thing.r && dot.l < thing.r + 10 : inside
    assert.ok(right, `${after}: ${JSON.stringify({ dot, thing })}`)
    if (out) await page.locator('.explain').screenshot({ path: join(out, `lugar-${/\b(?:in|on|at|under|between|behind|next to) .*/.exec(after)![0].replace(/\W+/g, '-')}.png`) })
    await app.close()
  }
})

test('exemplo antes da prática: uma ideia por vez, e a prática começa depois da última', { timeout: 300_000 }, async t => {
  for (const day of [4, 6]) {
    const { p, now } = await at(find(day, `d${day}-demo`), true)
    const { app, page } = await open(t, p.env(now))
    await app.evaluate(({ BrowserWindow }) => { BrowserWindow.getAllWindows()[0]!.setContentSize(1440, 815) })
    await enter(page)
    let n = 0
    for (; await page.locator('.explain').count(); n++) {
      await button(page, 'Rever').waitFor()
      await film(page, `antes-dia-${day}-${n + 1}`, () => button(page, 'Rever').click(), 4500)
      const last = await page.locator('.explain .sr').first().innerText()
      await page.locator('main .btn.primary, main button.primary').first().click()
      await page.waitForFunction(x => document.querySelector('.explain .sr')?.textContent !== x, last)
    }
    assert.ok(n >= 2, `${n} ideias no dia ${day}`)
    await app.close()
  }
})

test('rever, pular e avançar no meio da cena: nada trava, nada vira acerto', { timeout: 180_000 }, async t => {
  const { p, now } = await at(find(3, 'd3-c1'))
  const { app, page } = await open(t, p.env(now))
  await enter(page)
  await miss(page, 'a')
  // Continuar já responde durante a cena.
  assert.ok(await button(page, /^Agora/).isEnabled())
  for (let i = 0; i < 6; i++) await page.locator('.again button').first().click()
  await button(page, 'Rever').or(button(page, 'Pular animação')).waitFor()
  await button(page, 'Ainda não entendi').click()
  await page.locator('.lines').waitFor()
  const passed = p.query("SELECT count(*) n FROM evidence WHERE outcome='pass'")
  if (await button(page, 'Rever').count()) await button(page, 'Rever').click()
  await button(page, /^Agora/).click()
  await page.getByText('Agora sem o exemplo').waitFor()
  assert.equal(await page.locator('.explain').count(), 0, 'o exemplo sai da tela na hora de escrever')
  assert.deepEqual(p.query("SELECT count(*) n FROM evidence WHERE outcome='pass'"), passed)
  const [seen] = p.query<{ conceptId: string; replays: number; another: number }>('SELECT conceptId, replays, another FROM explanations ORDER BY rowid DESC LIMIT 1')
  assert.equal(seen!.conceptId, 'article.an')
  assert.ok(seen!.replays >= 1 && seen!.another === 1, JSON.stringify(seen))
  await app.close()
})

test('sem movimento, pelo teclado e com zoom: a mesma explicação, inteira na janela', { timeout: 180_000 }, async t => {
  const { p, now } = await at(find(3, 'd3-t1'))
  const { app, page } = await open(t, p.env(now))
  await enter(page)
  await button(page, 'Ainda não sei').click()
  await button(page, 'Rever').waitFor()
  await tabTo(page, button(page, 'Rever'))
  await page.keyboard.press('Enter')
  await button(page, 'Pular animação').waitFor()
  await page.keyboard.press('Enter')
  await button(page, 'Rever').waitFor()
  assert.ok(await page.evaluate(() => document.activeElement?.closest('.again')), 'o foco fica no controle')
  // O leitor de tela recebe as partes e a resposta inteira; a cena é só para os olhos.
  const heard = await page.locator('.explain').ariaSnapshot()
  for (const x of ['Uma impressora', 'a printer', 'Quatro cadeiras', 'We have a printer, four chairs and an old computer.']) assert.ok(heard.includes(x), `${x}: ${heard}`)
  const fits = async (where: string) => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.explain *')].every(e => e.closest('.sr') || e.getBoundingClientRect().right <= innerWidth + 1)), where)
  for (const [w, h, z] of [[1440, 815, 1], [1440, 815, 1.25], [1440, 815, 1.5], [1440, 815, 2], [900, 620, 2]] as const) {
    await app.evaluate(({ BrowserWindow }, [w, h, z]) => { const b = BrowserWindow.getAllWindows()[0]!; b.setContentSize(w, h); b.webContents.setZoomFactor(z) }, [w, h, z] as const)
    await page.waitForFunction(x => innerWidth <= x + 1, w / z)
    await fits(`${w} × ${h} em ${z * 100}%`)
    await windowShot(app, `explicacao-${w}-${z * 100}`)
  }
  await app.evaluate(({ BrowserWindow }) => { const b = BrowserWindow.getAllWindows()[0]!; b.webContents.setZoomFactor(1); b.setContentSize(1440, 815) })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  await enter(page).catch(() => {})
  await page.locator('.explain').waitFor()
  assert.equal(await button(page, 'Rever').count(), 0)
  assert.equal(await page.locator('.lines.paired li').count(), 3)
  assert.ok(await page.locator('.lines.paired').isVisible())
  await windowShot(app, 'explicacao-sem-movimento')
  await app.close()
})

test('sem o Claude, a segunda dúvida avisa e o treino segue', { timeout: 180_000 }, async t => {
  const { p, now } = await at(find(3, 'd3-c1'), false, { default: { mode: 'offline' } })
  const { app, page } = await open(t, p.env(now))
  await enter(page)
  await miss(page, 'a')
  await button(page, 'Ainda não entendi').click()
  await button(page, 'Ainda não entendi').click()
  await page.locator('.talk').getByRole('status').or(page.locator('.talk .error')).first().waitFor({ timeout: 60_000 })
  await button(page, /^Agora/).click()
  await page.getByText('Agora sem o exemplo').waitFor()
  await app.close()
})

test('prova e diagnóstico não mostram explicação nenhuma, mesmo com tudo errado', { timeout: 300_000 }, async t => {
  const r = rig({ ai: true, vocab: createVocab() }), exam = new Set<string>()
  t.after(() => r.app.close())
  let inExam = 0, inTraining = 0
  const onView = (v: Awaited<ReturnType<typeof train>>) => {
    if (v.screen.type === 'item') { if (v.screen.item.assessment) { exam.add(v.screen.item.presentationId); assert.equal(v.screen.item.model, null) } }
    if (v.screen.type !== 'feedback') return
    if (exam.has(v.screen.feedback.presentationId)) assert.equal(v.screen.feedback.explain, null)
    else if (v.screen.feedback.explain) inTraining++
  }
  for (let d = 1; d <= 7; d++) { await train(r.app, r.clock, { onView, answer: () => ({ text: '', unknown: true }) }); if (d === 1 || d === 7) { assert.ok(exam.size > inExam, `dia ${d} tem prova`); inExam = exam.size }; tomorrow(r.clock) }
  assert.ok(inTraining > 0, 'o treino mostra')
  console.log(`questões de prova sem explicação: ${inExam}; explicações no treino: ${inTraining}`)
})
