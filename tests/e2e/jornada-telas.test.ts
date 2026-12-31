// AC39 no app real: captura as telas da jornada e aciona cada controle que apareceu nelas. Botão visto e nunca acionado, ou sem efeito, falha.
import assert from 'node:assert/strict'
import { mkdtempSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import type { ElectronApplication, Locator, Page } from 'playwright'
import { rig } from '../fixtures/app.ts'
import type { Rig } from '../fixtures/app.ts'
import { begin, day, itemIn, play, tomorrow } from '../fixtures/student.ts'
import { answer, button, byMouse, current, expand, lapse, open, plant, profile, settle, shot, turned, walk } from './apoio.ts'
import type { Press } from './apoio.ts'

const seen = new Map<string, string>(), used = new Set<string>()
const key = (name: string) => name.split('\n')[0]!.replace(/\d+/g, 'N').replace(/^Dia N.*/s, 'Dia N').replace(/^Hoje você vai .*/s, 'Hoje você vai').trim()
const nameOf = (target: Locator) => target.evaluate(el => el.getAttribute('aria-label') ?? (el as HTMLElement).innerText)

/** Captura a tela e anota os botões e grupos expansíveis disponíveis nela. */
async function look(page: Page, name: string): Promise<void> {
  await shot(page, name)
  for (const target of await page.locator('button:visible:enabled, summary:visible').all()) seen.set(key(await nameOf(target)), name)
}
/** Aciona e exige efeito na tela. */
function pressing(page: Page): Press {
  const mouse = byMouse(page)
  return async target => { used.add(key(await nameOf(target))); await mouse(target) }
}
/** Diálogos nativos e navegador não abrem em teste: registra o que seria aberto. */
async function stub(app: ElectronApplication): Promise<string> {
  const dir = mkdtempSync(join(tmpdir(), 'read90-saida-'))
  await app.evaluate(({ dialog, shell }, to) => {
    const g = globalThis as unknown as { links: string[]; pickers: number }
    g.links = []
    g.pickers = 0
    dialog.showSaveDialog = (async (_w: unknown, o: { defaultPath?: string }) => ({ canceled: false, filePath: `${to}/${o.defaultPath!.split('/').at(-1)}` })) as unknown as typeof dialog.showSaveDialog
    dialog.showOpenDialog = (async () => { g.pickers++; return { canceled: true, filePaths: [] } }) as unknown as typeof dialog.showOpenDialog
    shell.openExternal = async (url: string) => { g.links.push(url) }
  }, dir)
  return dir
}
const links = (app: ElectronApplication) => app.evaluate(() => (globalThis as unknown as { links: string[] }).links)
const pickers = (app: ElectronApplication) => app.evaluate(() => (globalThis as unknown as { pickers: number }).pickers)
async function days(r: Rig, n: number): Promise<void> {
  for (let i = 0; i < n; i++) {
    const v = await day(r.app, r.clock)
    assert.equal(v.screen.type, 'summary', `o dia ${i + 1} semeado parou em ${v.screen.type}`)
    tomorrow(r.clock)
  }
}

test('AC39 início, Preferências e Evolução vazia', { timeout: 60_000 }, async t => {
  const p = profile()
  const { app, page } = await open(t, p.env())
  const out = await stub(app), press = pressing(page)
  await page.getByText('Dia 1 de 90').waitFor()
  await look(page, 'inicio')
  await press(page.locator('.focus'))
  await press(button(page, 'Configurar IA'))
  await press(button(page, 'Read90, ir para Hoje'))
  await press(button(page, 'Evolução'))
  await look(page, 'evolucao-vazia')
  await press(button(page, 'Exportar relatório'))
  await press(button(page, 'Exportar resultados em CSV'))
  await press(button(page, 'Preferências'))
  await page.getByRole('heading', { name: 'Conta Claude' }).waitFor()
  await look(page, 'preferencias')
  // Só uma linha fica aberta por vez.
  const row = (name: string) => press(page.locator('summary').filter({ has: page.getByRole('heading', { name, exact: true }) }))
  await row('Conta Claude')
  await look(page, 'preferencias-conta')
  await press(button(page, 'Usar minha conta Claude'))
  await press(button(page, 'Autorizar envios'))
  await page.getByText('Conectada', { exact: true }).first().waitFor()
  await look(page, 'preferencias-conectada')
  await row('Avançado')
  await look(page, 'preferencias-avancado')
  await press(button(page, 'Verificar conexão'))
  await press(button(page, 'Testar com um envio'))
  await press(button(page, 'Cancelar'))
  await press(button(page, 'Ativar comparação'))
  const compare = page.getByRole('switch', { name: 'Comparar formatos de treino' })
  assert.ok(await compare.isChecked())
  await compare.click()
  await turned(compare, false)
  assert.deepEqual(p.query('SELECT enabled, asked FROM adaptive_settings'), [{ enabled: 0, asked: 1 }])
  await press(button(page, 'Exportar registro do piloto'))
  await press(button(page, 'Copiar diagnóstico técnico'))
  await press(button(page, 'Começar nova jornada'))
  await press(button(page, 'Cancelar'))
  await row('Conta Claude')
  await press(button(page, 'Usar modo local'))
  await row('Notícias reais')
  await look(page, 'preferencias-noticias')
  await row('Perfil')
  await look(page, 'preferencias-perfil')
  await page.getByLabel('Nome').fill('Ana')
  await page.getByLabel('Nome').press('Enter')
  await page.getByText('Salvo', { exact: true }).waitFor()
  assert.deepEqual(p.query('SELECT name FROM profiles'), [{ name: 'Ana' }])
  await row('Backup')
  await look(page, 'preferencias-backup')
  await press(button(page, 'Exportar backup'))
  // Cancelar o seletor de arquivo não muda a tela: o efeito esperado é só ele ter sido aberto.
  for (const [i, [name, where]] of ([['Restaurar backup', 'Backup'], ['Selecionar executável', 'Avançado']] as const).entries()) {
    if (where !== 'Backup') await row(where)
    used.add(name)
    await button(page, name).click()
    for (let n = 0; n < 20 && await pickers(app) < i + 1; n++) await page.waitForTimeout(100)
    assert.equal(await pickers(app), i + 1, name)
    assert.equal(await page.getByRole('alert').count(), 0, name)
  }
  for (const name of ['New General Service List 1.2', 'CC BY-SA 4.0', 'IFCE', 'CC BY-NC 3.0 BR']) { used.add(key(name)); await button(page, name).click() }
  for (let i = 0; i < 20 && (await links(app)).length < 4; i++) await page.waitForTimeout(100)
  assert.deepEqual(await links(app), ['https://www.newgeneralservicelist.com/', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://educapes.capes.gov.br/handle/capes/564131', 'https://creativecommons.org/licenses/by-nc/3.0/br/'])
  assert.deepEqual(readdirSync(out).map(f => f.split('.').at(-1)).sort(), ['csv', 'csv', 'html', 'zip'])
  await press(button(page, 'Hoje'))
})

test('AC39 escolha de não comparar formatos, começar, pausar e retomar', { timeout: 40_000 }, async t => {
  const p = profile()
  const { page } = await open(t, p.env())
  const press = pressing(page)
  await button(page, 'Preferências').click()
  await expand(page, 'Avançado')
  await press(button(page, 'Manter o treino padrão'))
  await button(page, 'Hoje').click()
  await press(button(page, 'Começar diagnóstico'))
  await press(button(page, 'Pausar'))
  await press(button(page, 'Retomar'))
  await button(page, 'Ainda não sei').waitFor()
  assert.deepEqual(p.query('SELECT enabled, asked FROM adaptive_settings'), [{ enabled: 0, asked: 1 }])
})

test('AC39 leitura, dica, erro, escrita e pausa', { timeout: 90_000 }, async t => {
  const p = profile(), r = rig()
  await days(r, 2)
  const v = await play(r.app, r.clock, begin(r.app), { until: x => x.screen.type === 'item' && x.screen.item.mode !== 'exposure' && !x.screen.item.timedReading && !!x.screen.item.passageEn && !x.screen.item.options.length && x.screen.item.hintsLeft > 1 })
  assert.equal(v.screen.type, 'item', 'falta leitura com resposta escrita no treino semeado')
  const { app, page } = await open(t, p.env(plant(p, r)))
  await stub(app)
  const press = pressing(page)
  await page.locator('#start').waitFor()
  await look(page, 'retomar-hoje')
  await press(page.locator('#start'))
  if (await button(page, 'Retomar').isVisible()) { await look(page, 'treino-pausado'); await press(button(page, 'Retomar')) }
  await look(page, 'leitura')
  // O ditado do Mac não abre em teste: confere o pedido feito ao sistema.
  await app.evaluate(({ Menu }) => { const g = globalThis as unknown as { asked: string[] }; g.asked = []; Menu.sendActionToFirstResponder = action => { g.asked.push(action) } })
  used.add('Responder falando')
  await button(page, 'Responder falando').click()
  for (let i = 0; i < 50 && !(await app.evaluate(() => (globalThis as unknown as { asked: string[] }).asked.length)); i++) await page.waitForTimeout(100)
  assert.deepEqual(await app.evaluate(() => (globalThis as unknown as { asked: string[] }).asked), ['startDictation:'])
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'answer')
  await press(page.locator('.passage [data-w]').first())
  // Sem arquivo na pasta Musica, não há controle (jornada de música em musica.test.ts).
  assert.equal(await button(page, 'Música de fundo').count() + await button(page, 'Parar música').count(), 0)
  await press(button(page, 'Ver pista'))
  await look(page, 'dica')
  if (await button(page, 'Ver outra pista').isVisible()) await press(button(page, 'Ver outra pista'))
  assert.equal(await button(page, 'Problema com a questão').count(), 0)
  await answer(page, p, 'wrong', press)
  await page.locator('.verdict').waitFor()
  await look(page, 'erro')
  // A contestação fica dentro da dúvida.
  await press(button(page, 'Tirar uma dúvida'))
  if (await button(page, 'Rever correção').isVisible()) await press(button(page, 'Rever correção'))
  await press(button(page, /^(Continuar|Completar resposta|Tentar de novo|Agora (?:escreva|escolha) você)$/))
  await press(button(page, 'Pausar'))
  await look(page, 'pausa')
  await press(button(page, 'Hoje tenho pouco tempo'))
  // Encurtar pode reabrir em uma palavra, em um exemplo ou na mesma questão.
  await walk(page, p, { press, until: s => s === 'item' })
  assert.equal(await button(page, 'Problema com a questão').count(), 0)
  if (await button(page, 'Ainda não sei').isVisible()) await press(button(page, 'Ainda não sei'))
  for (const s of ['Pausar', 'Salvar e sair']) await press(button(page, s))
  await page.locator('#start').waitFor()
})

test('AC39 escrita com correção pelo Claude e por fim o encerramento, o resumo e a Evolução', { timeout: 90_000 }, async t => {
  const p = profile(), r = rig({ ai: true })
  await days(r, 3)
  const start = begin(r.app)
  const writing = await play(r.app, r.clock, start, { until: x => x.activeMs > 40 * 60_000 && x.screen.type === 'item' && x.screen.item.mode !== 'exposure' && !x.screen.item.options.length && x.screen.item.responseLocale === 'en-US' && !x.screen.item.check && !x.screen.item.ladder && !itemIn(r.app, x.screen.item.presentationId).private.exhaustive })
  assert.equal(writing.screen.type, 'item', 'falta escrita livre no treino semeado')
  await lapse(r, writing, start.budgetMs, 0)
  const { app, page } = await open(t, p.env(plant(p, r)))
  await stub(app)
  const press = pressing(page)
  await press(page.locator('#start'))
  if (await button(page, 'Retomar').isVisible()) await press(button(page, 'Retomar'))
  await look(page, 'escrita')
  await press(button(page, 'Ver blocos prontos'))
  await page.getByRole('textbox').fill('My neighbor painted the old wall before the rain.')
  await press(button(page, 'Verificar'))
  await page.locator('.verdict').waitFor()
  await look(page, 'correcao-do-claude')
  assert.equal(p.calls().filter(c => c.kind === 'inference' && c.stdin!.includes('painted the old wall')).length, 1)
  await press(button(page, 'Tirar uma dúvida'))
  for (const [i, question] of ['O que é artigo?', 'E quando uso an?'].entries()) {
    await page.getByLabel('Sua dúvida, em português').fill(question)
    if (i) await page.keyboard.press('Enter')
    else await press(button(page, 'Perguntar'))
    await page.getByText('Exemplo: I am a teacher (sou professor).').nth(i).waitFor()
  }
  await shot(page, 'duvida-na-correcao')
  const doubts = p.calls().filter(c => c.kind === 'inference' && c.stdin!.includes('"question"'))
  assert.deepEqual(doubts.map(c => c.argv.slice(c.argv.indexOf('--model'), c.argv.indexOf('--model') + 2)), [['--model', 'claude-sonnet-5-6'], ['--model', 'claude-sonnet-5-6']])
  const last = JSON.parse(doubts[1]!.stdin!) as { question: string; answer: string; history: unknown[] }
  assert.deepEqual([last.question, last.answer, last.history.length], ['E quando uso an?', 'My neighbor painted the old wall before the rain.', 1])
  await press(button(page, 'Continuar mais tarde'))
  await press(page.locator('#start'))
  await walk(page, p, { press, until: s => s === 'summary' })
  await look(page, 'encerramento')
  await press(button(page, 'Concluir'))
  await button(page, 'Ver resumo').waitFor()
  await look(page, 'hoje-encerrado')
  await press(button(page, 'Ler um texto curto'))
  await press(button(page, 'Ler'))
  await press(button(page, 'Voltar para Hoje'))
  await press(button(page, 'Ver resumo'))
  await press(button(page, 'Voltar para Hoje'))
  await press(button(page, 'Evolução'))
  await page.getByRole('heading', { level: 1, name: 'Evolução' }).waitFor()
  await look(page, 'evolucao')
  // Abre tudo, inclusive o que fica dentro de "Ver detalhes".
  const closed = page.locator('details:not([open]) > summary:visible')
  for (let n = 0; await closed.count() > 0; n++) {
    assert.ok(n < 30, 'os itens não ficam abertos')
    const s = closed.first()
    used.add(key(await nameOf(s)))
    await s.click()
    await settle(page)
  }
  await look(page, 'evolucao-detalhes')
  await press(page.getByRole('main').getByRole('button', { name: /^Dia 4\b/ }).first())
  const back = page.getByRole('main').getByRole('button', { name: /^(Voltar para )?Evolução$/ })
  await back.waitFor()
  await look(page, 'evolucao-treino')
  await press(page.locator('summary').filter({ hasText: 'Texto' }).first())
  await press(button(page, 'Rever correção').first())
  await press(back)
  // A lua e o sol do topo, e o treino seguinte liberado na mesma data.
  await press(button(page, 'Hoje'))
  await press(button(page, 'Modo escuro'))
  await press(button(page, 'Modo claro'))
  await press(page.locator('#start'))
  await page.locator('#start').waitFor({ state: 'detached' })
})

test('AC39 prova do dia 30, sem ajuda na tela', { timeout: 420_000 }, async t => {
  const p = profile(), r = rig()
  await days(r, 29)
  const { app, page } = await open(t, p.env(plant(p, r)))
  await stub(app)
  const press = pressing(page)
  await page.getByText('Dia 30 de 90').waitFor()
  await look(page, 'prova-hoje')
  await press(page.locator('.focus'))
  await press(page.locator('#start'))
  await walk(page, p, { press, until: s => s === 'item' })
  await look(page, 'prova')
  assert.equal(current(p).usage, 'assessment')
  assert.equal(await button(page, 'Ver pista').count(), 0)
  await page.getByText('Prova sem ajuda. A correção aparece no fim.').waitFor()
  await answer(page, p, 'right', press)
  assert.equal(await page.locator('.verdict').count(), 0, 'a prova não mostra correção antes da entrega')
  await press(button(page, 'Pausar'))
  await press(button(page, 'Salvar e sair'))
})

test('AC39 AC34 dia 90: a última questão conclui o programa, sem dia 91, e o relatório continua acessível', { timeout: 1_200_000 }, async t => {
  const p = profile(), r = rig()
  await days(r, 89)
  const asked = () => (r.app.ctx.db.prepare("SELECT count(*) n FROM presentations p JOIN sessions s ON s.id=p.sessionId WHERE s.ordinal=90").get() as { n: number }).n
  const v = await play(r.app, r.clock, begin(r.app), { until: x => x.screen.type === 'item' && asked() >= 20 })
  assert.equal(v.screen.type, 'item', 'a prova final semeada precisa parar perto do fim')
  const { app, page } = await open(t, p.env(plant(p, r)))
  await stub(app)
  const press = pressing(page)
  await page.getByText('Dia 90 de 90').waitFor()
  await press(page.locator('#start'))
  await walk(page, p, { press, until: s => s === 'summary' })
  await look(page, 'final-resumo')
  await press(page.locator('summary').filter({ hasText: 'Números do treino' }))
  await page.getByText('Tempo ativo', { exact: true }).waitFor()
  await press(button(page, 'Concluir'))
  await page.getByText('90 treinos concluídos').waitFor()
  await look(page, 'final')
  await press(button(page, 'Exportar relatório'))
  await press(button(page, 'Ver resumo'))
  await press(button(page, 'Voltar para Hoje'))
  await press(button(page, 'Ver evolução'))
  await look(page, 'final-evolucao')
  for (const name of ['Ver detalhes', 'Provas', 'Dias anteriores']) await press(page.locator('summary').filter({ hasText: name }))
  assert.deepEqual(p.query("SELECT count(*) n, max(ordinal) last FROM sessions WHERE kind='day'"), [{ n: 90, last: 90 }])
  assert.equal(await page.locator('#start').count(), 0)
})

test('AC39 todo controle visto nas capturas foi acionado e teve efeito', () => {
  const idle = [...seen].filter(([name]) => name && !used.has(name)).map(([name, where]) => `${name} (${where})`)
  assert.deepEqual(idle, [])
})
