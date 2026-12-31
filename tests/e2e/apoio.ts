// Apoio dos testes no Electron real: perfil temporário, CLI falsa, estados semeados pelo engine e um aluno que só usa a tela.
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import type { ChildProcess } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import type { TestContext } from 'node:test'
import { _electron, chromium } from 'playwright'
import type { Browser, ElectronApplication, Locator, Page } from 'playwright'
import { installFake } from '../../scripts/fake-claude.mjs'
import type { Item } from '../../src/domain/types.ts'
import type { SessionView } from '../../src/shared/api.ts'
import type { Rig } from '../fixtures/app.ts'
import { spend } from '../fixtures/clock.ts'
import { must, play } from '../fixtures/student.ts'

export const root = join(import.meta.dirname, '..', '..')
export const START = '2026-03-02T09:00:00-03:00'
export const pause = (ms: number) => new Promise<void>(resolve => { setTimeout(resolve, ms) })

/** Um tom curto no lugar da música do aluno, em AAC, pela ferramenta do próprio macOS. */
export function putMusic(dataDir: string, seconds: number, peak = 3000): string {
  const dir = join(dataDir, 'Musica'), wav = join(dataDir, 'tom.wav'), out = join(dir, 'musica.m4a'), n = seconds * 8000
  const data = Buffer.alloc(44 + n * 2)
  data.write('RIFF'); data.writeUInt32LE(36 + n * 2, 4); data.write('WAVEfmt ', 8); data.writeUInt32LE(16, 16); data.writeUInt16LE(1, 20); data.writeUInt16LE(1, 22)
  data.writeUInt32LE(8000, 24); data.writeUInt32LE(16000, 28); data.writeUInt16LE(2, 32); data.writeUInt16LE(16, 34); data.write('data', 36); data.writeUInt32LE(n * 2, 40)
  for (let i = 0; i < n; i++) data.writeInt16LE(Math.round(peak * Math.sin(i / 4)), 44 + i * 2)
  writeFileSync(wav, data)
  mkdirSync(dir, { recursive: true })
  execFileSync('/usr/bin/afconvert', ['-f', 'm4af', '-d', 'aac', wav, out])
  rmSync(wav)
  return out
}

export type Profile = ReturnType<typeof profile>
export function profile(script: object = {}) {
  const dataDir = mkdtempSync(join(tmpdir(), 'read90-e2e-'))
  const cli = mkdtempSync(join(tmpdir(), 'read90-cli-'))
  const claude = installFake(cli, script)
  // Ambiente limpo: um terminal do Claude Code passaria ANTHROPIC_BASE_URL e a rota ficaria ambígua.
  const { PATH = '', HOME = '', TMPDIR = tmpdir() } = process.env
  const env = (now = START, dir = dataDir): Record<string, string> => ({ PATH, HOME, TMPDIR, LANG: 'pt_BR.UTF-8', READ90_TEST: JSON.stringify({ dataDir: dir, now, claude }) })
  const query = <T = Record<string, unknown>>(sql: string) => {
    const db = new DatabaseSync(join(dataDir, 'read90.sqlite'), { readOnly: true })
    try { return db.prepare(sql).all().map(r => ({ ...r })) as T[] } finally { db.close() }
  }
  const calls = () => {
    const log = join(cli, 'calls.jsonl')
    return existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n').map(l => JSON.parse(l) as { kind: string; argv: string[]; env: string[]; stdin?: string }) : []
  }
  /** Troca o comportamento da CLI falsa com o app aberto. */
  const reply = (next: object) => { installFake(cli, next) }
  return { dataDir, cli, claude, env, query, calls, script: reply }
}

/** Leva ao app real o banco que o engine produziu com relógio falso. Devolve a hora em que o app deve abrir. */
export function plant(p: Profile, rig: Rig): string {
  const now = new Date(rig.clock.now()).toISOString()
  rig.app.close()
  copyFileSync(rig.dbPath, join(p.dataDir, 'read90.sqlite'))
  return now
}

