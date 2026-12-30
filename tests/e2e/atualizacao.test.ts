// "Atualizar" no pacote real: dois pacotes montados do out/ atual, copiados para pastas temporárias. Nada toca em /Applications nem no perfil real.
// Janela escondida por --oculto; sem chaveiro (--use-mock-keychain); CLI do Claude nunca é chamada (modo local).
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import type { ChildProcess } from 'node:child_process'
import { appendFileSync, chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { after, before, test } from 'node:test'
import type { TestContext } from 'node:test'
import { chromium } from 'playwright'
import type { Page } from 'playwright'
import { day17 } from '../fixtures/day17.ts'
import { button, pause, quiet, root } from './apoio.ts'

// Sempre no disco interno: o app reaberto pelo macOS não lê um disco externo sem permissão, e o teste esperaria por ela para sempre.
const work = mkdtempSync(join(execFileSync('/usr/bin/getconf', ['DARWIN_USER_TEMP_DIR'], { encoding: 'utf8' }).trim(), 'read90-atualizar-'))
const version = (JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { version: string }).version
const next = version.replace(/\d+$/, n => String(Number(n) + 1))
let current: string, newer: string

const sh = (file: string, ...args: string[]) => execFileSync(file, args, { encoding: 'utf8', cwd: root, stdio: ['ignore', 'pipe', 'pipe'] })
const build = (name: string, v: string) => {
  const out = join(work, name)
  sh(join(root, 'node_modules/.bin/electron-builder'), '--mac', '--arm64', '--dir', '--publish', 'never', `-c.directories.output=${out}`, `-c.extraMetadata.version=${v}`)
  return join(out, 'mac-arm64/Read90.app')
}
const plistOf = (app: string, key: string) => sh('/usr/bin/plutil', '-extract', key, 'raw', join(app, 'Contents/Info.plist')).trim()
const ditto = (from: string, to: string) => { rmSync(to, { recursive: true, force: true }); sh('/usr/bin/ditto', from, to) }

before(async () => {
  current = build('atual', version)
  newer = build('nova', next)
})

test('o pacote não leva nenhuma música: nem as faixas antigas, nem o arquivo do aluno', () => {
  const inside = sh(join(root, 'node_modules/.bin/asar'), 'list', join(current, 'Contents/Resources/app.asar'))
  assert.doesNotMatch(inside, /lofi|musica|\.m4a/i)
  assert.equal(sh('/usr/bin/find', current, '-iname', '*.m4a', '-o', '-iname', '*lofi*', '-o', '-iname', 'Musica'), '')
})
after(() => { rmSync(work, { recursive: true, force: true }) })

/** Só os processos abertos com a pasta deste teste. */
const mine = (dir: string) => sh('/bin/ps', '-axww', '-o', 'pid=,command=').split('\n').filter(l => l.includes(dir)).map(l => Number.parseInt(l))
const kill = (dir: string) => { for (const pid of mine(dir)) { try { process.kill(pid, 'SIGKILL') } catch { /* já saiu */ } } }

async function connect(data: string): Promise<Page> {
  const port = join(data, 'DevToolsActivePort')
  // A troca copia e confere 250 MB duas vezes, e o macOS examina o app na primeira abertura: com a máquina ocupada passa de 90 s.
  for (let i = 0; i < 3000 && !existsSync(port); i++) await pause(100)
  const browser = await chromium.connectOverCDP(`http://127.0.0.1:${readFileSync(port, 'utf8').split('\n')[0]}`)
  const context = browser.contexts()[0]!
  const page = context.pages()[0] ?? await context.waitForEvent('page')
  // A cópia recém-feita do app demora na primeira abertura, e a assinatura de 250 MB leva segundos a conferir.
  page.setDefaultTimeout(60_000)
  await quiet(page)
  await page.getByRole('heading', { level: 1 }).waitFor()
  return page
}

/** Pasta de teste com o app "instalado" em apps/ e o progresso do dia 17 em dados/. */
async function machine(t: TestContext) {
  const dir = mkdtempSync(join(work, 'mac-')), apps = join(dir, 'apps'), data = join(dir, 'dados')
  mkdirSync(apps); mkdirSync(data)
  const app = join(apps, 'Read90.app'), staged = join(data, 'Atualizacao', 'Read90.app')
  ditto(current, app)
  const { rig } = await day17()
  rig.app.close()
  sh('/bin/cp', rig.dbPath, join(data, 'read90.sqlite'))
  t.after(() => { kill(dir); chmodSync(apps, 0o755) })
  let child: ChildProcess
  const start = async () => {
    rmSync(join(data, 'DevToolsActivePort'), { force: true })
    child = spawn(join(app, 'Contents/MacOS/Read90'), [`--user-data-dir=${data}`, '--remote-debugging-port=0', '--oculto', '--use-mock-keychain'], { stdio: 'ignore', env: { PATH: '/usr/bin:/bin', HOME: process.env.HOME, TMPDIR: tmpdir() } })
    return connect(data)
  }
  const stage = (from: string) => { mkdirSync(join(data, 'Atualizacao'), { recursive: true }); ditto(from, staged) }
  /** Clica em Atualizar e devolve a tela do app reaberto. */
  const update = async (page: Page) => {
    rmSync(join(data, 'DevToolsActivePort'), { force: true })
    const gone = new Promise(done => { child.once('exit', done) })
    await button(page, `Atualizar para a versão ${next}`).click()
    await gone
    return connect(data)
  }
  /** Todas as linhas de todas as tabelas. */
  const progress = () => {
    const db = new DatabaseSync(join(data, 'read90.sqlite'), { readOnly: true })
    try {
      return (db.prepare("SELECT name FROM sqlite_schema WHERE type='table' ORDER BY name").all() as { name: string }[])
        .map(({ name }) => [name, db.prepare(`SELECT * FROM "${name}" ORDER BY rowid`).all()])
    } finally { db.close() }
  }
  return { dir, apps, data, app, staged, start, stage, update, progress }
}

/** O mesmo que voltar o foco à janela. */
const focus = (page: Page) => page.evaluate(() => { window.dispatchEvent(new Event('focus')) })
const updateButton = (page: Page) => page.getByRole('button', { name: /^Atualizar/ })
const offered = (page: Page) => page.evaluate(async () => { const r = await window.read90.call('getUpdate', undefined); return r.ok ? r.data.version : 'erro' })

test('sem pacote não há botão; pacote errado, antigo, adulterado ou com link é ignorado', { timeout: 600_000 }, async t => {
  const m = await machine(t)
  const page = await m.start()
  await page.getByText('Dia 17 de 90').waitFor()
  assert.equal(await offered(page), null)
  assert.equal(await updateButton(page).count(), 0)

  const edit = (key: string, value: string) => {
    sh('/usr/bin/plutil', '-replace', key, '-string', value, join(m.staged, 'Contents/Info.plist'))
    sh('/usr/bin/codesign', '--force', '--sign', '-', m.staged)
  }
  const bad: [string, () => void][] = [
    ['identificador errado', () => { m.stage(newer); edit('CFBundleIdentifier', 'br.com.outro.app') }],
    ['versão igual', () => m.stage(current)],
    ['versão menor', () => { m.stage(newer); edit('CFBundleShortVersionString', '1.0.0') }],
    ['adulterado', () => { m.stage(newer); appendFileSync(join(m.staged, 'Contents/Resources/LICENCAS.md'), '\nx') }],
    ['link no pacote', () => { rmSync(m.staged, { recursive: true, force: true }); symlinkSync(newer, m.staged) }],
    ['link na pasta', () => { rmSync(join(m.data, 'Atualizacao'), { recursive: true, force: true }); symlinkSync(join(newer, '..'), join(m.data, 'Atualizacao')) }],
  ]
  for (const [what, place] of bad) {
    place()
    assert.equal(await offered(page), null, what)
    await focus(page)
    const refused = await page.evaluate(async () => (await window.read90.call('applyUpdate', undefined)).ok)
    assert.equal(refused, false, what)
    assert.equal(await updateButton(page).count(), 0, what)
  }
  assert.equal(plistOf(m.app, 'CFBundleShortVersionString'), version)
})

test('botão em Hoje e Preferências; troca completa com progresso idêntico', { timeout: 600_000 }, async t => {
  const m = await machine(t)
  let page = await m.start()
  await page.getByText('Dia 17 de 90').waitFor()
  m.stage(newer)
  await focus(page)
  await updateButton(page).waitFor()
  await button(page, 'Preferências').click()
  await page.getByRole('heading', { name: 'Preferências', level: 1 }).waitFor()
  await updateButton(page).waitFor()
  const rows = m.progress()
  page = await m.update(page)

  await page.getByText(`Atualizado para a versão ${next}.`).waitFor()
  assert.equal(plistOf(m.app, 'CFBundleShortVersionString'), next)
  sh('/usr/bin/codesign', '--verify', '--deep', '--strict', m.app)
  assert.deepEqual(m.progress(), rows)
  assert.deepEqual(readdirSync(m.apps), ['Read90.app'])
  assert.equal(existsSync(m.staged), false, 'o pacote usado sai da pasta Atualizacao')
  const kept = join(m.data, 'backups/antes-da-atualizacao')
  assert.equal(plistOf(join(kept, 'Read90-anterior.app'), 'CFBundleShortVersionString'), version)
  assert.equal(readdirSync(kept).filter(n => n.endsWith(`-${version}`) && existsSync(join(kept, n, 'read90.sqlite'))).length, 1)
  assert.equal(await updateButton(page).count(), 0)
  // O aviso sai uma vez só.
  assert.equal(existsSync(join(m.data, 'atualizacao-resultado')), false)

})

test('no meio da resposta: o botão está no treino e a troca guarda o texto digitado', { timeout: 600_000 }, async t => {
  const m = await machine(t)
  let page = await m.start()
  await page.getByText('Dia 17 de 90').waitFor()
  await page.locator('#start').click()
  await page.locator('#start').waitFor({ state: 'detached' })
  // Anda até a primeira questão que se responde escrevendo.
  const field = page.locator('#answer')
  for (let i = 0; i < 200 && !await field.isVisible(); i++) {
    for (const next of [button(page, 'Continuar'), button(page, 'Ainda não sei'), button(page, 'Pular o jogo'), page.locator('.senses button').first()]) {
      if (await next.isVisible() && await next.isEnabled()) { await next.click(); break }
    }
    await pause(250)
  }
  const text = 'Hello, I am still writ'
  await field.fill(text)
  m.stage(newer)
  await focus(page)
  await updateButton(page).waitFor()
  // Clica na hora, antes da gravação automática do rascunho.
  await field.fill(`${text}ing`)
  page = await m.update(page)
  await page.getByText(`Atualizado para a versão ${next}.`).waitFor()
  assert.equal(plistOf(m.app, 'CFBundleShortVersionString'), next)
  await page.locator('#start').click()
  const kept = page.locator('#answer')
  await button(page, 'Retomar').or(kept).first().waitFor()
  if (await button(page, 'Retomar').isVisible()) await button(page, 'Retomar').click()
  await kept.waitFor()
  assert.equal(await kept.inputValue(), `${text}ing`)
})

test('na prova (diagnóstico do dia 1) o botão também aparece', { timeout: 600_000 }, async t => {
  const m = await machine(t)
  rmSync(join(m.data, 'read90.sqlite'))
  const page = await m.start()
  await button(page, 'Começar diagnóstico').click()
  await button(page, 'Ainda não sei').waitFor()
  m.stage(newer)
  await focus(page)
  await updateButton(page).waitFor()
})

test('falha no meio da troca: o app antigo continua, reabre e o banco fica intacto', { timeout: 600_000 }, async t => {
  const m = await machine(t)
  let page = await m.start()
  await page.getByText('Dia 17 de 90').waitFor()
  m.stage(newer)
  await focus(page)
  await updateButton(page).waitFor()
  const rows = m.progress()
  // Sem permissão de escrita ao lado do app: a cópia da versão nova falha depois dos backups.
  chmodSync(m.apps, 0o555)
  page = await m.update(page)

  await page.getByText('Não atualizou. Seu progresso está intacto.').waitFor()
  assert.equal(plistOf(m.app, 'CFBundleShortVersionString'), version)
  sh('/usr/bin/codesign', '--verify', '--deep', '--strict', m.app)
  assert.deepEqual(m.progress(), rows)
  assert.equal(existsSync(m.staged), true, 'o pacote fica para tentar de novo')
  await updateButton(page).waitFor()
})
