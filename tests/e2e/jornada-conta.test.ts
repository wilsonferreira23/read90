// Conta Claude, modo local e personalização no app real. A CLI é o processo falso: nenhuma chamada sai do Mac.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import type { ElectronApplication, Page } from 'playwright'
import { rig } from '../fixtures/app.ts'
import { begin, day, itemIn, must, play, tomorrow } from '../fixtures/student.ts'
import { answer, button, byMouse, enter, expand, mainText, open, pause, plant, profile, shot, turned, walk } from './apoio.ts'
import type { Profile } from './apoio.ts'

const settings = async (page: Page) => { await button(page, 'Preferências').click(); await page.getByRole('heading', { name: 'Conta Claude' }).waitFor() }
const inferences = (p: Profile) => p.calls().filter(c => c.kind === 'inference')
/** Terceiro treino parado em uma escrita livre, que a correção local não decide. */
async function atWriting(p: Profile): Promise<string> {
  const r = rig()
  for (let i = 0; i < 2; i++) { await day(r.app, r.clock); tomorrow(r.clock) }
  const v = await play(r.app, r.clock, begin(r.app), { until: x => {
    if (x.screen.type !== 'item' || x.screen.item.mode === 'exposure' || x.screen.item.options.length || x.screen.item.responseLocale !== 'en-US') return false
    return !itemIn(r.app, x.screen.item.presentationId).private.exhaustive
  } })
  assert.equal(v.screen.type, 'item', 'o treino semeado precisa parar em uma escrita livre')
  return plant(p, r)
}

test('AC25 sem conta: o treino abre, o texto fica pendente com aviso claro e recebe uma só nota quando a conta é ligada', { timeout: 100_000 }, async t => {
  const p = profile({ auth: { loggedIn: false } })
  const now = await atWriting(p)
  const { page } = await open(t, p.env(now))
  await page.getByText(/^Modo local/).waitFor()
  await shot(page, 'modo-local-hoje')
  await enter(page)
  const text = 'My neighbor painted the old wall before the rain.'
  await page.getByRole('textbox').fill(text)
  await button(page, 'Verificar').click()
  await page.locator('.verdict').waitFor()
  await shot(page, 'modo-local-pendente')
  assert.match(await mainText(page), /aguarda|pendente|depois/i)
  const attempt = () => p.query<{ id: string; status: string }>(`SELECT a.id, g.status FROM attempts a JOIN grades g ON g.attemptId=a.id AND g.current=1 WHERE a.text='${text}'`)
  assert.deepEqual(attempt().map(a => a.status), ['pending'])
  await button(page, /^(Continuar|Completar resposta|Tentar de novo)$/).click()
  await page.locator('.verdict').waitFor({ state: 'detached' })
  assert.equal(inferences(p).length, 0)
  await button(page, 'Pausar').click()
  await button(page, 'Salvar e sair').click()

  await settings(page)
  await expand(page, 'Avançado')
  await button(page, 'Verificar conexão').click()
  await page.getByText('Entre no Claude Code com a conta da sua assinatura e verifique de novo.').waitFor()
  await shot(page, 'conta-sem-login')
  assert.equal(inferences(p).length, 0)

  p.script({})
  await expand(page, 'Conta Claude')
  await button(page, 'Usar minha conta Claude').click()
  await button(page, 'Autorizar envios').click()
  await button(page, 'Usar modo local').waitFor()
  for (let i = 0; i < 60 && attempt()[0]?.status !== 'judged'; i++) await pause(250)
  assert.deepEqual(attempt().map(a => a.status), ['judged'])
  assert.equal(inferences(p).filter(c => c.stdin!.includes(text)).length, 1)
})

test('AC29 sem consentimento, sem login, com chave de API ou rota alternativa: nenhuma inferência, motivo na tela e nada da conta no disco', { timeout: 200_000 }, async t => {
  const cases: { name: string; auth?: object; env?: Record<string, string>; expect: RegExp }[] = [
    { name: 'sem login', auth: { loggedIn: false }, expect: /Entre no Claude Code com a conta da sua assinatura/ },
    { name: 'chave de API', auth: { loggedIn: true, authMethod: 'api_key', apiProvider: 'firstParty', apiKeySource: 'ANTHROPIC_API_KEY', email: 'pessoa@example.test' }, expect: /não está usando o login claude\.ai/ },
    { name: 'outro provedor', auth: { loggedIn: true, authMethod: 'claude.ai', apiProvider: 'bedrock', email: 'pessoa@example.test' }, expect: /não está usando o login claude\.ai/ },
    { name: 'endereço alternativo', env: { ANTHROPIC_BASE_URL: 'https://segredo-de-teste.example' }, expect: /outra forma de acesso configurada \(ANTHROPIC_BASE_URL\)/ },
  ]
  for (const c of cases) {
    const p = profile(c.auth ? { auth: c.auth } : {})
    const now = await atWriting(p)
    const { app, page } = await open(t, { ...p.env(now), ...c.env })
    // Uma resposta à espera de correção: se a rota passasse, ela seria enviada.
    await enter(page)
      await page.getByRole('textbox').fill('My neighbor painted the old wall before the rain.')
    await button(page, 'Verificar').click()
    await page.locator('.verdict').waitFor()
    assert.equal(inferences(p).length, 0, `${c.name}: enviou sem consentimento`)
    await button(page, 'Pausar').click()
    await button(page, 'Salvar e sair').click()
    await settings(page)
    await expand(page, 'Conta Claude')
    await button(page, 'Usar minha conta Claude').click()
    await page.getByRole('dialog').waitFor()
    if (c === cases[0]) await shot(page, 'consentimento')
    assert.deepEqual(p.calls(), [], `${c.name}: consultou a CLI antes da autorização`)
    await button(page, 'Autorizar envios').click()
    await page.getByText(c.expect).first().waitFor()
    await pause(500)
    assert.equal(inferences(p).length, 0, `${c.name}: enviou pela rota errada`)
    assert.ok(p.query<{ n: number }>("SELECT count(*) n FROM jobs WHERE type='grade'")[0]!.n > 0, `${c.name}: a fila foi perdida`)
    await app.close()
    for (const file of readdirSync(p.dataDir, { recursive: true }) as string[]) {
      const path = join(p.dataDir, file)
      if (statSync(path).isFile()) assert.doesNotMatch(readFileSync(path, 'latin1'), /pessoa@example\.test|segredo-de-teste/, `${c.name}: ${file} guardou dado da conta`)
    }
  }
})

