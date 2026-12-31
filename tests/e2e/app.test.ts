// Electron real sobre out/ (npm run build). Relógio e pasta por READ90_TEST; a CLI é o processo falso, sem rede.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import test from 'node:test'
import type { Page } from 'playwright'
import { day17 } from '../fixtures/day17.ts'
import { wrong } from '../fixtures/student.ts'
import { button, open, plant, profile, root } from './apoio.ts'

const electronBin = createRequire(import.meta.url)('electron') as unknown as string

/** Responde “Ainda não sei” até chegar a uma questão de treino com pista disponível. */
async function reachPractice(page: Page): Promise<void> {
  const steps = [/^Marcar .Ainda não sei.$/, 'Sim, continuar', 'Retomar', 'Prefiro não responder', 'Continuar', 'Esconder o texto e responder', 'Ainda não sei', /^(Tentar|Próxim|Reescrever|Seguir)/]
  for (let i = 0; i < 80; i++) {
    if (await button(page, 'Ver pista').isVisible() && await page.getByRole('textbox').isVisible()) return
    for (const name of steps) {
      const target = button(page, name).first()
      if (!await target.isVisible() || !await target.isEnabled()) continue
      const before = await page.getByRole('main').innerText()
      await target.click()
      await page.waitForFunction(text => document.querySelector('main')?.innerText !== text && !document.querySelector('main .btn.primary:disabled'), before)
      break
    }
  }
  assert.fail(`Nenhuma questão de treino com pista. Tela: ${await page.getByRole('main').innerText()}`)
}

test('AC05 AC55 abre no dia 1; duplo clique cria uma sessão, uma apresentação e uma tentativa', async t => {
  const { env, query } = profile()
  const { page } = await open(t, env())
  await page.getByText('Dia 1 de 90').waitFor()
  await button(page, /Começar diagnóstico/).dblclick()
  await button(page, 'Ainda não sei').waitFor()
  assert.deepEqual(query('SELECT count(*) n FROM sessions'), [{ n: 1 }])
  assert.deepEqual(query('SELECT count(*) n FROM presentations'), [{ n: 1 }])
  await button(page, 'Ainda não sei').evaluate(b => { (b as HTMLButtonElement).click(); (b as HTMLButtonElement).click() })
  await page.waitForTimeout(500)
  assert.deepEqual(query('SELECT count(*) n FROM attempts'), [{ n: 1 }])
})

test('AC06 AC07 SIGKILL depois do checkpoint: recupera texto, item, pista e saldo, sem contar a ausência', { timeout: 120_000 }, async t => {
  const { env, query } = profile()
  const first = await open(t, env())
  await button(first.page, /Começar diagnóstico/).click()
  await reachPractice(first.page)
  const { page } = first
  const question = await page.getByRole('heading', { level: 1 }).innerText()
  await button(page, 'Ver pista').click()
  const hint = await page.locator('.hints li').first().innerText()
  await page.getByRole('textbox').fill('Yesterday I go to the "office"')
  await page.getByText('Rascunho salvo').waitFor()
  await page.waitForTimeout(6000)
  type Row = { activeMs: number; presentations: number; attempts: number }
  const state = () => query<Row>('SELECT s.activeMs, (SELECT count(*) FROM presentations) presentations, (SELECT count(*) FROM attempts) attempts FROM sessions s')[0]!
  const dead = once(first.app.process(), 'exit')
  first.app.process().kill('SIGKILL')
  await dead
  const before = state()

  const second = await open(t, env('2026-03-02T10:30:00-03:00'))
  await button(second.page, /^(Continuar|Retomar)/).first().click()
  const resume = button(second.page, 'Retomar'), field = second.page.getByRole('textbox')
  await resume.or(field).first().waitFor()
  if (await resume.isVisible()) await resume.click()
  await field.waitFor()
  assert.equal(await second.page.getByRole('heading', { level: 1 }).innerText(), question)
  assert.equal(await field.inputValue(), 'Yesterday I go to the "office"')
  assert.equal(await second.page.locator('.hints li').first().innerText(), hint)
  const after = state()
  assert.equal(after.presentations, before.presentations)
  assert.equal(after.attempts, before.attempts)
  assert.ok(after.activeMs >= before.activeMs && after.activeMs - before.activeMs < 15_000, `${before.activeMs} → ${after.activeMs}`)
})

