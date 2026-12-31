// AC04 no app real: treino inteiro sem mouse, com o zoom nativo do Electron em 200% e a menor janela permitida (900 × 620).
import assert from 'node:assert/strict'
import test from 'node:test'
import type { ElectronApplication, Page } from 'playwright'
import { rig } from '../fixtures/app.ts'
import { begin, day, tomorrow } from '../fixtures/student.ts'
import { answer, button, byKeyboard, current, lapse, open, plant, profile, settle, shown, tabTo, walk, windowShot } from './apoio.ts'

async function zoom(app: ElectronApplication, page: Page): Promise<void> {
  await app.evaluate(({ BrowserWindow }) => {
    const w = BrowserWindow.getAllWindows()[0]!
    w.setSize(900, 620)
    w.webContents.setZoomFactor(2)
  })
  await page.waitForFunction(() => innerWidth <= 450)
}

/** Nada cortado, sobreposto à borda ou sem nome acessível. */
async function whole(page: Page, where: string): Promise<void> {
  // O gráfico nasce com 680 px e se ajusta no quadro seguinte.
  await settle(page)
  const problems = await page.evaluate(() => {
    const out: string[] = []
    if (document.documentElement.scrollWidth > innerWidth) out.push(`rolagem horizontal: ${document.documentElement.scrollWidth} > ${innerWidth}`)
    for (const el of document.querySelectorAll<HTMLElement>('body *')) {
      const r = el.getBoundingClientRect(), s = getComputedStyle(el)
      if (!r.width || !r.height || !el.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true }) || el.closest('.sr') || el.closest('svg')) continue
      const text = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent!.trim())
      // Tabela larga rola dentro da própria caixa, que precisa receber foco para rolar pelo teclado.
      const box = el.closest('.table')
      if (box && box.scrollWidth > box.clientWidth) { if (el === box.firstElementChild && getComputedStyle(box).overflowX !== 'auto') out.push('tabela sem rolagem própria'); continue }
      if (text && (r.right > innerWidth + 1 || r.left < -1)) out.push(`fora da janela: ${el.innerText.slice(0, 40)}`)
      if (text && s.overflowX === 'hidden' && el.scrollWidth > el.clientWidth + 1) out.push(`cortado: ${el.innerText.slice(0, 40)}`)
      if (el.matches('button, a, input, textarea, select') && !(el.innerText.trim() || el.getAttribute('aria-label') || (el as HTMLInputElement).labels?.length)) out.push(`sem nome: ${el.outerHTML.slice(0, 80)}`)
    }
    return out
  })
  assert.deepEqual(problems, [], where)
}

