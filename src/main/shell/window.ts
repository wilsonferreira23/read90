import { readFile } from 'node:fs/promises'
import { extname, join, normalize, relative } from 'node:path'
import { app, BrowserWindow, protocol, screen, session, shell } from 'electron'
import { allowedLink } from './links.ts'
import { serveMusic } from './music.ts'

const SCHEME = 'read90'
const ROOT = join(import.meta.dirname, '..', 'renderer')
const PRELOAD = join(import.meta.dirname, '..', 'preload', 'index.cjs')
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self' data:; media-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg',
}

/** Antes de app.ready. Um esquema próprio dá origem estável e evita os privilégios de file://. */
export function registerScheme(): void {
  protocol.registerSchemesAsPrivileged([{ scheme: SCHEME, privileges: { standard: true, secure: true, stream: true } }])
}

/** Endereço inicial: servidor Vite em desenvolvimento, pacote local em produção. */
export function pageUrl(): string {
  return (!app.isPackaged && process.env.READ90_DEV_URL) || `${SCHEME}://app/index.html`
}
export function pageOrigin(): string {
  const url = new URL(pageUrl())
  return `${url.protocol}//${url.host}`
}

export function secureSession(): void {
  const current = session.defaultSession
  protocol.handle(SCHEME, async request => {
    const { host, pathname } = new URL(request.url)
    if (host === 'app' && pathname === '/musica.m4a') return serveMusic(app.getPath('userData'), request.headers.get('range'))
    const file = normalize(join(ROOT, decodeURIComponent(pathname)))
    const inside = relative(ROOT, file)
    const type = TYPES[extname(file)]
    if (host !== 'app' || !inside || inside.startsWith('..') || !type) return new Response(null, { status: 404 })
    try {
      return new Response(new Uint8Array(await readFile(file)), { headers: { 'content-type': type, 'content-security-policy': CSP, 'x-content-type-options': 'nosniff' } })
    } catch { return new Response(null, { status: 404 }) }
  })
  // Só escrever na área de transferência, para "Copiar texto" salvar a resposta quando o disco falha. Ler continua negado.
  const allowed = (permission: string) => permission === 'clipboard-sanitized-write'
  current.setPermissionRequestHandler((_contents, permission, done) => done(allowed(permission)))
  current.setPermissionCheckHandler((_contents, permission) => allowed(permission))
  current.setDevicePermissionHandler(() => false)
  current.on('will-download', event => event.preventDefault())
  // Nada sai pela camada web: a única saída de rede é a CLI do Claude, no processo principal.
  const origin = pageOrigin()
  current.webRequest.onBeforeRequest((details, done) => {
    const url = new URL(details.url)
    const own = `${url.protocol}//${url.host}` === origin || (!app.isPackaged && (url.protocol === 'devtools:' || details.url.startsWith(origin.replace('http:', 'ws:'))))
    done({ cancel: !own && url.protocol !== 'data:' })
  })
  app.on('web-contents-created', (_event, contents) => {
    contents.on('will-navigate', event => event.preventDefault())
    contents.on('will-attach-webview', event => event.preventDefault())
    contents.setWindowOpenHandler(({ url }) => {
      const allowed = allowedLink(url)
      if (allowed) void shell.openExternal(allowed)
      return { action: 'deny' }
    })
  })
}

/** `quiet`: nos testes automáticos a janela existe e pinta, mas não aparece nem toma o foco de quem usa o Mac. */
export function createWindow(quiet = false): BrowserWindow {
  const area = screen.getPrimaryDisplay().workAreaSize
  const win = new BrowserWindow({
    width: Math.min(1280, area.width), height: Math.min(820, area.height), minWidth: 900, minHeight: 620,
    title: 'Read90', backgroundColor: '#F5ECD7', show: false,
    webPreferences: { preload: PRELOAD, contextIsolation: true, sandbox: true, nodeIntegration: false, webviewTag: false, spellcheck: false, devTools: !app.isPackaged, autoplayPolicy: 'no-user-gesture-required' },
  })
  win.once('ready-to-show', () => {
    if (!quiet) return win.show()
    win.setOpacity(0)
    win.setIgnoreMouseEvents(true)
    win.showInactive()
  })
  return win
}