/** Joga até uma questão depois de `from` ativos e deixa o tempo passar nela até `ms`, sem responder. */
export async function lapse(r: Rig, start: SessionView, ms: number, from = ms - 4 * 60_000): Promise<SessionView> {
  const v = await play(r.app, r.clock, start, { until: x => x.screen.type === 'item' && x.screen.item.mode !== 'exposure' && !(x.screen.item.timedReading && !x.screen.item.passageHidden) && x.activeMs > from })
  assert.equal(v.screen.type, 'item', 'o treino semeado precisa parar em uma questão aberta')
  const left = ms - must(r.app.engine.getSession({ sessionId: v.sessionId })).activeMs
  if (left > 0) spend(r.app, r.clock, left + 1000, v.sessionId)
  return v
}

/** `before`: argumentos do Electron antes do app, como `-r arquivo.cjs`. */
export async function open(t: TestContext, env: Record<string, string>, before: string[] = []): Promise<{ app: ElectronApplication; page: Page }> {
  const app = await _electron.launch({ args: [...before, root], env })
  const child = app.process()
  t.after(() => { child.kill('SIGKILL') })
  const page = await app.firstWindow()
  page.setDefaultTimeout(10_000)
  // A música toca de verdade nos testes, mas não no alto-falante de quem trabalha.
  await app.evaluate(({ BrowserWindow }) => { for (const w of BrowserWindow.getAllWindows()) w.webContents.setAudioMuted(true) })
  await quiet(page)
  return { app, page }
}

/** A narração começa sozinha; os testes não fazem barulho no Mac de quem trabalha. */
export const quiet = (page: Page) => page.evaluate(() => { localStorage.setItem('narration-off', '1') })

export const binary = join(root, 'release/mac-arm64/Read90.app/Contents/MacOS/Read90')
/** App empacotado. Os fuses barram o inspetor do Node; restam a pasta de dados e a porta de depuração do Chromium. */
export async function launchPackaged(dataDir: string): Promise<{ child: ChildProcess; page: Page; browser: Browser }> {
  const portFile = join(dataDir, 'DevToolsActivePort')
  rmSync(portFile, { force: true })
  const child = spawn(binary, ['--oculto', '--use-mock-keychain', `--user-data-dir=${dataDir}`, '--remote-debugging-port=0'], {
    stdio: 'ignore', env: { PATH: '/usr/bin:/bin', HOME: process.env.HOME, TMPDIR: tmpdir(), READ90_TEST: JSON.stringify({ dataDir: join(dataDir, 'desvio'), now: '2030-01-01T09:00:00Z' }) },
  })
  // A primeira abertura depois do empacotamento inclui a verificação do macOS e pode passar de 10 s.
  for (let i = 0; i < 4000 && !existsSync(portFile); i++) await pause(10)
  const browser = await chromium.connectOverCDP(`http://127.0.0.1:${readFileSync(portFile, 'utf8').split('\n')[0]}`)
  const context = browser.contexts()[0]!
  const page = context.pages()[0] ?? await context.waitForEvent('page')
  page.setDefaultTimeout(10_000)
  await quiet(page)
  return { child, page, browser }
}

export const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' })
/** Abre um item recolhido, se ainda estiver fechado. */
export async function expand(page: Page, name: string): Promise<void> {
  const summary = page.locator('summary').filter({ has: page.getByRole('heading', { name, exact: true }) })
  if (!await summary.evaluate(el => (el.parentElement as HTMLDetailsElement).open)) await summary.click()
}
/** Eventos da janela e do Mac, sem trazer nada para a frente. */
export const emit = (app: ElectronApplication, name: 'focus' | 'blur' | 'minimize' | 'restore') => app.evaluate(({ BrowserWindow }, event) => { BrowserWindow.getAllWindows()[0]!.emit(event) }, name)
export async function turned(control: Locator, on: boolean): Promise<void> {
  for (let i = 0; i < 40 && await control.isChecked() !== on; i++) await pause(50)
  assert.equal(await control.isChecked(), on)
}
export const mainText = (page: Page) => page.getByRole('main').innerText()