test('AC04 do diagnóstico ao treino só com teclado, em 200% e 900 × 620', { timeout: 240_000 }, async t => {
  const p = profile()
  const { app, page } = await open(t, p.env())
  await page.getByText('Dia 1 de 90').waitFor()
  await zoom(app, page)
  await whole(page, 'Hoje')
  await windowShot(app, 'zoom-200-hoje')
  const press = byKeyboard(page)

  // Preferências e volta, com o foco no controle de origem.
  await press(button(page, 'Preferências'))
  await page.getByRole('heading', { name: 'Conta Claude' }).waitFor()
  await whole(page, 'Preferências')
  // Linha fechada fica fora da conferência; um botão visível sem nome ainda precisa ser acusado.
  await page.evaluate(() => { const b = document.createElement('button'); b.id = 'mudo'; b.style.cssText = 'width:44px;height:44px'; document.querySelector('main')!.append(b) })
  await assert.rejects(whole(page, 'Preferências'), /sem nome: <button id="mudo"/)
  await page.evaluate(() => document.getElementById('mudo')!.remove())
  await press(page.locator('summary').filter({ has: page.getByRole('heading', { name: 'Conta Claude', exact: true }) }))
  await press(button(page, 'Usar minha conta Claude'))
  await page.getByRole('dialog').waitFor()
  await whole(page, 'Consentimento')
  await page.keyboard.press('Escape')
  await page.getByRole('dialog').waitFor({ state: 'detached' })
  assert.ok(await button(page, 'Usar minha conta Claude').evaluate(el => el === document.activeElement), 'fechar o diálogo devolve o foco')
  await press(button(page, 'Hoje'))
  await page.locator('#start').waitFor()

  await press(page.locator('#start'))
  const practice = (screen: string) => screen === 'item' && current(p).usage === 'practice'
  await walk(page, p, { press, onScreen: s => whole(page, s), until: practice })
  // Doze do núcleo e quatro casos com duas perguntas cada.
  assert.deepEqual(p.query("SELECT count(*) n, sum(state='OPEN') abertas FROM presentations WHERE usage='assessment'"), [{ n: 20, abertas: 0 }])
  if (await page.getByRole('textbox').isVisible()) assert.ok(await page.getByRole('textbox').evaluate(el => el === document.activeElement), 'o campo recebe o foco ao abrir a questão')
  // Pista, resposta errada, correção, pausa por Esc e retomada.
  if (await button(page, 'Ver pista').isVisible()) { await press(button(page, 'Ver pista')); await page.locator('.hints li').first().waitFor(); await whole(page, 'pista') }
  await answer(page, p, 'wrong', press)
  await page.locator('.verdict').waitFor()
  await whole(page, 'correção')
  await windowShot(app, 'zoom-200-correcao')
  assert.ok(await page.getByRole('heading', { level: 1 }).evaluate(el => el === document.activeElement), 'a correção recebe o foco')
  await page.keyboard.press('Escape')
  await page.getByRole('heading', { name: 'Treino pausado' }).waitFor()
  await whole(page, 'pausa')
  await press(button(page, 'Retomar'))
  assert.notEqual(await shown(page), 'paused')
})

test('AC04 encerramento, resumo e Evolução só com teclado, em 200% e 900 × 620', { timeout: 240_000 }, async t => {
  const p = profile(), r = rig()
  await day(r.app, r.clock)
  tomorrow(r.clock)
  const today = begin(r.app)
  // O aluno sintético fecha a cobertura antes do orçamento; aqui o treino termina por tempo.
  await lapse(r, today, today.budgetMs, 40 * 60_000)
  const { app, page } = await open(t, p.env(plant(p, r)))
  await page.locator('#start').waitFor()
  await zoom(app, page)
  const press = byKeyboard(page)
  await press(page.locator('#start'))
  await walk(page, p, { press, onScreen: s => whole(page, s), until: s => s === 'summary' })
  await windowShot(app, 'zoom-200-resumo')
  await press(button(page, 'Concluir'))
  await button(page, 'Ver resumo').waitFor()
  await whole(page, 'Hoje encerrado')
  await press(button(page, 'Ver resumo'))
  await press(button(page, 'Voltar para Hoje'))
  await press(button(page, 'Evolução'))
  await page.getByRole('heading', { level: 1, name: 'Evolução' }).waitFor()
  await page.locator('summary').filter({ hasText: 'Ver detalhes' }).waitFor()
  await whole(page, 'Evolução')
  await windowShot(app, 'zoom-200-evolucao')
  for (const name of ['Ver detalhes', 'Provas', 'Semana a semana', 'Habilidades e palavras', 'Como o treino se ajusta a você', 'Todos os treinos']) {
    await press(page.locator('summary').filter({ hasText: name }))
    // Enquanto o grupo cresce, o foco seguinte seria empurrado para fora da janela.
    await settle(page)
  }
  await whole(page, 'Evolução, detalhes')
  const wide = []
  for (const table of await page.locator('.table').all()) if (await table.isVisible() && await table.evaluate(el => el.scrollWidth > el.clientWidth)) wide.push(table)
  for (const [i, table] of wide.entries()) {
    await tabTo(page, table)
    for (let k = 0; k < 12; k++) await page.keyboard.press('ArrowRight')
    await page.waitForFunction(() => { const el = document.activeElement!; return el.scrollLeft + el.clientWidth >= el.scrollWidth - 1 })
    await windowShot(app, `zoom-200-evolucao-tabela-${i + 1}`)
  }
  await tabTo(page, button(page, 'Exportar relatório'))
  assert.equal(p.query<{ n: number }>("SELECT count(*) n FROM sessions WHERE status='COMPLETED'")[0]!.n, 2)
})
