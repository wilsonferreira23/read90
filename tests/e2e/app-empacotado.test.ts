// Fumaça sobre release/mac-arm64/Read90.app (npm run package:mac), sem servidor e sem inspetor do Node.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { existsSync, mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import type { TestContext } from 'node:test'
import { binary, launchPackaged } from './apoio.ts'

async function launch(t: TestContext, dataDir: string) {
  const opened = await launchPackaged(dataDir)
  t.after(() => { opened.child.kill('SIGKILL') })
  return opened
}

test('AC35 app empacotado abre sem servidor, ignora READ90_TEST e guarda a sessão ao fechar', { skip: !existsSync(binary) && 'rode npm run package:mac antes' }, async t => {
  const dataDir = mkdtempSync(join(tmpdir(), 'read90-pacote-'))
  const first = await launch(t, dataDir)
  await first.page.getByRole('button', { name: /Começar diagnóstico/ }).click()
  await first.page.getByRole('button', { name: 'Ainda não sei', exact: true }).waitFor()
  const question = await first.page.getByRole('heading', { level: 1 }).innerText()
  assert.match(first.page.url(), /^read90:/)
  assert.equal(existsSync(join(dataDir, 'desvio')), false)
  const closed = once(first.child, 'exit')
  first.child.kill('SIGTERM')
  await closed

  const second = await launch(t, dataDir)
  await second.page.getByRole('button', { name: /^(Continuar|Retomar)/ }).first().click()
  const resume = second.page.getByRole('button', { name: 'Retomar', exact: true }), heading = second.page.getByRole('heading', { level: 1, name: question })
  await resume.or(heading).first().waitFor()
  if (await resume.isVisible()) await resume.click()
  await heading.waitFor()
})

// O electron-builder só avisa quando falta um arquivo de origem; sem este teste o app sairia sem o aviso.
test('app empacotado leva os textos de licença exigidos', { skip: !existsSync(binary) && 'rode npm run package:mac antes' }, () => {
  const resources = join(binary, '../../Resources')
  assert.match(readFileSync(join(resources, 'licencas/easyui.txt'), 'utf8'), /MIT License[\s\S]*2026 Suraj Maurya[\s\S]*WITHOUT WARRANTY OF ANY KIND/i)
  for (const name of ['LICENCAS.md', 'LICENSE.electron.txt', 'LICENSES.chromium.html']) assert.ok(existsSync(join(resources, name)), name)
})