test('AC06 encerrar logo depois de digitar grava o rascunho antes de sair', async t => {
  const { env, query } = profile()
  const { app, page } = await open(t, env())
  await button(page, /Começar diagnóstico/).click()
  await button(page, 'Ainda não sei').waitFor()
  for (let i = 0; i < 20 && !await page.getByRole('textbox').isVisible(); i++) {
    await button(page, 'Ainda não sei').or(button(page, 'Esconder o texto e responder')).first().click()
    await page.waitForTimeout(200)
  }
  await page.getByRole('textbox').fill('última frase')
  const exit = once(app.process(), 'exit')
  await app.evaluate(({ app }) => { app.quit() })
  await exit
  assert.equal(query<{ draft: string }>("SELECT draft FROM presentations WHERE draft<>''").at(-1)?.draft, 'última frase')
  assert.equal(query<{ status: string }>('SELECT status FROM sessions')[0]!.status, 'PAUSED')
})

test('AC05 segunda instância sai e restaura a janela existente', async t => {
  const { env } = profile()
  const { app, page } = await open(t, env())
  await page.getByText('Dia 1 de 90').waitFor()
  // Minimizar de verdade apareceria no Dock de quem usa o Mac: a janela só diz que está minimizada.
  await app.evaluate(({ BrowserWindow }) => {
    const win = BrowserWindow.getAllWindows()[0]!
    let minimized = true
    win.isMinimized = () => minimized
    win.restore = () => { minimized = false }
  })
  const windows = () => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().map(w => w.isMinimized()))
  const [code] = await once(spawn(electronBin, [root], { env: env(), stdio: 'ignore' }), 'exit') as [number]
  assert.equal(code, 0)
  for (let i = 0; i < 40 && (await windows())[0]; i++) await new Promise(resolve => { setTimeout(resolve, 100) })
  assert.deepEqual(await windows(), [false])
})

