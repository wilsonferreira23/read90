import { randomBytes } from 'node:crypto'
import { isAbsolute, join, resolve } from 'node:path'
import { app, BrowserWindow, dialog, ipcMain, Menu, powerMonitor, shell } from 'electron'
import type { AppEvent } from '../shared/api.ts'
import { createClaudeProvider } from '../ai/claude-cli.ts'
import { createApp } from './app.ts'
import { installMenu } from './shell/menu.ts'
import { startRuntime } from './shell/runtime.ts'
import type { Runtime } from './shell/runtime.ts'
import { createSpeech } from './shell/speech.ts'
import { createUpdater } from './shell/update.ts'
import type { Updater } from './shell/update.ts'
import { createWindow, pageOrigin, pageUrl, registerScheme, secureSession } from './shell/window.ts'

/** READ90_TEST='{"dataDir":"/abs","now":"2026-01-01T09:00:00-03:00","claude":"/abs/fake"}'. Ignorada no app empacotado. */
type TestOptions = { dataDir?: string; now?: string; claude?: string }
const test: TestOptions = !app.isPackaged && process.env.READ90_TEST ? JSON.parse(process.env.READ90_TEST) as TestOptions : {}
// No app empacotado, o teste usa só --user-data-dir (do Chromium): muda a pasta de dados e nada mais.
const dataDir = test.dataDir ?? app.commandLine.getSwitchValue('user-data-dir')
if (dataDir && isAbsolute(dataDir)) app.setPath('userData', dataDir)

// READ90_VISIBLE=1 mostra a janela quando for preciso olhar um teste. No pacote, o teste usa --oculto, que só esconde a janela.
const quiet = app.isPackaged ? app.commandLine.hasSwitch('oculto') : !!process.env.READ90_TEST && !process.env.READ90_VISIBLE
if (quiet) app.setActivationPolicy('accessory')

const offset = test.now ? Date.parse(test.now) - Date.now() : 0
const clock = { now: () => Date.now() + offset, mono: () => performance.now() }
const TICK_MS = 5000
const FLUSH_MS = 600

let win: BrowserWindow | null = null
let runtime: Runtime | null = null
let updater: Updater | null = null
let quitting: 'no' | 'saving' | 'done' = 'no'
/** Chamado a cada rascunho gravado enquanto request-flush está em curso. */
let flushed: (() => void) | null = null

const send = (event: AppEvent) => { if (win && !win.isDestroyed()) win.webContents.send('read90:event', event) }

function flushDraft(): Promise<void> {
  return new Promise(resolve => {
    let timer = setTimeout(done, FLUSH_MS)
    function done() { flushed = null; resolve() }
    // Pode haver mais de um rascunho: espera um instante sem novas gravações.
    flushed = () => { clearTimeout(timer); timer = setTimeout(done, 60) }
    send({ type: 'request-flush' })
  })
}

async function saveAndQuit(): Promise<void> {
  quitting = 'saving'
  try {
    if (win && !win.isDestroyed()) await flushDraft()
    runtime?.lifecycle('quit')
    await runtime?.close()
  } catch (e) { console.error('Falha ao encerrar:', (e as Error).name) }
  quitting = 'done'
  // Só faz algo depois de um clique em "Atualizar". Leva as opções de abertura para a reabertura.
  updater?.start(process.argv.slice(1).filter(a => a.startsWith('--')))
  app.quit()
}

function openMain(): void {
  win = createWindow(quiet)
  // Fechar a janela encerra o app: sem janela não há treino, e o rascunho precisa ser salvo antes.
  win.on('close', event => { if (quitting !== 'done') { event.preventDefault(); app.quit() } })
  win.on('closed', () => { win = null })
  for (const name of ['blur', 'focus', 'minimize', 'restore'] as const) win.on(name as 'blur', () => runtime?.lifecycle(name))
  void win.loadURL(pageUrl())
}

async function main(): Promise<void> {
  await app.whenReady()
  secureSession()
  installMenu(!app.isPackaged)
  const data = app.getPath('userData')
  const updates = createUpdater({ dataDir: data, current: app.getVersion(), bundle: app.isPackaged ? resolve(process.execPath, '../../..') : null })
  updater = updates
  runtime = await startRuntime({
    dbPath: join(data, 'read90.sqlite'), dataDir: data, clock, random: () => randomBytes(6).readUIntBE(0, 6) / 2 ** 48,
    provider: createClaudeProvider({ workDir: join(data, 'claude-vazio'), execPath: () => test.claude ?? runtime?.execPath() ?? null }), createApp, emit: send, fetch: globalThis.fetch,
    host: {
      async saveFile({ title, message, defaultName, extension }) {
        const r = await dialog.showSaveDialog(win!, { title, message, defaultPath: join(app.getPath('documents'), defaultName), filters: [{ name: extension.toUpperCase(), extensions: [extension] }] })
        return r.canceled ? null : r.filePath
      },
      async openFile({ title, message, defaultPath, extensions }) {
        const r = await dialog.showOpenDialog(win!, { title, message, defaultPath, properties: ['openFile', 'showHiddenFiles'], filters: extensions.length ? [{ name: 'Backup do Read90', extensions }] : [] })
        return r.canceled ? null : r.filePaths[0] ?? null
      },
      openExternal: url => shell.openExternal(url),
      speak: createSpeech(),
      dictate: () => Menu.sendActionToFirstResponder('startDictation:'),
      update: {
        available: updates.available,
        notice: updates.notice,
        async apply() {
          if (!await updates.prepare()) return false
          app.quit()
          return true
        },
      },
    },
  })
  const origin = pageOrigin()
  ipcMain.handle('read90', async (event, name: unknown, input: unknown) => {
    const frame = event.senderFrame
    if (!win || event.sender !== win.webContents || !frame || frame !== win.webContents.mainFrame || frame.origin !== origin) {
      return { ok: false, errorCode: 'NOT_ALLOWED', retryable: false, message: 'Origem não autorizada.' }
    }
    const result = await runtime!.call(name, input)
    if (name === 'saveDraft') flushed?.()
    return result
  })
  setInterval(() => runtime?.tick(), TICK_MS)
  powerMonitor.on('suspend', () => { send({ type: 'request-flush' }); runtime?.lifecycle('suspend') })
  powerMonitor.on('resume', () => runtime?.lifecycle('resume'))
  // Adiar o encerramento cancelaria o desligamento do Mac; o rascunho já é salvo a cada pausa de digitação.
  powerMonitor.on('shutdown', () => { runtime?.lifecycle('quit'); quitting = 'done'; app.quit() })
  openMain()
}

registerScheme()
if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', () => {
    if (!win) return
    if (win.isMinimized()) win.restore()
    if (quiet) return
    win.show()
    win.focus()
  })
  app.on('window-all-closed', () => app.quit())
  app.on('before-quit', event => {
    if (quitting === 'done') return
    event.preventDefault()
    if (quitting === 'no') void saveAndQuit()
  })
  main().catch((e: unknown) => {
    console.error('Falha ao abrir:', (e as Error).name)
    dialog.showErrorBox('O Read90 não abriu', 'Seus dados não foram alterados. Tente abrir de novo.')
    app.exit(1)
  })
}