const shots = join(root, 'docs/evidencias/app')
/** Espera fontes e animações finitas terminarem. */
export const settle = (page: Page) => page.evaluate(async () => {
  await document.fonts.ready
  await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
  await Promise.allSettled(document.getAnimations().filter(a => a.effect?.getComputedTiming().endTime !== Infinity).map(a => a.finished))
})
export async function shot(page: Page, name: string): Promise<void> {
  mkdirSync(shots, { recursive: true })
  await settle(page)
  await page.screenshot({ path: join(shots, `${name}.png`) })
}

/** Captura a janela pelo próprio Electron: com zoom nativo, a captura do Playwright corta a página. */
export async function windowShot(app: ElectronApplication, name: string): Promise<void> {
  mkdirSync(shots, { recursive: true })
  await pause(600)
  const png = await app.evaluate(async ({ BrowserWindow }) => (await BrowserWindow.getAllWindows()[0]!.webContents.capturePage()).toPNG().toString('base64'))
  writeFileSync(join(shots, `${name}.png`), Buffer.from(png, 'base64'))
}

/** Aciona um controle e exige efeito visível: um botão sem efeito falha o teste. */
export type Press = (target: Locator) => Promise<void>
const appearance = (page: Page) => page.evaluate(() => document.body.innerHTML)
export async function changed(page: Page, before: string, what: string): Promise<void> {
  await page.waitForFunction(html => document.body.innerHTML !== html && !document.querySelector('main :is(.actions .btn, .btn.primary, .senses button):disabled:not(dialog *, .game *)'), before)
    .catch(() => assert.fail(`sem efeito visível: ${what}`))
}
export const byMouse = (page: Page): Press => async target => {
  const before = await appearance(page), what = await target.innerText()
  await target.click()
  await changed(page, before, what)
}
/** Só Tab, setas, espaço e Enter. Confere que o foco chega ao controle, é visível e está dentro da janela. */
export const byKeyboard = (page: Page): Press => async target => {
  const what = await target.innerText().catch(() => '')
  await tabTo(page, target)
  const before = await appearance(page)
  await page.keyboard.press('Enter')
  await changed(page, before, `${what} (teclado)`)
}
export async function tabTo(page: Page, target: Locator): Promise<void> {
  await target.waitFor()
  for (let i = 0; i < 80; i++) {
    const here = () => target.evaluate(el => el === document.activeElement)
    if (await here()) await settle(page)
    // A tela nova pode levar o foco para o título enquanto as animações terminam.
    if (await here()) {
      const seen = await target.evaluate(el => {
        const r = el.getBoundingClientRect(), s = getComputedStyle(el)
        return { ring: el.matches(':focus-visible') && (s.outlineStyle !== 'none' || s.boxShadow !== 'none' || s.borderColor !== 'rgba(0, 0, 0, 0)'), inside: r.left >= -1 && r.right <= innerWidth + 1 && r.top < innerHeight && r.bottom > 0 }
      })
      assert.deepEqual(seen, { ring: true, inside: true }, `foco em ${await target.innerText()}`)
      return
    }
    await page.keyboard.press('Tab')
  }
  assert.fail(`Tab não alcança: ${await target.innerText()}`)
}

/** Item em tela, com o gabarito que só o banco tem. */
export function current(p: Profile): Item {
  const s = p.query<{ state: string }>("SELECT state FROM sessions WHERE status<>'COMPLETED'")[0]!
  const { pid } = JSON.parse(s.state) as { pid: string }
  return (JSON.parse(p.query<{ content: string }>(`SELECT content FROM presentations WHERE id='${pid}'`)[0]!.content) as { item: Item }).item
}