/** Os diálogos nativos não abrem em teste: a escolha do arquivo é simulada, o resto do caminho é real. */
const choose = (app: ElectronApplication, path: string) => app.evaluate(({ dialog }, filePath) => {
  dialog.showSaveDialog = (async () => ({ canceled: false, filePath })) as unknown as typeof dialog.showSaveDialog
  dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: [filePath] })) as unknown as typeof dialog.showOpenDialog
}, path)

const same = (what: string, now: Record<string, string[]>, before: Record<string, string[]>) => {
  for (const [name, rows] of Object.entries(before)) assert.deepEqual(now[name]!.filter(x => !rows.includes(x)).concat(rows.filter(x => !now[name]!.includes(x))), [], `${what} mudou ${name}`)
}

test('AC72 desligar a comparação e restaurar o backup preservam cartões, rascunho, sorteios e histórico', { timeout: 120_000 }, async t => {
  const p = profile()
  const r = rig()
  must(r.app.adaptive.setEnabled(true, 0) as never)
  const drawn = () => (r.app.ctx.db.prepare('SELECT count(*) n FROM method_assignments').get() as { n: number }).n
  for (let i = 0; i < 25 && (i < 8 || !drawn()); i++) { await day(r.app, r.clock); tomorrow(r.clock) }
  assert.ok(drawn() > 0, 'a jornada semeada precisa ter sorteios')
  await play(r.app, r.clock, begin(r.app), { until: v => v.activeMs > 10 * 60_000 && v.screen.type === 'item' && !v.screen.item.options.length && v.screen.item.mode !== 'exposure' && !v.screen.item.timedReading })
  const now = plant(p, r)
  const { app, page } = await open(t, p.env(now))
  await enter(page)
  await page.getByRole('textbox').fill('rascunho que precisa voltar')
  await page.getByText('Rascunho salvo').waitFor()
  await button(page, 'Pausar').click()
  await button(page, 'Salvar e sair').click()

  const tables = ['cards', 'review_events', 'attempts', 'grades', 'evidence', 'method_pairs', 'method_assignments', 'method_checks', 'method_decisions', 'summaries', 'presentations']
  const known = new Set(p.query<{ name: string }>("SELECT name FROM sqlite_master WHERE type='table'").map(x => x.name))
  const state = () => Object.fromEntries(tables.filter(name => known.has(name)).map(name => [name, p.query(`SELECT * FROM ${name}`).map(x => JSON.stringify(x)).sort()]))
  const before = state()
  assert.ok(before.cards!.length && before.method_assignments!.length && before.presentations!.some(x => x.includes('rascunho que precisa voltar')))

  await settings(page)
  await expand(page, 'Avançado')
  const compare = page.getByRole('switch', { name: 'Comparar formatos de treino' })
  assert.ok(await compare.isChecked())
  await compare.press('Space')
  await turned(compare, false)
  await compare.scrollIntoViewIfNeeded()
  await shot(page, 'personalizacao-desligada')
  // A única novidade é o registro da própria mudança, uma linha por modalidade.
  const off = state()
  const added = off.method_decisions!.filter(x => !before.method_decisions!.includes(x))
  assert.deepEqual(added.map(x => (JSON.parse(x) as { type: string }).type), ['toggle', 'toggle'])
  same('desligar', { ...off, method_decisions: off.method_decisions!.filter(x => !added.includes(x)) }, before)

  const file = join(p.cli, 'copia.read90')
  await choose(app, file)
  await expand(page, 'Backup')
  await button(page, 'Exportar backup').click()
  await page.getByText(/^Arquivo salvo em/).waitFor()

  // O treino segue sem sorteio novo depois de desligar.
  await button(page, 'Hoje').click()
  await enter(page)
  assert.equal(await page.getByRole('textbox').inputValue(), 'rascunho que precisa voltar')
  await answer(page, p, 'right', byMouse(page))
  await walk(page, p, { steps: 12, until: (() => { let n = 0; return () => ++n > 10 })() })
  assert.equal(state().method_assignments!.length, before.method_assignments!.length)
  assert.ok(state().attempts!.length > before.attempts!.length)
  if (await button(page, 'Pausar').isVisible()) await button(page, 'Pausar').click()
  await button(page, 'Salvar e sair').click()

  await settings(page)
  await expand(page, 'Backup')
  await button(page, 'Restaurar backup').click()
  await page.getByRole('dialog').waitFor()
  await shot(page, 'restaurar-previa')
  await page.getByRole('dialog').getByRole('button', { name: 'Restaurar', exact: true }).click()
  await page.locator('#start').waitFor()
  same('restaurar', state(), off)
  await enter(page)
  assert.equal(await page.getByRole('textbox').inputValue(), 'rascunho que precisa voltar')
})
