// Vite (interface, com recarga) + compilação contínua do processo principal + Electron.
import { spawn } from 'node:child_process'
import { join } from 'node:path'
import electron from 'electron'
import { build, createServer } from 'vite'

const root = join(import.meta.dirname, '..')
process.chdir(root)
const server = await createServer({ configFile: 'vite.config.ts', server: { host: '127.0.0.1' } })
await server.listen()
const url = server.resolvedUrls.local[0]

let app = null, restarting = false, timer
function start() {
  app = spawn(electron, ['.', ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, READ90_DEV_URL: url } })
  app.on('exit', code => {
    if (restarting) { restarting = false; start() } else void stop(code ?? 0)
  })
}
async function stop(code) {
  await server.close()
  process.exit(code)
}
/** SIGTERM passa por before-quit: o rascunho é salvo antes de reiniciar. */
function restart() {
  clearTimeout(timer)
  timer = setTimeout(() => { if (app) { restarting = true; app.kill('SIGTERM') } else start() }, 150)
}

for (const config of ['vite.preload.config.ts', 'vite.main.config.ts']) {
  const watcher = await build({ configFile: config, logLevel: 'warn', build: { watch: {} } })
  await new Promise(resolve => {
    watcher.on('event', event => {
      if (event.code === 'ERROR') console.error(event.error)
      if (event.code === 'END') { resolve(); if (app) restart() }
    })
  })
}
start()
process.on('SIGINT', () => { app?.kill('SIGTERM') })