/** Resposta na questão em tela: 'right' usa o exemplo do gabarito, 'wrong' responde fora do pedido, 'unknown' marca “Ainda não sei”. */
export type Reply = 'right' | 'wrong' | 'unknown'
export async function answer(page: Page, p: Profile, reply: Reply, press: Press): Promise<void> {
  if (reply === 'unknown') return press(button(page, 'Ainda não sei'))
  const item = current(p), radios = page.getByRole('radio')
  if (await radios.count()) {
    const right = item.private.examples[0]!
    const pick = reply === 'right' ? right : item.public.options.find(o => o !== right)!
    const index = item.public.options.indexOf(pick)
    await radios.first().focus()
    await page.keyboard.press('Space')
    for (let i = 0; i < index; i++) await page.keyboard.press('ArrowDown')
  } else {
    const field = page.getByRole('textbox')
    if (!await field.evaluate(el => el === document.activeElement)) await tabTo(page, field)
    await page.keyboard.press('ControlOrMeta+A')
    await page.keyboard.insertText(reply === 'right' ? item.private.examples[0]! : item.public.responseLocale === 'pt-BR' ? 'Fala de outra coisa.' : 'The green window never sings.')
  }
  await press(button(page, /^(Verificar|Enviar resposta)$/))
}

/** Telas pelo que o aluno vê. */
export type Shown = 'item' | 'reading' | 'exposure' | 'feedback' | 'waiting' | 'break' | 'game' | 'paused' | 'idle' | 'fatigue' | 'group' | 'word' | 'summary' | 'today'
export async function shown(page: Page): Promise<Shown> {
  const has = (name: string | RegExp) => button(page, name).first().isVisible()
  const title = await page.getByRole('heading', { level: 1 }).first().innerText()
  if (title === 'Intervalo') return 'break'
  if (title === 'Treino pausado') return 'paused'
  if (title === 'Ainda está lendo?') return 'idle'
  if (title === 'Corrigindo sua resposta') return 'waiting'
  if (await page.locator('.game').isVisible()) return 'game'
  if (await has('Prefiro não responder')) return 'fatigue'
  if (await has(/^Marcar .Ainda não sei.$/)) return 'group'
  if (await has('Concluir')) return 'summary'
  if (await page.locator('.word').isVisible()) return 'word'
  if (await has('Esconder o texto e responder')) return 'reading'
  if (await has(/^(Verificar|Enviar resposta)$/)) return 'item'
  if (await page.locator('.verdict').isVisible()) return 'feedback'
  if (await page.locator('.journey').isVisible()) return 'today'
  return 'exposure'
}

export type Walk = { press?: Press; reply?: (item: Item) => Reply; until: (screen: Shown, page: Page) => boolean | Promise<boolean>; onScreen?: (screen: Shown) => Promise<void> | void; steps?: number }
/** Percorre o treino pela interface até `until`. Devolve a tela em que parou. */
export async function walk(page: Page, p: Profile, o: Walk): Promise<Shown> {
  const press = o.press ?? byMouse(page)
  for (let i = 0; i < (o.steps ?? 200); i++) {
    const screen = await shown(page)
    await o.onScreen?.(screen)
    if (await o.until(screen, page)) return screen
    if (screen === 'item') await answer(page, p, o.reply?.(current(p)) ?? 'right', press)
    else if (screen === 'reading') await press(button(page, 'Esconder o texto e responder'))
    else if (screen === 'break' || screen === 'paused') await press(button(page, 'Retomar'))
    else if (screen === 'idle') await press(button(page, 'Sim, continuar'))
    else if (screen === 'fatigue') await press(button(page, 'Prefiro não responder'))
    else if (screen === 'game') await press(button(page, 'Pular o jogo'))
    else if (screen === 'group') await press(button(page, /^Marcar .Ainda não sei.$/))
    else if (screen === 'waiting') await page.locator('.verdict').waitFor({ timeout: 60_000 })
    else if (screen === 'word') {
      const next = button(page, 'Continuar')
      if (await next.isVisible()) await press(next)
      else await press(button(page, 'Ainda não sei'))
    } else if (screen === 'exposure' || screen === 'feedback') await press(button(page, /^(Continuar|Completar resposta|Tentar de novo|Reescrever|Agora (?:escreva|escolha) você)$/))
    else assert.fail(`parou em ${screen}: ${await mainText(page)}`)
  }
  assert.fail(`não chegou ao ponto esperado: ${await mainText(page)}`)
}
/** Começa ou retoma o treino do dia. */
export async function enter(page: Page, press: Press = byMouse(page)): Promise<void> {
  await press(page.locator('#start'))
  const resume = button(page, 'Retomar')
  if (await resume.isVisible()) await press(resume)
}