test('AC49 janela isolada: sem Node, sem rede, sem navegação, ponte mínima e tamanho do PRD', async t => {
  const { env, dataDir } = profile()
  const { app, page } = await open(t, env())
  await page.getByText('Dia 1 de 90').waitFor()
  const seen = await page.evaluate(async () => ({
    node: ['require', 'process', 'module', 'electron', 'ipcRenderer'].filter(k => k in globalThis),
    bridge: Object.keys(window.read90).sort(),
    fetch: await fetch('https://example.com').then(() => 'saiu', () => 'bloqueado'),
    inline: (() => { const s = document.createElement('script'); s.textContent = 'window.vazou = 1'; document.body.append(s); return 'vazou' in window })(),
    popup: window.open('https://example.com') === null,
    unknown: await window.read90.call('applyVerdict' as never, {} as never),
    geo: await new Promise(resolve => { navigator.geolocation.getCurrentPosition(() => resolve('saiu'), () => resolve('negado')) }),
  }))
  assert.deepEqual(seen, {
    node: [], bridge: ['call', 'on'], fetch: 'bloqueado', inline: false, popup: true, geo: 'negado',
    unknown: { ok: false, errorCode: 'INVALID_INPUT', retryable: false, message: 'Comando desconhecido.' },
  })
  await page.evaluate(() => { location.href = 'https://example.com' })
  await page.waitForTimeout(300)
  assert.match(page.url(), /^read90:\/\/app\//)
  const main = await app.evaluate(({ BrowserWindow, app, screen }) => {
    const w = BrowserWindow.getAllWindows()[0]!, area = screen.getPrimaryDisplay().workAreaSize
    const prefs = (w.webContents as unknown as { getLastWebPreferences(): Record<string, unknown> }).getLastWebPreferences()
    return { size: w.getSize(), expected: [Math.min(1280, area.width), Math.min(820, area.height)], min: w.getMinimumSize(), back: w.getBackgroundColor(), sandbox: prefs.sandbox, isolated: prefs.contextIsolation, node: prefs.nodeIntegration, data: app.getPath('userData') }
  })
  assert.deepEqual(main.size, main.expected)
  assert.deepEqual({ ...main, size: 0, expected: 0 }, { size: 0, expected: 0, min: [900, 620], back: '#F5ECD7', sandbox: true, isolated: true, node: false, data: dataDir })
  assert.ok(readdirSync(dataDir).includes('read90.sqlite'))
})

test('Evolução do aluno do dia 17: “Sua semana” bate com o banco', { timeout: 180_000 }, async t => {
  const p = profile()
  // O aluno perfeito não dá o que medir na escrita: erra o rascunho da mensagem e, na segunda semana, uma pergunta a cada três do texto corrido.
  let long = 0
  const { rig: r } = await day17(null, {
    ai: true, answer: (r, i) => {
      const x = r.app.ctx.db.prepare('SELECT p.slot, s.ordinal FROM presentations p JOIN sessions s ON s.id=p.sessionId WHERE p.id=?').get(i.presentationId) as { slot: string; ordinal: number }
      return x.slot === 'message' || (x.slot === 'long' && x.ordinal > 7 && long++ % 3 === 0) ? { text: wrong(r.app, i) } : undefined
    },
  })
  const { page } = await open(t, p.env(plant(p, r)))

  const rows = p.query<{ slot: string; ordinal: number; content: string; readingMs: number | null; reopened: number; assistance: string; pasted: number; guided: number; text: string; status: string; source: string; pass: number; result: string; usage: string; kind: string }>(
    `SELECT p.slot, s.ordinal, p.content, p.readingMs, p.reopened, a.assistanceAtSubmit assistance, a.pasted, p.guided, a.text, g.status, g.source, g.pass, g.result, p.usage, a.kind
     FROM presentations p JOIN sessions s ON s.id=p.sessionId LEFT JOIN attempts a ON a.presentationId=p.id AND a.attemptNo=1 LEFT JOIN grades g ON g.attemptId=a.id AND g.current=1
     WHERE s.kind='day' AND p.state<>'INVALID' ORDER BY p.presentedAt, p.seq`)
  const count = (s: string) => s.trim().split(/\s+/).length
  const weeks = [0, 1, 2].map(w => {
    const own = rows.filter(x => Math.floor((x.ordinal - 1) / 7) === w)
    const texts = new Map<string, number>()
    for (const x of own.filter(x => x.slot === 'timed-read' && x.readingMs && !x.reopened)) {
      const c = JSON.parse(x.content) as { passageGroup: string; item: { public: { passageEn: string } } }
      texts.set(c.passageGroup, count(c.item.public.passageEn) / (x.readingMs! / 60_000))
    }
    const speeds = [...texts.values()].sort((a, b) => a - b), mid = speeds.length / 2
    const long = own.filter(x => x.slot === 'long' && x.status === 'judged' && x.assistance === 'H0' && !x.pasted && !x.guided)
    const drafts = own.filter(x => x.usage === 'practice' && x.slot !== 'check' && x.slot !== 'rewrite' && (JSON.parse(x.content) as { item: { private: { rubric: string } } }).item.private.rubric === 'writing'
      && x.kind === 'answer' && x.status === 'judged' && x.assistance === 'H0' && !x.pasted && !x.guided)
      .map(x => ({ words: count(x.text), noted: (JSON.parse(x.result) as { languageErrors?: { coverage: string; items: unknown[] } }).languageErrors })).filter(x => x.noted?.coverage === 'complete')
    const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
    return [
      speeds.length ? Math.round((speeds[Math.floor(mid - 0.5)]! + speeds[Math.floor(mid)]!) / 2) : null,
      long.length ? Math.round(100 * long.filter(x => x.pass).length / long.length) : null,
      drafts.length ? Math.round(1000 * sum(drafts.map(x => x.noted!.items.length)) / sum(drafts.map(x => x.words))) / 10 : null,
    ]
  })

  await button(page, 'Evolução').click()
  const block = page.locator('.block').filter({ has: page.getByRole('heading', { name: 'Sua semana', exact: true }) })
  await page.locator('summary', { hasText: 'Ver detalhes' }).click()
  await page.locator('summary', { hasText: 'Semana a semana' }).click()
  await block.waitFor()
  for (const [i, unit] of ['', '%', ''].entries()) {
    const values = weeks.map(w => w[i]!)
    const last = values.findLast(v => v !== null)
    assert.ok(typeof last === 'number' && last > 0, `medida ${i}: ${values}`)
    assert.equal(await block.locator('.figure').nth(i).innerText(), `${last.toLocaleString('pt-BR')}${unit}`)
    const label = (await block.getByRole('img').nth(i).getAttribute('aria-label'))!
    for (const [w, v] of values.entries()) assert.ok(label.includes(`Semana ${w + 1}: ${v === null ? 'sem dado' : v.toLocaleString('pt-BR') + unit}`), `${label} e ${values}`)
  }
})
