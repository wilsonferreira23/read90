// Medição da semana e Escada de Frases no app real (docs/ESCADA.md): sem ajuda na medição, conserto só da parte errada, fechar no meio, voltar e ver em Evolução.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import test from 'node:test'
import type { Page } from 'playwright'
import { createVocab } from '../../src/content/vocab/index.ts'
import { rig } from '../fixtures/app.ts'
import { begin, day, play, tomorrow } from '../fixtures/student.ts'
import { answer, button, byMouse, current, enter, mainText, open, plant, profile, shot, shown, walk } from './apoio.ts'

test('treino 2: medição sem ajuda, escada com conserto, fechar no meio, volta no treino 3 e resultado em Evolução', { timeout: 420_000 }, async t => {
  const p = profile(), r = rig({ ai: true, vocab: createVocab() })
  await day(r.app, r.clock)
  tomorrow(r.clock)
  const slot = () => p.query<{ slot: string }>("SELECT p.slot FROM sessions s JOIN presentations p ON p.id=json_extract(s.state,'$.pid') WHERE s.status<>'COMPLETED'")[0]?.slot
  await play(r.app, r.clock, begin(r.app), { until: v => v.screen.type === 'item' && (r.app.ctx.db.prepare('SELECT slot FROM presentations WHERE id=?').get(v.screen.item.presentationId) as { slot: string }).slot === 'check' })
  const now = plant(p, r)
  let { app, page } = await open(t, p.env(now))
  const press = (pg: Page) => byMouse(pg)
  await enter(page)

  // Medição: seis telas, sem pista, dúvida ou correção entre elas.
  for (let i = 1; i <= 6; i++) {
    assert.equal(slot(), 'check')
    assert.match(await mainText(page), /Medição da semana, sem ajuda/)
    assert.equal(await button(page, 'Ver pista').count() + await page.getByRole('checkbox').count(), 0)
    if (i === 1) await shot(page, 'medicao-semana')
    await answer(page, p, i === 2 ? 'unknown' : 'right', press(page))
  }
  // Escada: a frase cresce e só a parte errada abre para reescrever.
  assert.equal(slot(), 'ladder')
  const first = current(p)
  assert.equal(first.public.stimulus, 'Ela é minha amiga.')
  await shot(page, 'escada-degrau-1')
  await page.locator('#answer').fill('She my friend')
  await press(page)(button(page, 'Verificar'))
  assert.equal(await shown(page), 'item', 'o conserto abre direto')
  assert.match(await mainText(page), /Falta uma palavra\./)
  const gap = page.locator('.fix-line input')
  assert.equal(await gap.count(), 1)
  assert.ok(await gap.evaluate(el => el === document.activeElement))
  await shot(page, 'escada-conserto')

  // Fecha e abre no meio do conserto: o que foi escrito continua.
  await gap.fill('is')
  await page.waitForFunction(() => document.body.innerText.includes('Rascunho salvo'))
  const gone = once(app.process(), 'exit')
  app.process().kill('SIGTERM')
  await gone
  ;({ app, page } = await open(t, p.env(now)))
  await enter(page)
  assert.equal(await page.locator('#answer').inputValue(), 'She is my friend')
  await page.keyboard.press('Enter')
  await page.locator('.verdict').waitFor()
  await press(page)(button(page, 'Continuar'))
  assert.equal(current(p).public.stimulus, 'Ela é minha amiga do trabalho.')
  assert.equal(await page.locator('.stimulus .known').innerText(), 'Ela é minha amiga')
  await shot(page, 'escada-degrau-2')
  await walk(page, p, { press: press(page), until: s => s === 'summary', steps: 400 })
  assert.deepEqual(p.query("SELECT itemId FROM presentations WHERE slot='ladder' ORDER BY seq").map(x => x.itemId).slice(0, 3), ['esc2a-1', 'esc2a-2', 'esc2a-3'])

  // Evolução mostra a medição com a frase que faltou.
  await press(page)(button(page, 'Concluir'))
  await button(page, 'Evolução').or(page.getByRole('link', { name: 'Evolução' })).first().click()
  await page.locator('summary', { hasText: 'Ver detalhes' }).click()
  await page.locator('summary', { hasText: 'Semana a semana' }).click()
  const section = page.locator('section.block').filter({ has: page.getByRole('heading', { name: 'Medição da semana' }) })
  await section.waitFor()
  assert.match(await section.innerText(), /4 de 5/)
  await section.locator('summary').click()
  await section.getByText('Preciso de um celular novo.').waitFor()
  assert.match(await section.innerText(), /Ainda não sei[\s\S]*Uma resposta possível: My brother doesn't eat meat at night/)
  await section.scrollIntoViewIfNeeded()
  await shot(page, 'evolucao-medicao')
})
