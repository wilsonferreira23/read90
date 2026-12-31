import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { _electron } from 'playwright'
import type { ElectronApplication, Page } from 'playwright'
import { createServer } from 'vite'
import type { ViteDevServer } from 'vite'
import { makeCafe } from '../../src/content/games/cafe.ts'
import { makeDetective } from '../../src/content/games/detective.ts'
import { scenarios } from './visual-fixtures.ts'

const root = join(import.meta.dirname, '../..')
const shots = join(root, 'docs/evidencias/ui')
let server: ViteDevServer, app: ElectronApplication, page: Page, base: string

before(async () => {
  mkdirSync(shots, { recursive: true })
  server = await createServer({ configFile: join(root, 'vite.config.ts'), root: join(root, 'src/renderer'), server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' })
  await server.listen()
  base = `${server.resolvedUrls!.local[0]}preview/?s=`
  app = await _electron.launch({ args: [join(import.meta.dirname, 'visual-host.mjs')], env: { ...process.env, VISUAL_USER_DATA: mkdtempSync(join(tmpdir(), 'read90-visual-')) } as Record<string, string> })
  page = await app.firstWindow()
})
after(async () => {
  await app?.close()
  await server?.close()
})

async function show(name: string, width = 1280, height = 800) {
  await page.setViewportSize({ width, height })
  await page.goto(base + name)
  await page.waitForSelector('html[data-ready]')
  await page.waitForSelector('h1')
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(200)
}
/** Abre "Ver detalhes" e os grupos pedidos em Evolução. */
async function details(...groups: string[]) {
  for (const name of ['Ver detalhes', ...groups]) await page.locator('.more summary', { hasText: name }).first().click()
  await page.waitForTimeout(300)
}
const shot = async (name: string, fullPage = false) => {
  // O fio de Evolução leva quase 2 s se desenhando: a captura quer o desenho pronto.
  await page.evaluate(() => document.querySelector('.thread path')?.getAnimations().forEach((a) => a.finish()))
  return page.screenshot({ path: join(shots, `${name}.png`), fullPage })
}
const calls = (name: string) => page.evaluate((n) => (window as any).calls.filter((c: any) => c.name === n).map((c: any) => c.input), name)
const noSideScroll = async (what: string) => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `rolagem horizontal em ${what}`)

const style = (sel: string) => page.evaluate((q) => { const e = document.querySelector(q)!, c = getComputedStyle(e); return { font: c.fontSize, weight: c.fontWeight, color: c.color, height: e.getBoundingClientRect().height } }, sel)

test('AC03 dia 17 mantém ordem, cores e marca da imagem aprovada, com a escala das outras telas', async () => {
  for (const [w, h] of [[900, 620], [1280, 800], [1586, 992]] as const) {
    await show('hoje-dia17', w, h)
    const tops = await page.evaluate(() => ['header.top', '.journey', 'h1', '.focus', '.blocks', '.cta'].map((q) => document.querySelector(q)!.getBoundingClientRect().top))
    assert.deepEqual(tops, tops.toSorted((a, b) => a - b))
    const [title, lead, row, cta, duration] = [await style('h1'), await style('.focus'), await style('.blocks li'), await style('.cta'), await style('.duration')]
    assert.equal(await page.locator('aside, canvas, main img').count(), 0)
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.bar span')!).backgroundColor), 'rgb(36, 59, 238)')
    assert.ok(readFileSync(join(root, 'design/logo.svg'), 'utf8').includes((await page.locator('.logo path').getAttribute('d'))!))
    await show('evolucao', w, h)
    assert.deepEqual([title.font, title.weight], [(await style('h1')).font, (await style('h1')).weight])
    assert.deepEqual([lead.font, lead.color], [(await style('.lead')).font, (await style('.lead')).color])
    assert.equal(row.font, (await style('.practice')).font)
    assert.equal(duration.font, row.font)
    await show('escrita', w, h)
    const primary = await style('main .btn.primary')
    assert.deepEqual([cta.font, cta.weight, cta.height], [primary.font, primary.weight, primary.height])
  }
})

test('topo com o mesmo tamanho e lugar em todas as telas', async () => {
  const at = () => page.evaluate(() => ['.top', '.brand', '#nav-progress', '#nav-settings'].map((q) => { const b = document.querySelector(q)!.getBoundingClientRect(); return [b.x, b.y, b.width, b.height] }))
  for (const [w, h] of [[900, 620], [1280, 800]] as const) {
    await show('hoje-dia17', w, h)
    const want = await at()
    for (const name of ['hoje-dia1', 'hoje-encerrado', 'evolucao', 'preferencias']) {
      await show(name, w, h)
      assert.deepEqual(await at(), want, `${name} ${w}`)
    }
    await show('escrita', w, h)
    assert.equal((await style('.top')).height, want[0]![3])
  }
})

const todays = Object.keys(scenarios).filter((n) => /^(hoje|recuperacao|concluido|professor-encerrado|leitura-extra-oferta)/.test(n) && n !== 'hoje-motivo')
for (const [w, h] of [[1440, 900], [1280, 800], [1024, 700], [900, 620], [640, 410], [450, 310]] as const) {
  test(`AC03 AC04 Hoje em ${w} × ${h}: ${h >= 620 ? 'cabe sem rolar' : 'rola sem cortar'}, com alvos de 44 px`, async () => {
    for (const name of todays) {
      await show(name, w, h)
      await noSideScroll(`${name} ${w}`)
      const page_ = await page.evaluate(() => {
        const seen = [...document.querySelectorAll<HTMLElement>('#root *')].filter((e) => e.offsetParent && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()))
        return {
          over: document.documentElement.scrollHeight - document.documentElement.clientHeight,
          small: seen.filter((e) => parseFloat(getComputedStyle(e).fontSize) < 15).map((e) => e.textContent),
          targets: [...document.querySelectorAll<HTMLElement>('button')].filter((b) => b.offsetParent).map((b) => ({ t: b.textContent, w: b.offsetWidth, h: b.offsetHeight })).filter((b) => b.h < 44 || b.w < 44),
        }
      })
      if (h >= 620) assert.ok(page_.over <= 0, `${name}: passa ${page_.over}px da janela`)
      assert.deepEqual([page_.small, page_.targets], [[], []], name)
      await shot(`${name}-${w}x${h}`)
    }
  })
}

test('AC39 captura todas as telas sem corte lateral em 1280 × 800, 900 × 620 e zoom de 200%', async () => {
  for (const name of Object.keys(scenarios)) {
    for (const [w, h] of [[1280, 800], [900, 620], [640, 410]] as const) {
      await show(name, w, h)
      await noSideScroll(`${name} ${w}`)
      if (w !== 640 && !todays.includes(name)) await shot(`${name}-${w}x${h}`, true)
    }
  }
})

test('acabamento: uma coluna, um topo e só as escalas de texto e espaço, em todas as telas', async () => {
  const bad: string[] = []
  for (const [w, h] of [[900, 620], [1024, 700], [1280, 800], [1440, 900]] as const) {
    let edges: number[] | undefined
    for (const name of Object.keys(scenarios)) {
      await show(name, w, h)
      const m = await page.evaluate(() => {
        const visible = [...document.querySelectorAll<HTMLElement>('#root *')].filter((e) => e.checkVisibility() && !e.closest('.sr, svg'))
        const box = (e: Element) => e.getBoundingClientRect()
        const text = visible.filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()))
        const spaces = new Set<string>()
        for (const e of visible) {
          const c = getComputedStyle(e)
          for (const k of ['marginTop', 'marginBottom', 'paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight', 'rowGap', 'columnGap'] as const) {
            const v = parseFloat(c[k])
            // O centro vertical da janela é margem automática: igual em cima e embaixo.
            if (k.startsWith('margin') && e.matches('main > :is(.page, .step)') && Math.abs(parseFloat(c.marginTop) - parseFloat(c.marginBottom)) < 0.1) continue
            // O main sobe a altura do topo para centralizar pela janela inteira.
            if (k === 'marginTop' && e.tagName === 'MAIN' && v === -64) continue
            // A folha termina em linha inteira: o respiro de baixo completa a linha com o de cima (36 - 8).
            if (k === 'paddingBottom' && e.matches('.ruled') && v === 28) continue
            // A cena do jogo é um desenho: o corte do alto acompanha a largura.
            if (e.matches('.scene')) continue
            if (v && ![4, 8, 12, 16, 24, 32, 48, 64, -8].includes(v)) spaces.add(`${e.tagName}.${e.className} ${k} ${v}`)
          }
        }
        // Em Preferências, a ação fica sobre a área clicável da linha: conta o que está desenhado na linha, não a área.
        const blocks = visible.filter((e) => e.matches('button, input, textarea, select, label, legend, h1, h2, h3, p, dt, dd, th, td, summary:not(.pref summary), .value'))
        const overlaps = blocks.flatMap((a, i) => blocks.slice(i + 1).filter((b) => !a.contains(b) && !b.contains(a) && !a.closest('.passage.scrolls') && !b.closest('.passage.scrolls')).flatMap((b) => {
          const [p, q] = [box(a), box(b)]
          return Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1 ? [`${a.textContent!.slice(0, 30)} × ${b.textContent!.slice(0, 30)}`] : []
        }))
        const top = box(document.querySelector('.top')!)
        return {
          center: [...document.querySelectorAll('.column')].map((c) => (box(c).left + box(c).right - innerWidth) / 2),
          edges: [top.left, top.right, top.height], columns: [...document.querySelectorAll('.column:not(.long, .game)')].map((c) => [box(c).left, box(c).right]),
          fonts: [...new Set(text.map((e) => getComputedStyle(e).fontSize))].filter((f) => !['16px', '18px', '20px', '24px', '40px', '64px'].includes(f)),
          spaces: [...spaces], overlaps, cut: [
            // No intervalo, só as linhas de enfeite passam da janela, de propósito; o texto é conferido logo abaixo.
            ...visible.filter((e) => getComputedStyle(e).overflowX !== 'visible' && !e.matches('select, main:has(.pause)') && e.scrollWidth > e.clientWidth + 1),
            // Nenhum texto passa das bordas da coluna.
            ...text.filter((e) => {
              const column = e.closest('.column'), range = document.createRange()
              range.selectNodeContents(e)
              return column && !e.closest('.near') && [...range.getClientRects()].some((q) => q.width > 1 && (q.left < box(column).left - 1 || q.right > box(column).right + 1))
            }),
          ].map((e) => `${e.tagName}.${e.className}: ${e.textContent!.slice(0, 40)}`),
        }
      })
      assert.ok(m.center.length && m.center.every((c) => Math.abs(c) <= 1), `${name} ${w}: centro ${m.center}`)
      for (const c of m.columns) { edges ??= [...m.edges, ...c]; assert.deepEqual([...m.edges, ...c], edges, `${name} ${w}: bordas`) }
      bad.push(...[...m.fonts, ...m.spaces, ...m.overlaps, ...m.cut].map((x) => `${name} ${w}: ${x}`))
    }
  }
  assert.deepEqual(bad, [])
})

test('conteúdo curto fica no meio da janela inteira; o alto começa abaixo do topo e rola', async () => {
  const at = () => page.evaluate(() => {
    const k = [...document.querySelector('main > .column')!.children].map((e) => e.getBoundingClientRect()).filter((r) => r.height > 1)
    const top = Math.min(...k.map((r) => r.top)), bottom = Math.max(...k.map((r) => r.bottom)), bar = document.querySelector('.top')!.getBoundingClientRect().bottom
    // fits: o que sobra em cima, centralizado, ainda passa do topo e do respiro da tela.
    const pad = parseFloat(getComputedStyle(document.querySelector('main > .column')!).paddingTop)
    return { off: (top + bottom) / 2 - innerHeight / 2, top: top - bar, fits: (innerHeight - (bottom - top)) / 2 >= bar + pad }
  })
  const names = ['hoje-dia1', 'hoje-dia17', 'hoje-encerrado', 'pausa', 'intervalo', 'intervalo-calmo', 'prova', 'escrita', 'escrita-pistas', 'leitura', 'exposicao', 'mensagem', 'erro', 'acerto', 'mensagem-correcao', 'palavra-nova', 'leitura-escolha', 'leitura-noticia-fim']
  for (const [w, h] of [[1280, 800], [1586, 992], [900, 620]] as const) {
    let centered = 0
    for (const name of names) {
      await show(name, w, h)
      await page.waitForTimeout(100)
      const got = await at()
      assert.ok(got.top >= 0, `${name} ${w}: passa por baixo do topo ${got.top}`)
      if (got.fits) { centered++; assert.ok(Math.abs(got.off) <= 2, `${name} ${w}: ${got.off} do meio`) }
    }
    assert.ok(centered > 8, `${w}: ${centered}`)
  }
  // O topo continua clicável, mesmo com o conteúdo passando por baixo dele.
  await show('hoje-dia17')
  await page.click('#nav-settings')
  await page.waitForSelector('text=Conta Claude')
})

for (const night of [false, true]) test(`AC39 nenhum texto comum fica abaixo de 4,5:1${night ? ' no modo noite' : ''}`, async () => {
  if (night) await page.evaluate(() => localStorage.setItem('night', '1'))
  try { for (const name of Object.keys(scenarios)) {
    await show(name)
    assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), night ? 'rgb(30, 26, 20)' : 'rgb(245, 236, 215)')
    const low = await page.evaluate(() => {
      const lum = (c: string) => { const [r, g, b] = c.match(/[\d.]+/g)!.map(Number).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b! }
      const bg = (e: Element | null): string => { if (!e) return getComputedStyle(document.body).backgroundColor; const c = getComputedStyle(e).backgroundColor; return c === 'rgba(0, 0, 0, 0)' ? bg(e.parentElement) : c }
      return [...document.querySelectorAll<HTMLElement>('#root *')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()) && e.offsetParent && !e.closest(':disabled'))
        .map((e) => { const [a, b] = [lum(getComputedStyle(e).color), lum(bg(e))].sort((x, y) => y - x) as [number, number]; return { t: e.textContent!.slice(0, 30), r: (a + 0.05) / (b + 0.05) } }).filter((x) => x.r < 4.5)
    })
    assert.deepEqual(low, [], name)
  } } finally { await page.evaluate(() => localStorage.removeItem('night')) }
})

test('correção: o texto curto fica à vista, o escondido fica fora, e a contestação não some', async () => {
  const review = page.getByRole('button', { name: 'Rever correção' }), ask = page.getByRole('button', { name: 'Tirar uma dúvida' })
  await show('correcao-artigo')
  assert.match(await page.locator('.correction .passage').innerText(), /move our lunch/)
  assert.ok((await page.locator('.passage').boundingBox())!.y < (await page.locator('.context').boundingBox())!.y, 'o texto vem antes da pergunta')
  assert.match(await page.locator('h1').innerText(), /^Dá para entender/)
  // No treino, a contestação mora no painel da dúvida.
  await show('erro')
  assert.equal(await review.count(), 0)
  await ask.click()
  await review.click()
  assert.equal((await calls('reviewGrade')).length, 1)
  await show('correcao-prova')
  assert.equal(await ask.count(), 0)
  await review.click()
  assert.equal((await calls('reviewGrade')).length, 1)
  await show('correcao-uma-palavra')
  await shot('correcao-uma-palavra')
  await page.getByText('Welcome to the class').waitFor()
  await page.getByRole('button', { name: 'Completar resposta' }).waitFor()
  await show('correcao-oculta')
  assert.equal(await page.locator('.passage').count(), 0)
  assert.doesNotMatch(await page.content(), /change the way it handles|changed the way it handles/)
})

test('AC04 ciclo completo só com teclado', async () => {
  await show('escrita')
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'answer')
  await page.keyboard.type('Yesterday I go to the office.')
  await page.keyboard.press('Enter')
  await page.waitForSelector('.verdict.miss')
  assert.equal(await page.evaluate(() => document.activeElement?.tagName), 'H1')
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Completar resposta')
  await page.keyboard.press('Enter')
  await page.waitForSelector('#answer')
  await page.keyboard.type('Yesterday I went to the office.')
  await page.keyboard.press('Meta+Enter')
  await page.waitForSelector('.verdict.pass')
  assert.equal((await calls('submitAnswer')).length, 2)
  await page.keyboard.press('Escape')
  await page.waitForSelector('text=Treino pausado')
})

test('AC04 texto longo: Enter cria linha, IME não envia, Esc fecha diálogo e devolve o foco', async () => {
  await show('prova')
  await page.keyboard.type('Hi')
  await page.keyboard.press('Enter')
  await page.keyboard.type('Bye')
  assert.equal(await page.inputValue('#answer'), 'Hi\nBye')
  assert.equal(await page.getAttribute('#answer', 'spellcheck'), 'false')
  assert.equal(await page.locator('text=Travei').count(), 0)
  await show('escrita')
  await page.keyboard.type('Go')
  await page.evaluate(() => document.querySelector('#answer')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true })))
  assert.equal((await calls('submitAnswer')).length, 0)
  assert.equal((await calls('pause')).length, 0)
  await show('preferencias-aberta-avancado')
  await page.getByRole('button', { name: 'Começar nova jornada' }).click()
  await page.waitForSelector('dialog[open]')
  await page.keyboard.press('Escape')
  await page.waitForSelector('dialog', { state: 'detached' })
  assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Começar nova jornada')
})

test('AC04 foco volta ao controle que abriu Preferências', async () => {
  await show('hoje-dia1')
  await page.locator('#configure-ai').press('Enter')
  await page.waitForSelector('text=Conta Claude')
  assert.equal(await page.evaluate(() => document.activeElement?.querySelector('h2')?.textContent), 'Conta Claude')
  await page.locator('nav >> text=Hoje').press('Enter')
  await page.waitForSelector('#configure-ai')
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'configure-ai')
})

test('AC05 duplo clique gera um comando por ação', async () => {
  await show('hoje-dia17')
  await page.dblclick('#start')
  await page.waitForSelector('#answer')
  assert.equal((await calls('startOrResume')).length, 1)
  await page.keyboard.type('Yesterday I go.')
  await page.dblclick('text=Verificar')
  await page.waitForSelector('.verdict')
  await page.waitForTimeout(100)
  assert.equal((await calls('submitAnswer')).length, 1)
  assert.equal((await calls('nextItem')).length, 0)
})

test('AC05 nova tentativa da mesma ação reutiliza o ID', async () => {
  await show('escrita')
  await page.evaluate(() => (window as any).override('submitAnswer', { ok: false, errorCode: 'STORAGE_FAILED', retryable: true, message: 'Não foi possível gravar.' }))
  await page.keyboard.type('I went.')
  await page.click('text=Verificar')
  await page.waitForSelector('.error')
  await page.click('text=Verificar')
  await page.waitForTimeout(80)
  const sent = await calls('submitAnswer')
  assert.equal(sent.length, 2)
  assert.equal(sent[0].commandId, sent[1].commandId)
  assert.equal(await page.inputValue('#answer'), 'I went.')
})

test('AC06 rascunho salva em até 500 ms, no request-flush e nunca anuncia antes da confirmação', async () => {
  await show('escrita')
  await page.keyboard.type('I went')
  assert.equal(await page.locator('text=Rascunho salvo').count(), 0)
  await page.waitForSelector('text=Rascunho salvo', { timeout: 600 })
  assert.equal((await calls('saveDraft')).at(-1).text, 'I went')
  await page.keyboard.type(' home')
  await page.evaluate(() => (window as any).emit({ type: 'request-flush' }))
  assert.equal((await calls('saveDraft')).at(-1).text, 'I went home')
  await page.keyboard.type('!')
  await page.click('text=Pausar')
  await page.waitForSelector('text=Treino pausado')
  assert.equal((await calls('saveDraft')).at(-1).text, 'I went home!')
})

test('AC31 erro de gravação mantém o texto visível e copiável e impede a pausa', async () => {
  await show('erro-gravacao')
  await page.keyboard.type('I went to the office')
  await page.waitForSelector('text=O rascunho não foi salvo')
  await shot('erro-gravacao-1280x800')
  assert.equal(await page.locator('text=Rascunho salvo').count(), 0)
  assert.equal(await page.locator('text=Copiar texto').count(), 1)
  await page.click('text=Pausar')
  await page.waitForTimeout(100)
  assert.equal(await page.inputValue('#answer'), 'I went to the office')
  assert.equal((await calls('pause')).length, 0)
})

test('AC14 colagem não é bloqueada, é sinalizada e sobrevive a recarregar; apagar tudo e escrever volta a contar', async () => {
  const paste = async () => {
    await app.evaluate(({ clipboard }) => clipboard.writeText(' I went to the office.'))
    await page.focus('#answer')
    await page.keyboard.press('Meta+v')
    if (!(await page.inputValue('#answer')).includes('I went to the office.')) await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.webContents.paste())
    await page.waitForSelector('text=Você colou texto')
  }
  // Este cenário já tem rascunho gravado: ao recarregar, o texto e o aviso voltam juntos.
  await show('escrita-pistas')
  await paste()
  assert.match(await page.inputValue('#answer'), /I went to the office\.$/)
  await show('escrita-pistas')
  await page.waitForSelector('text=Você colou texto')
  await page.focus('#answer')
  // Apagar só um pedaço não limpa a marca.
  await page.keyboard.press('Backspace')
  assert.equal(await page.getByText('Você colou texto').count(), 1)
  await page.keyboard.press('Enter')
  await page.waitForSelector('.verdict')
  assert.equal((await calls('submitAnswer'))[0].pasted, true)
  await show('escrita')
  await paste()
  await page.fill('#answer', '')
  await page.getByText('Você colou texto').waitFor({ state: 'detached' })
  await page.keyboard.type('I went.')
  await page.keyboard.press('Enter')
  await page.waitForSelector('.verdict')
  assert.equal((await calls('submitAnswer'))[0].pasted, false)
})

test('AC14 pista, Travei e palavra pelo teclado mantêm o texto digitado', async () => {
  await show('leitura')
  await page.keyboard.type('Porque')
  await page.click('text=Travei')
  await page.waitForSelector('.hints')
  assert.equal((await calls('requestHint'))[0].grade, 1)
  await page.locator('.passage').focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  await page.waitForSelector('.near')
  await shot('leitura-glossario-1280x800')
  assert.equal((await calls('lookupWord'))[0].word, 'I')
  assert.equal(await page.inputValue('#answer'), 'Porque')
})

test('STALE_REVISION troca o estado sem perder o texto digitado', async () => {
  await show('escrita')
  await page.keyboard.type('I went by bus.')
  await page.evaluate(() => {
    const w = window as any
    const v = w.state.session
    w.override('submitAnswer', { ok: false, errorCode: 'STALE_REVISION', retryable: false, message: '', current: { ...v, revision: 9, screen: { type: 'item', item: { ...v.screen.item, hints: ['A ação já terminou.'] } } } })
  })
  await page.click('text=Verificar')
  await page.waitForSelector('.hints')
  assert.equal(await page.inputValue('#answer'), 'I went by bus.')
  await page.evaluate(() => {
    const w = window as any
    const v = w.state.session
    w.override('submitAnswer', { ok: false, errorCode: 'STALE_REVISION', retryable: false, message: '', current: { ...v, revision: 10, screen: { type: 'item', item: { ...v.screen.item, presentationId: 'outra' } } } })
  })
  await page.click('text=Verificar')
  await page.waitForSelector('.rescued')
  assert.equal(await page.textContent('.rescued .answer'), 'I went by bus.')
})

test('AC25 espera da correção: o traço anda por baixo da resposta, e a tela só pede para esperar', async () => {
  await show('espera')
  const pen = page.locator('.checking span')
  const seen = new Set<string>()
  for (let i = 0; i < 6; i++) { seen.add(await pen.evaluate((e) => getComputedStyle(e).backgroundSize)); await page.waitForTimeout(120) }
  assert.ok(seen.size > 2, [...seen].join(' | '))
  await page.waitForTimeout(2500)
  assert.equal(await page.getByText('demorando').count(), 0)
  assert.equal(await page.locator('main button').count(), 0, 'nenhum botão na espera; Pausar fica no alto')
  assert.equal(await page.getByRole('button', { name: 'Pausar' }).count(), 1)
  // Para o traço no meio, para a foto sair igual sempre.
  await pen.evaluate((e) => { const a = e.getAnimations()[0]!; a.pause(); a.currentTime = 900 })
  await shot('espera-correcao')
})

test('AC29 nada é autorizado antes de explicar o que sai do Mac', async () => {
  await show('preferencias')
  await page.click('text=Conta Claude')
  await page.click('text=Usar minha conta Claude')
  await page.waitForSelector('dialog[open]')
  await shot('preferencias-consentimento-1280x800')
  assert.equal((await calls('configureAI')).length, 0)
  await page.click('text=Autorizar envios')
  await page.waitForSelector('dialog', { state: 'detached' })
  assert.deepEqual(await calls('configureAI'), [{ mode: 'subscription', consent: true }])
  assert.equal((await calls('testAI')).length, 0)
})

test('AC30 restauração mostra prévia e só troca depois da confirmação', async () => {
  await show('preferencias')
  await page.click('text=Backup')
  await page.click('text=Restaurar backup')
  await page.waitForSelector('dialog[open]')
  await shot('preferencias-restaurar-1280x800')
  assert.equal((await calls('restoreBackup')).length, 0)
  await page.click('dialog >> text="Restaurar"')
  await page.waitForSelector('.today')
  assert.deepEqual(await calls('restoreBackup'), [{ token: 't' }])
  await show('preferencias')
  await page.click('text=Avançado')
  await page.click('text=Começar nova jornada')
  assert.ok(await page.locator('dialog .secondary').isDisabled())
  await page.fill('#confirm', 'NOVA JORNADA')
  await shot('preferencias-nova-jornada-1280x800')
  await page.click('dialog .secondary')
  await page.waitForSelector('text=Seu ponto de partida')
})

test('AC01 dia 1 abre o diagnóstico em um clique e Evolução vazia não mostra porcentagem', async () => {
  await show('hoje-dia1')
  await page.click('#start')
  await page.waitForSelector('#answer')
  await show('evolucao-vazia')
  assert.doesNotMatch((await page.textContent('main'))!, /%/)
  assert.match((await page.textContent('main'))!, /Ainda não há duas tentativas comparáveis/)
})

test('AC50 AC52 AC59 AC74 Evolução mostra marcos, par semanal, amostra e reteste', async () => {
  await show('evolucao')
  const text = (await page.textContent('main'))!
  for (const t of ['Sem evidência', 'Inverteu a condição obrigatória', 'Yesterday I go to the market', '3 de 4', 'Amostra insuficiente']) assert.ok(text.includes(t), t)
  await show('evolucao-90')
  assert.deepEqual((await page.locator('.table', { hasText: 'Mensagem cotidiana' }).evaluateAll((all) => all.map((t) => [t.querySelector('th')!.textContent, t.querySelectorAll('tbody tr').length]))), [['Dia 90', 4], ['Dia 60', 4], ['Dia 30', 4], ['Dia 1', 4]])
  await show('evolucao')
  // Marco com nota ausente ("—"), zero, erro crítico e caso sem evidência, cada um com a sua marca.
  const marks = () => page.locator('.table', { hasText: 'Mensagem cotidiana' }).evaluateAll((all) => all.map((t) => [...t.querySelectorAll('tr')].map((r) => [...r.children].map((c) => (c as HTMLElement).textContent))))
  assert.deepEqual(await marks(), [[['Dia 1', 'Leitura', 'Escrita', 'Resultado'], ['Mensagem cotidiana', '100', '25', 'Parcial'], ['Suporte de software', '50', '0', 'Ainda em prática'], ['Documentação curtaInverteu a condição obrigatória', '33', '0', 'Ainda em prática'], ['Proposta ou artigo', '—', '0', 'Sem evidência']]])
  await details('Como o treino se ajusta')
  for (const s of await page.locator('summary', { hasText: 'Como foi medido?' }).all()) await s.click()
  await page.waitForSelector('text=I went to the park.')
  const methods = await page.locator('.method').allTextContents()
  assert.equal(methods.length, 2)
  for (const [i, wanted] of [
    ['Leitura', 'Ainda estamos comparando', '2 de 4', '3 de 4', '21 min', 'Em observação', '67% (4 de 6)', '3, 1 e 1', 'Faltam pares completos'],
    ['Escrita', 'você resolveu 16 de 20', '60% (12 de 20)', '80% (16 de 20)', '20 pontos percentuais', '30,4%', '87% (20 de 23)', '2, 2 e 1', '1 de 3', 'de 7 a 14 dias depois: 12 de 20', 'não mede a jornada inteira'],
  ].entries()) for (const t of wanted) assert.ok(methods[i]!.includes(t), `${t} em ${methods[i]}`)
  await shot('evolucao-como-foi-medido-1280x800', true)
  await show('concluido')
  await page.click('text=Ver evolução')
  await page.waitForSelector('text=Fazer reteste')
  await shot('evolucao-reteste-1280x800', true)
  await page.click('text=Fazer reteste')
  await page.waitForSelector('#answer')
  assert.equal((await calls('startOrResume'))[0].kind, 'followup')
})

test('P1 P4 Evolução separa leitura, escrita e extensão da tarefa, e erros identificados de ajustes exibidos', async () => {
  for (const [w, h] of [[900, 620], [1280, 800]] as const) {
    await show('reteste', w, h)
    await details('Provas', 'Semana a semana')
    const rows = await page.locator('section', { has: page.getByRole('heading', { name: 'Ler e responder', exact: true }) }).last().locator('tbody tr').evaluateAll((all) => all.map((r) => [...r.children].map((c) => c.textContent)))
    assert.equal(rows.length, 4)
    assert.deepEqual(rows[0], ['Dia 30Leitura: 2 de 3 respostas certas. Escrita: faltou confirmar o lugar.', '2 de 3', '563 de 4 pontos', 'Ainda em práticaExtensão ainda não demonstrada: 24 de 30 palavras.'])
    assert.deepEqual(rows[3], ['Reteste', '3 de 3', '815 de 5 pontos', 'Fez sozinho'])
    await page.click('summary:has-text("Ajustes exibidos por 100 palavras")')
    await noSideScroll(`evolucao-tarefa ${w}`)
    await shot(`evolucao-tarefa-${w}x${h}`, true)
  }
})

test('AC50 reteste nunca aparece como dia 120 e dois protocolos da mesma modalidade convivem', async () => {
  const errors: string[] = []
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  await show('reteste')
  const text = (await page.textContent('main'))!
  assert.doesNotMatch(text, /120/)
  assert.match(text, /Reteste/)
  assert.equal(await page.locator('.method').count(), 3)
  await noSideScroll('reteste')
  assert.deepEqual(errors, [])
  await show('preferencias-limite')
  assert.match((await page.textContent('main'))!, /Limite atingido, renova às 15h/)
  assert.doesNotMatch((await page.textContent('main'))!, /3pm|America\/Sao_Paulo\)/)
  await page.getByRole('button', { name: 'Tentar de novo', exact: true }).click()
  assert.deepEqual(await calls('retryPending'), [{}])
})

test('professor: Hoje aprovado intacto, autorização própria e notas apagáveis', async () => {
  await show('professor-hoje', 1586, 992)
  await page.click('button.focus')
  await page.mouse.move(0, 0)
  await page.waitForTimeout(400)
  const withTutor = await page.screenshot()
  await show('hoje-dia17', 1586, 992)
  await page.click('button.focus')
  await page.click('button.focus')
  await page.mouse.move(0, 0)
  await page.waitForTimeout(400)
  assert.ok(withTutor.equals(await page.screenshot()))
  await show('professor-desligado')
  await page.getByRole('switch', { name: 'Professor' }).click()
  await page.waitForSelector('dialog[open]')
  const calls = () => page.evaluate(() => (window as any).calls.filter((c: any) => /Tutor/.test(c.name)))
  assert.deepEqual(await calls(), [])
  await shot('professor-autorizacao-1280x800')
  await page.click('text=Autorizar e ligar')
  const professor = page.getByRole('switch', { name: 'Professor' })
  await page.waitForSelector('dialog', { state: 'detached' })
  assert.ok(await professor.isChecked())
  await professor.click()
  await page.waitForFunction(() => !document.querySelector<HTMLInputElement>('[role=switch]')!.checked)
  await professor.press('Space')
  await page.waitForFunction(() => document.querySelector<HTMLInputElement>('[role=switch]')!.checked)
  assert.deepEqual((await calls()).map((c: any) => c.input), [{ enabled: true, consent: true }, { enabled: false }, { enabled: true }])

  await show('professor-preferencias')
  await page.click('text=Professor')
  await shot('professor-notas-1280x800', true)
  await page.click('text=Apagar anotações')
  await page.waitForSelector('dialog[open]')
  await shot('professor-apagar-1280x800')
  assert.match((await page.textContent('dialog'))!, /Backups já feitos ainda contêm as anotações/)
  assert.match((await page.textContent('dialog'))!, /O recado de Hoje também é apagado\. As análises da semana continuam em Evolução\./)
  await page.evaluate(() => { const w = window as any; w.keep = w.state.settings; w.override('eraseTutorNotes', { ok: false, errorCode: 'STORAGE_FAILED', retryable: true, message: 'Não foi possível gravar.' }) })
  await page.click('dialog .danger')
  await page.waitForSelector('dialog >> text=Não foi possível gravar.')
  await page.evaluate(() => { const w = window as any; w.override('eraseTutorNotes', { ...w.keep, tutor: { ...w.keep.tutor, notes: '', notesAt: null } }) })
  await page.click('dialog .danger')
  await page.waitForSelector('text=Apagar anotações', { state: 'detached' })
  assert.equal(await page.locator('.pref').nth(1).locator('summary').count(), 0)

  await show('preferencias')
  assert.ok(await page.getByRole('switch', { name: 'Professor' }).isDisabled())
})

test('recado novo do professor chega por today-changed depois do treino', async () => {
  await show('hoje-encerrado')
  assert.equal(await page.locator('.tutor-message').count(), 0)
  await page.evaluate(() => { const w = window as any; w.state.today = { ...w.state.today, tutorMessage: 'Amanhã voltamos às perguntas.' }; w.emit({ type: 'today-changed' }) })
  await page.waitForSelector('.tutor-message >> text=Amanhã voltamos às perguntas.')
})

test('palavras: ciclo completo só com teclado, uma por vez', async () => {
  await show('palavra-nova')
  await page.keyboard.press('Enter')
  await page.waitForSelector('.senses')
  await page.keyboard.press('9')
  await page.keyboard.press('3')
  await page.waitForSelector('text=Sua resposta: quase')
  await page.keyboard.press('Enter')
  await page.waitForSelector('#word:focus')
  assert.doesNotMatch((await page.textContent('main'))!, /enough/)
  await page.keyboard.press('Enter')
  await page.waitForSelector('.problem')
  await page.keyboard.type('enough')
  await page.keyboard.press('Enter')
  await page.waitForSelector('.verdict.pass')
  assert.match((await page.textContent('.word'))!, /Is there enough room/)
  assert.deepEqual(await calls('answerWord').then((c) => c.map((x: any) => [x.text, x.unknown])), [['', false], ['quase', false], ['enough', false]])
  assert.equal((await calls('nextItem')).length, 1)
  await page.keyboard.press('Escape')
  await page.waitForSelector('text=Treino pausado')
})

test('voz: a mais natural instalada vence a básica, e só vozes locais em inglês dos EUA', async () => {
  await show('palavra-nova')
  const pick = (all: [string, string?, boolean?][]) => page.evaluate(async (list) => {
    const { bestVoice } = await import(new URL('/ui.tsx', location.origin).href) as { bestVoice(v: unknown[]): { name: string } | null }
    return bestVoice(list.map(([name, lang = 'en-US', localService = true]) => ({ name, lang, localService, voiceURI: name, default: false })))?.name ?? null
  }, all)
  assert.equal(await pick([['Samantha'], ['Zoe (Premium)'], ['Ava (Enhanced)']]), 'Zoe (Premium)')
  assert.equal(await pick([['Samantha'], ['Samantha (Aprimorada)'], ['Fred']]), 'Samantha (Aprimorada)')
  assert.equal(await pick([['Fred'], ['Samantha'], ['Daniel (Premium)', 'en-GB'], ['Ava (Premium)', 'en-US', false]]), 'Samantha')
  assert.equal(await pick([['Fred']]), null)
})

test('palavra escrita: encaixa na frase, e o erro mostra a letra trocada, a que sobra e a que falta', async () => {
  const write = async (text: string) => { await show('palavra-lacuna'); await page.keyboard.type(text); await page.keyboard.press('Enter'); await page.waitForSelector('.fit') }
  const said = () => page.locator('.word .note span[lang]').evaluate((e) => [...e.childNodes].map((n) => (n.nodeType === 3 ? n.textContent : n.textContent ? `[${n.textContent}]` : '_')).join(''))
  await write('enough')
  assert.equal(await page.locator('.fit.right').innerText(), 'enough')
  assert.match(await page.locator('.word').innerText(), /Is there enough room in the car/)
  for (const [text, marks] of [['enogh', 'eno_gh'], ['enouph', 'enou[p]h'], ['ennough', 'en[n]ough'], ['enoug', 'enoug_'], ['window', 'window']] as const) {
    await write(text)
    assert.equal(await page.locator('.fit.right').count(), 0)
    assert.equal((await said()).replace('e[n]nough', 'en[n]ough'), marks)
  }
})

test('fim do treino: a barra anda um dia, as palavras vêm antes dos números e o botão cabe na janela', async () => {
  await show('conclusao')
  const bar = page.getByRole('progressbar', { name: 'Posição na jornada de 90 treinos' })
  await page.waitForFunction(() => document.querySelector('.advance [role=progressbar]')?.getAttribute('aria-valuenow') === '17')
  assert.equal(await bar.count(), 1)
  assert.equal(await page.locator('.won li').count(), 6)
  assert.ok(await page.getByRole('button', { name: 'Concluir' }).evaluate((e) => e.getBoundingClientRect().bottom <= innerHeight))
  assert.equal(await page.getByText('Tempo ativo').isVisible(), false)
  await page.getByText('Números do treino').click()
  await page.getByText('9 de 14').waitFor()
})

test('leitura extra: sublinha só a primeira vez de até 12 palavras aprendidas, e nada na medição', async () => {
  await show('leitura-noticia')
  const mine = await page.locator('.mine').allInnerTexts()
  assert.ok(mine.length > 3 && mine.length <= 12)
  assert.equal(new Set(mine.map((w) => w.toLowerCase())).size, mine.length)
  await page.locator('.mine').first().click()
  await page.waitForSelector('.near')
  await show('medicao-leitura')
  assert.equal(await page.locator('.mine').count(), 0)
})

test('intervalo com meditação: só toca com clique, pausa no botão e deixa Retomar à vista', async () => {
  await show('intervalo-calmo')
  await page.locator('audio').evaluate((a: HTMLAudioElement) => { a.muted = true })
  assert.equal(await page.locator('audio').evaluate((a: HTMLAudioElement) => a.paused), true)
  await page.getByRole('button', { name: 'Ouvir meditação' }).click()
  await page.getByRole('button', { name: 'Pausar meditação' }).click()
  await page.getByRole('button', { name: 'Ouvir meditação' }).waitFor()
  await page.getByRole('button', { name: 'IFCE' }).click()
  assert.equal((await calls('openExternal')).length, 1)
  await page.getByRole('button', { name: 'Retomar' }).click()
  await page.waitForSelector('audio', { state: 'detached' })
})

test('intervalo: o círculo fica no centro, as linhas não passam do texto e nada rola', async () => {
  for (const name of ['intervalo-calmo', 'intervalo']) for (const [w, h] of [[900, 620], [1024, 700], [1280, 800], [1440, 900]] as const) {
    await show(name, w, h)
    const m = await page.evaluate(() => {
      const box = (q: string) => document.querySelector(q)!.getBoundingClientRect(), g = box('.garden'), c = box('.garden circle'), l = box('.lead'), a = box('.stage + *')
      return { over: document.documentElement.scrollHeight - innerHeight, off: Math.abs(c.left + c.right - document.documentElement.clientWidth) / 2, top: g.top - l.bottom, bottom: a.top - g.bottom, disc: c.height / g.height }
    })
    assert.ok(m.over <= 0 && m.off <= 12 && m.top >= 0 && m.bottom >= 0 && m.disc <= 1, `${name} ${w}×${h}: ${JSON.stringify(m)}`)
  }
})

test('cartão: a palavra e o trecho correspondente da tradução ficam em destaque', async () => {
  await show('palavra-errada')
  assert.equal(await page.locator('.word .note b').first().innerText(), 'suficiente')
  await show('palavra-sentido')
  assert.equal(await page.locator('.word .answer b').innerText(), 'enough')
  await show('palavra-lacuna')
  assert.equal(await page.locator('.word .answer b').count(), 0, 'a lacuna não entrega a palavra')
})

test('lua e sol no topo: liga o escuro, vale depois de recarregar, existe no treino e desliga', async () => {
  await show('preferencias')
  const night = page.getByRole('button', { name: /^Modo (claro|escuro)$/ }), on = () => page.evaluate(() => document.documentElement.classList.contains('night'))
  assert.equal(await on(), false)
  await night.click()
  assert.equal(await on(), true)
  await show('preferencias')
  assert.equal(await on(), true)
  assert.equal(await night.getAttribute('aria-label'), 'Modo claro')
  await show('escrita')
  await night.click()
  assert.equal(await on(), false)
})

test('ações da questão: "Respondi com dúvida" fica na linha dos botões, e o topo não tem mais do que o relógio, a música e a pausa', async () => {
  for (const name of ['leitura', 'leitura-longa', 'texto-corrido', 'escrita', 'escrita-pistas', 'mensagem', 'mensagem-blocos', 'opcoes', 'prova']) for (const [w, h] of [[1280, 800], [1160, 760], [900, 620], [450, 620]] as const) {
    await show(name, w, h)
    const row = await page.evaluate(() => [...document.querySelectorAll('.reply .actions > *, .step .actions:has(.btn.primary) > *')].map((e) => { const r = e.getBoundingClientRect(); return { text: e.textContent, mid: r.top + r.height / 2, left: r.left, right: r.right } }))
    assert.ok(row.length >= 2, `${name} ${w}: ${JSON.stringify(row)}`)
    if (w >= 900) assert.ok(row.every((r) => Math.abs(r.mid - row[0]!.mid) <= 1), `${name} ${w}: ${JSON.stringify(row)}`)
    await noSideScroll(`${name} ${w}`)
    assert.equal(await page.getByRole('button', { name: /^(Ver anterior|Trocar de texto)$/ }).count(), 0)
    if (w !== 1160 && ['leitura', 'leitura-longa', 'escrita', 'escrita-pistas', 'mensagem'].includes(name)) for (const night of [false, true]) {
      await page.evaluate((on) => document.documentElement.classList.toggle('night', on), night)
      await page.locator('.doubt').scrollIntoViewIfNeeded()
      await page.waitForTimeout(200)
      await shot(`acoes-${name}-${w}${night ? '-noite' : ''}`)
    }
  }
})

test('narração do exemplo: começa sozinha, uma voz por língua, e quem para não a ouve na tela seguinte', async () => {
  await show('hoje-dia17')
  await page.evaluate(() => localStorage.removeItem('narration-off'))
  try {
    await show('exposicao')
    await page.waitForFunction(() => (window as any).calls.filter((c: any) => c.name === 'speak').length >= 6)
    const said = (await calls('speak')).map((c: any) => [c.lang, c.text])
    assert.deepEqual(said, [
      ['pt-BR', 'Leia o exemplo com atenção'], ['en-US', 'She went home after the meeting.'], ['en-US', 'Went'], ['pt-BR', 'é o passado de'], ['en-US', 'go'], ['pt-BR', 'A forma é a mesma para todas as pessoas.'],
    ])
    await page.getByRole('button', { name: 'Ouvir narração' }).waitFor()
    await page.getByRole('button', { name: 'Ouvir narração' }).click()
    await page.getByRole('button', { name: 'Parar narração' }).click()
    await show('exposicao')
    await page.waitForTimeout(400)
    assert.equal((await calls('speak')).length, 0)
    await page.getByRole('button', { name: 'Ouvir narração' }).click()
    await page.waitForFunction(() => (window as any).calls.some((c: any) => c.name === 'speak'))
    // A situação também é contada, com as formas em inglês na outra voz.
    await show('situacao')
    await page.waitForFunction(() => (window as any).calls.filter((c: any) => c.name === 'speak').length >= 4)
    assert.deepEqual((await calls('speak')).map((c: any) => [c.lang, c.text.slice(0, 10)]), [['pt-BR', 'Você chega'], ['en-US', 'I am'], ['pt-BR', 'ou'], ['en-US', 'I’m']])
    await shot('situacao-1280x800')
    // Nenhuma outra tela fala sozinha.
    for (const name of ['escrita', 'erro', 'prova', 'palavra-nova', 'leitura', 'intervalo-calmo']) { await show(name); assert.equal((await calls('speak')).length, 0, name) }
  } finally { await page.evaluate(() => localStorage.setItem('narration-off', '1')) }
})

test('música de fundo: vem ligada, lembra a escolha, cala para qualquer voz e não existe na prova', async () => {
  // Meio segundo de silêncio no lugar do arquivo do aluno; tocar e parar são observados, sem som.
  const wav = Buffer.alloc(44 + 4000, 128)
  wav.write('RIFF'); wav.writeUInt32LE(4036, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22)
  wav.writeUInt32LE(8000, 24); wav.writeUInt32LE(8000, 28); wav.writeUInt16LE(1, 32); wav.writeUInt16LE(8, 34); wav.write('data', 36); wav.writeUInt32LE(4000, 40)
  await page.route('**/musica.m4a', (route) => route.fulfill({ contentType: 'audio/wav', body: wav }))
  const fake = () => page.evaluate(() => {
    const w = window as any
    speechSynthesis.speak = (u) => { w.utterance = u }
  })
  const on = () => page.evaluate(() => (window as any).on === true)
  await page.addInitScript(() => {
    const w = window as any
    HTMLMediaElement.prototype.play = function () { w.on = true; w.player = this; return Promise.resolve() }
    HTMLMediaElement.prototype.pause = () => { w.on = false }
  })
  const start = page.getByRole('button', { name: 'Música de fundo' }), stop = page.getByRole('button', { name: 'Parar música' }), volume = page.getByRole('slider', { name: 'Volume da música' })
  const playing = () => page.waitForFunction(() => (window as any).on === true)
  try {
    for (const [w, h] of [[1280, 800], [900, 620], [450, 310]] as const) {
      await show('escrita', w, h)
      await stop.waitFor()
      await playing()
      await noSideScroll(`música ${w}`)
      await shot(`musica-${w}x${h}`)
    }
    await volume.fill('0.6')
    assert.equal(await page.evaluate(() => (window as any).player.loop), true)
    // A tela seguinte lembra o volume.
    await show('acerto')
    await fake()
    await playing()
    assert.equal(await volume.inputValue(), '0.6')
    await page.getByRole('button', { name: 'Ouvir a frase' }).first().click()
    assert.equal(await on(), false)
    await page.evaluate(() => (window as any).utterance.onend())
    assert.ok(await on())
    // Durante o ditado, o microfone não ouve a música.
    await show('leitura')
    await playing()
    await page.getByRole('button', { name: 'Responder falando' }).click()
    assert.equal(await on(), false)
    await page.locator('#answer').blur()
    assert.ok(await on())
    await stop.click()
    assert.equal(await on(), false)
    await show('escrita')
    await start.waitFor()
    assert.equal(await on(), false)
    await page.evaluate(() => localStorage.removeItem('music-off'))
    for (const name of ['prova', 'intervalo-calmo', 'pausa']) { await show(name); assert.equal(await start.count() + await stop.count() + await volume.count(), 0, name); assert.equal(await on(), false, name) }
    // Sem arquivo, o controle não aparece e não há erro.
    await page.unroute('**/musica.m4a')
    await show('escrita')
    await page.waitForTimeout(500)
    assert.equal(await start.count() + await stop.count() + await page.getByRole('alert').count(), 0)
  } finally {
    await page.unroute('**/musica.m4a')
    await page.evaluate(() => { localStorage.removeItem('music-off'); localStorage.removeItem('music-level'); localStorage.removeItem('music-at') })
  }
})

test('áudio: só com clique, nunca antes da resposta nem na prova, e só a frase mostrada', async () => {
  // Voz falsa: o teste não faz barulho.
  const mute = () => page.evaluate(() => { (window as any).said = []; speechSynthesis.speak = (u) => { (window as any).said.push([u.text, u.lang]) } })
  const said = () => page.evaluate(() => (window as any).said as [string, string][])
  const listen = page.getByRole('button', { name: /^Ouvir/ })
  await show('palavra-nova')
  await mute()
  await shot('audio-palavra-1280x800')
  assert.equal(await listen.count(), 2)
  await listen.nth(0).click()
  await listen.nth(1).click()
  const [word, sentence] = await said()
  assert.deepEqual(word, ['enough', 'en-US'])
  assert.match(sentence![0], /enough/)
  assert.deepEqual(await calls('answerWord'), [])
  // Enter no ícone repete o som e não avança a palavra.
  await listen.nth(0).focus()
  await page.keyboard.press('Enter')
  assert.equal((await said()).length, 3)
  assert.deepEqual(await calls('answerWord'), [])
  await show('palavra-lacuna')
  assert.equal(await listen.count(), 0)
  await show('palavra-errada')
  await mute()
  await listen.nth(1).click()
  assert.match((await said())[0]![0], /enough/)
  await shot('audio-correcao-1280x800')
  for (const name of Object.keys(scenarios).filter((n) => /prova|medicao/.test(n))) { await show(name); assert.equal(await listen.count(), 0, name) }
  // Leitura extra: a palavra clicada e o trecho selecionado.
  await show('leitura-noticia')
  await mute()
  await page.click('[data-w="1"]')
  await page.locator('.near').getByRole('button', { name: 'Ouvir a palavra' }).click()
  await shot('audio-leitura-1280x800')
  await page.locator('.passage').focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Shift+ArrowRight')
  await page.locator('.near').getByRole('button', { name: 'Ouvir a frase' }).click()
  const [one, some] = await said()
  assert.equal(one![0].split(' ').length, 1)
  assert.equal(some![0].split(' ').length, 2)
})

test('leitura extra: oferta discreta, sentido junto da palavra e coluna de 55 a 75 caracteres', async () => {
  await show('leitura-extra-oferta')
  await page.click('#extra-reading')
  await page.getByRole('button', { name: 'Ler', exact: true }).click()
  await page.waitForSelector('.article')
  // Linhas cheias de cada parágrafo, medidas palavra por palavra.
  const lines = await page.evaluate(() => [...document.querySelectorAll('.passage p')].flatMap((p) => {
    const tops = new Map<number, number>()
    p.querySelectorAll('[data-w]').forEach((w) => { const t = Math.round(w.getBoundingClientRect().top); tops.set(t, (tops.get(t) ?? 0) + w.textContent!.length + 1) })
    return [...tops.values()].slice(0, -1)
  }))
  assert.ok(lines.length > 3 && lines.every((n) => n >= 50 && n <= 75), `caracteres por linha: ${lines}`)
  for (const [w, h] of [[1280, 800], [640, 410]] as const) {
    await page.setViewportSize({ width: w, height: h })
    for (const n of [0, 12, 30]) {
      const word = page.locator(`[data-w="${n}"]`)
      await word.click()
      await page.waitForSelector('.near')
      const [a, b] = [(await word.boundingBox())!, (await page.locator('.near').boundingBox())!]
      assert.ok(b.x >= 0 && b.x + b.width <= w && b.y >= 0 && b.y + b.height <= h, `${n} em ${w}: fora da janela`)
      assert.ok(Math.min(Math.abs(b.y - a.y - a.height), Math.abs(a.y - b.y - b.height)) < 12, `${n} em ${w}: longe da palavra`)
    }
    if (w === 1280) await shot('leitura-extra-sentido-1280x800')
  }
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('.near').count(), 0)
  await page.click('text=Terminei de ler')
  await page.click('text=Voltar para Hoje')
  await page.waitForSelector('#extra-reading:focus')
})

test('escolha da leitura: até quatro textos, sugestão marcada, teclado, e só com leitura diária disponível', async () => {
  await show('leitura-escolha')
  const radios = page.getByRole('radio')
  assert.equal(await radios.count(), 4)
  assert.ok(await radios.first().isChecked())
  assert.match(await page.locator('.texts li').first().innerText(), /The Conversation, 16 mai\. 2026, versão fácil[^]*Você conhece 82%[^]*Sugestão/)
  assert.equal(await page.locator('.texts label > span > span[lang="en-US"]').count(), 4)
  await radios.first().focus()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await page.waitForSelector('.article')
  assert.deepEqual(await calls('startReading'), [{ choiceId: 'n2' }])
  await page.click('text=Voltar para Hoje')
  await page.waitForSelector('#extra-reading:focus')
  // Medição e leitura aberta entram direto.
  for (const name of ['medicao-leitura', 'leitura-extra']) {
    await show(name)
    assert.deepEqual([(await calls('readingChoices')).length, (await calls('startReading')).length], [0, 1], name)
  }
  await show('leitura-escolha-vazia')
  await page.getByRole('button', { name: 'Ler um texto do Read90' }).click()
  await page.waitForSelector('.article')
  // Texto que sumiu da lista: mostra o erro e busca as opções de novo.
  await show('leitura-escolha')
  await page.evaluate(() => (window as any).override('startReading', { ok: false, errorCode: 'NOT_FOUND', retryable: false, message: 'Este texto não está mais disponível.' }))
  await page.getByRole('button', { name: 'Ler', exact: true }).click()
  await page.waitForSelector('text=Este texto não está mais disponível.')
  await page.waitForFunction(() => (window as any).calls.filter((c: any) => c.name === 'readingChoices' ).length === 2)
  // Falha ao listar não impede a leitura.
  await show('leitura-extra-oferta')
  await page.evaluate(() => (window as any).override('readingChoices', { ok: false, errorCode: 'INTERNAL', retryable: true, message: 'Não foi possível listar os textos.' }))
  await page.click('#extra-reading')
  await page.waitForSelector('text=Não foi possível listar os textos.')
  await page.getByRole('button', { name: 'Ler um texto do Read90' }).click()
  await page.waitForSelector('.article')
})

test('colar texto: limite sem corte silencioso, erro mantém o texto, e apagar pede confirmação', async () => {
  await show('leitura-colar')
  await page.click('text=Guardar texto')
  await page.waitForSelector('text=Escreva um título.')
  assert.equal(await page.evaluate(() => document.activeElement!.id), 'text-title')
  await page.fill('#text-title', 'My notes')
  await page.fill('#own-text', 'a'.repeat(20_001))
  await page.waitForSelector('text=O texto tem 20.001 caracteres. O limite é 20.000.')
  await page.click('text=Guardar texto')
  assert.deepEqual(await calls('addOwnText'), [])
  await page.fill('#own-text', 'We shipped the new version today.')
  await page.evaluate(() => { const w = window as any; w.kept = w.read90.call; w.read90.call = async (n: string, i: unknown) => (n === 'addOwnText' ? { ok: false, errorCode: 'STORAGE_FAILED', retryable: true, message: 'Não foi possível gravar.' } : w.kept(n, i)) })
  await page.click('text=Guardar texto')
  await page.waitForSelector('text=Não foi possível gravar.')
  assert.equal(await page.inputValue('#own-text'), 'We shipped the new version today.')
  await page.evaluate(() => { const w = window as any; w.read90.call = w.kept })
  await page.click('text=Guardar texto')
  await page.waitForSelector('.texts')
  assert.deepEqual(await calls('addOwnText'), [{ title: 'My notes', text: 'We shipped the new version today.' }])
  assert.ok(await page.getByRole('radio', { name: /My notes/ }).isChecked())
  await page.getByRole('button', { name: 'Apagar o texto My notes' }).click()
  await page.waitForSelector('dialog')
  await shot('leitura-apagar-texto-1280x800')
  await page.keyboard.press('Escape')
  assert.deepEqual(await calls('deleteOwnText'), [])
  await page.getByRole('button', { name: 'Apagar o texto My notes' }).click()
  await page.getByRole('button', { name: 'Apagar texto', exact: true }).click()
  await page.waitForSelector('text=My notes', { state: 'detached' })
  assert.deepEqual(await calls('deleteOwnText'), [{ choiceId: 'o2' }])
})

test('notícia: fonte completa, guardar palavra e explicar trecho com mouse e teclado, avaliação opcional', async () => {
  await show('leitura-noticia')
  assert.match(await page.innerText('.source'), /Fonte: NASA, por Example Author, 15 mai\. 2026\. Licença uso público\. Abrir o original/)
  await page.click('text=Abrir o original')
  assert.equal((await calls('openExternal'))[0].url, 'https://www.nasa.gov/news-release/example')
  assert.ok(await page.getByText('Trecho do começo do original.').isVisible())
  // Só teclado: seta, Enter, Tab até o botão, Enter, Esc.
  await page.locator('.passage').focus()
  for (const k of ['ArrowRight', 'ArrowRight', 'Enter']) await page.keyboard.press(k)
  await page.waitForSelector('.near')
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement!.getAttribute('aria-label')), 'Ouvir a palavra')
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement!.textContent), 'Guardar para revisar')
  await shot('leitura-guardar-1280x800')
  await page.keyboard.press('Enter')
  await page.waitForSelector('.near >> text=Guardada para revisar.')
  assert.equal((await calls('saveReadingWord'))[0].word, 'support')
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('.near').count(), 0)
  assert.ok(await page.locator('.passage').evaluate((e) => e === document.activeElement))
  for (const [status, text] of [['known', 'Já está nas suas palavras.'], ['limit', 'Limite de palavras guardadas atingido.'], ['outside', 'Esta palavra não entra na revisão.']]) {
    await page.evaluate((s) => (window as any).override('saveReadingWord', { status: s }), status)
    await page.click('[data-w="12"]')
    await page.click('text=Guardar para revisar')
    await page.waitForSelector(`.near >> text=${text}`)
  }
  // Shift e setas selecionam; a primeira vez avisa antes de enviar.
  await page.locator('.passage').focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Shift+ArrowRight')
  await page.keyboard.press('Shift+ArrowRight')
  // O botão aparece já na primeira palavra marcada: espera o trecho inteiro antes de seguir.
  await page.waitForSelector('.sr[role=status] >> text=every')
  await page.waitForSelector('.near >> text=Explicar trecho')
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement!.textContent), 'Explicar trecho')
  await page.keyboard.press('Enter')
  await page.waitForSelector('.explained')
  await shot('leitura-explicar-1280x800')
  assert.equal((await calls('explainExcerpt')).length, 1)
  assert.equal((await calls('explainExcerpt'))[0].text.split(' ').length, 3)
  await page.keyboard.press('Escape')
  assert.ok(await page.locator('.passage').evaluate((e) => e === document.activeElement))
  // Sem desfazer a seleção, um mouse lento no Mac arrasta o texto já selecionado em vez de selecionar outro.
  await page.keyboard.press('Escape')
  assert.equal(await page.evaluate(() => getSelection()!.isCollapsed), true)
  // Longe da borda: colado nela, o Chromium rola a página durante o arrasto e a seleção muda de lugar.
  await page.locator('[data-w="2"]').evaluate((e) => e.scrollIntoView({ block: 'center' }))
  // Mouse: a palavra cortada vai inteira, e a segunda vez não repete o aviso.
  const [a, b] = [(await page.locator('[data-w="2"]').boundingBox())!, (await page.locator('[data-w="5"]').boundingBox())!]
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
  await page.mouse.down()
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 5 })
  assert.equal(await page.locator('.near').count(), 0)
  await page.mouse.up()
  await page.click('text=Explicar trecho')
  await page.waitForSelector('.explained')
  assert.equal((await calls('explainExcerpt'))[1].text, 'team changed the way')
  await page.keyboard.press('Escape')
  // Mais de 300 caracteres não envia.
  await page.evaluate(() => { const w = (i: number) => document.querySelector(`[data-w="${i}"]`)!.firstChild!; getSelection()!.setBaseAndExtent(w(0), 0, w(90), 1) })
  await page.waitForSelector('text=Selecione até 300 caracteres.')
  assert.equal(await page.locator('text=Explicar trecho').count(), 0)
  await page.click('text=Terminei de ler')
  await page.waitForSelector('text=1 palavra guardada para revisar.')
  await page.click('text=Difícil')
  await page.waitForSelector('[aria-pressed="true"] >> text=Difícil')
  assert.equal((await calls('rateReading'))[0].rating, 'hard')
  await page.click('text=Voltar para Hoje')
  // Na prova e na medição, nada disso existe.
  await show('medicao-leitura')
  await page.evaluate(() => { const w = (i: number) => document.querySelector(`[data-w="${i}"]`)!.firstChild!; getSelection()!.setBaseAndExtent(w(0), 0, w(3), 2) })
  await page.waitForTimeout(100)
  assert.equal(await page.locator('.near').count(), 0)
})

test('leitura extra: ver o original da versão fácil e ler outro texto enquanto houver opção', async () => {
  await show('leitura-facil')
  await page.click('text=Ver o original')
  await page.waitForSelector('h1 >> text=Why small language models are migrating to handheld devices')
  await page.waitForSelector('text=Trecho do começo do original.')
  await shot('leitura-original-1280x800')
  await page.click('text=Voltar à versão fácil')
  await page.waitForSelector('h1 >> text=Why small AI models are moving onto your phone')
  await show('leitura-noticia-fim')
  await page.click('text=Ler outro texto')
  await page.waitForSelector('.texts')
  assert.match(await page.locator('.texts li').nth(1).innerText(), /Inglês informal, releitura/)
  await page.getByRole('button', { name: 'Ler', exact: true }).click()
  await page.waitForFunction(() => (window as any).calls.some((c: any) => c.name === 'startReading' && c.input?.choiceId === 'n2'))
  await show('medicao-fim')
  assert.equal(await page.locator('text=Ler outro texto').count(), 0)
})

test('palavras reconhecidas pelo português: à parte, e só quando existem', async () => {
  await show('evolucao')
  await details('Habilidades e palavras')
  await page.getByText('Reconhecidas pelo português: 37.').waitFor()
  await show('evolucao-vazia')
  assert.equal(await page.getByText('pelo português').count(), 0)
})

test('leitura diária: só os minutos lidos, sem meta nem aviso no limite; a medição mantém os dois', async () => {
  await show('leitura-noticia')
  assert.equal(await page.locator('.clock').innerText(), '3 min')
  assert.equal(await page.getByRole('progressbar').count(), 0)
  await page.evaluate(() => (window as any).override('readingBeat', { activeMs: 99 * 60_000 }))
  await page.locator('.passage').click()
  await page.waitForSelector('.clock >> text=99 min')
  assert.equal(await page.getByText('O tempo reservado').count(), 0)
  await show('medicao-leitura')
  assert.match(await page.locator('.clock').innerText(), /^\d+ de \d+ min$/)
  assert.equal(await page.getByRole('progressbar').count(), 1)
})

test('diálogo: o fundo escurecido vai de borda a borda da janela', async () => {
  await show('leitura-facil')
  await page.locator('.passage').focus()
  for (const k of ['ArrowRight', 'Shift+ArrowRight']) await page.keyboard.press(k)
  await page.click('text=Explicar trecho')
  await page.waitForSelector('dialog')
  await page.waitForTimeout(400)
  const png = (await page.screenshot()).toString('base64')
  const colors = await page.evaluate(async (src) => {
    const img = new Image()
    img.src = `data:image/png;base64,${src}`
    await img.decode()
    const c = new OffscreenCanvas(img.width, img.height).getContext('2d')!
    c.drawImage(img, 0, 0)
    return [2, 40, img.width - 40, img.width - 2].map((x) => Array.from(c.getImageData(x, img.height - 3, 1, 1).data.slice(0, 3)))
  }, png)
  for (const c of colors) assert.ok(c.every((v, i) => Math.abs(v - colors[1]![i]!) <= 3), JSON.stringify(colors))
})

test('treino encerrado por falta de atividades aparece em português na faixa e na lista', async () => {
  await show('evolucao-90')
  assert.match((await page.locator('#day-s89').getAttribute('aria-label'))!, /, Atividades esgotadas$/)
  await details('Todos os treinos')
  const row = page.locator('.days li', { has: page.locator('#list-s89') })
  await row.waitFor()
  assert.match(await row.innerText(), /Atividades esgotadas/)
  assert.ok((await row.boundingBox())!.height <= (await page.locator('.days li').first().boundingBox())!.height + 1)
})

test('reescrita que não cabe hoje: a tela avisa na atividade seguinte e no resumo, e não avisa quando ela abre', async () => {
  const notice = page.getByText('A reescrita não coube no tempo de hoje.')
  const answer = (screen: string) => page.evaluate((s) => {
    const w = window as any, v = w.state.session, item = v.screen.item
    const summary = { ordinal: 17, title: 'Treino concluído', subtitle: '', completionReason: 'budget', activeMinutes: 95, breakMinutes: 0, independent: { hit: 1, n: 2 }, highlight: '', words: [], nextReview: null, pendingCount: 0, provisional: false, unknownCount: 0 }
    w.override('nextItem', { ...v, revision: v.revision + 1, screen: s === 'summary' ? { type: 'summary', summary } : { type: 'item', item: s === 'other' ? { ...item, presentationId: 'x9', kind: 'translate' } : { ...item, attemptNo: 2, focus: [], draft: 'Hi, Denise!' } } })
  }, screen)
  for (const screen of ['other', 'summary']) {
    await show('mensagem-correcao')
    assert.equal(await notice.count(), 0)
    await answer(screen)
    await page.getByRole('button', { name: 'Reescrever', exact: true }).click()
    await notice.waitFor()
    await shot(`reescrita-adiada-${screen}-1280x800`)
  }
  await show('mensagem-correcao')
  await answer('rewrite')
  await page.getByRole('button', { name: 'Reescrever', exact: true }).click()
  await page.getByLabel('Reescreva seu texto').waitFor()
  assert.equal(await notice.count(), 0)
})

test('família da palavra: só no retorno e só quando existe', async () => {
  await show('palavra-familia')
  assert.deepEqual(await page.locator('.family li').allInnerTexts(), ['improvement melhoria', 'improved melhorado'])
  for (const name of ['palavra-nova', 'palavra-sentido', 'palavra-certa']) {
    await show(name)
    assert.equal(await page.locator('.family').count(), 0, name)
  }
})

test('mensagem do dia: lista do que dizer, contagem, blocos recolhidos e reescrita sobre o próprio texto', async () => {
  await show('mensagem')
  assert.deepEqual(await page.locator('.needs li').allInnerTexts(), ['Qual dia funciona para você', 'Quem vai com você', 'Uma pergunta sobre o lugar'])
  assert.doesNotMatch(await page.locator('h1').innerText(), /Qual dia/)
  assert.equal(await page.locator('.hints').count(), 0)
  assert.ok((await page.locator('#answer').boundingBox())!.height >= 240)
  await page.fill('#answer', 'Thursday is better for me.')
  await page.waitForSelector('text=5 de 40 a 60 palavras')
  await page.click('text=Ver blocos prontos')
  await page.waitForSelector('.hints')
  assert.equal((await calls('requestHint'))[0].grade, 1)
  assert.equal(await page.inputValue('#answer'), 'Thursday is better for me.')
  assert.equal(await page.locator('text=Ver blocos prontos').count(), 0)
  // A correção leva à reescrita, com o texto e os ajustes à vista.
  await show('mensagem-correcao')
  assert.equal(await page.locator('.points li').count(), 2)
  assert.equal(await page.locator('mark').count(), 2)
  const text = await page.locator('.answer').first().innerText()
  await page.getByRole('button', { name: 'Reescrever', exact: true }).click()
  assert.equal((await calls('nextItem')).length, 1)
  await show('mensagem-reescrita')
  assert.equal(await page.inputValue('#answer'), text)
  assert.equal(await page.locator('.revise li').count(), 2)
  assert.equal(await page.locator('.needs').count(), 0)
  // O botão aparece inteiro sem rolar, mesmo com a mensagem mais longa do curso.
  const button = async () => { const b = (await page.getByRole('button', { name: 'Verificar', exact: true }).boundingBox())!; return b.y + b.height }
  assert.ok(await button() <= 800, `${await button()}`)
  await page.fill('#answer', 'I would like to know more. '.repeat(17))
  assert.ok(await button() <= 800, `${await button()} com texto longo`)
  await page.getByLabel('Reescreva seu texto').waitFor()
  assert.equal(await page.locator('text=Ver blocos prontos').count(), 0)
  // Janela mínima: a mensagem recebida vem antes do pedido, e o campo cresce com o texto.
  await show('mensagem', 900, 620)
  assert.ok((await page.locator('.passage').boundingBox())!.y < (await page.locator('h1').boundingBox())!.y)
  const tall = async () => (await page.locator('#answer').boundingBox())!.height
  const start = await tall()
  await page.fill('#answer', 'I would like to know more. '.repeat(17))
  assert.ok(start <= 120 && await tall() > start, `${start}`)
  // Dias 1 a 7: sem faixa de palavras, com a mesma disposição.
  await show('mensagem-inicio')
  const [got, field] = [(await page.locator('.passage').boundingBox())!, (await page.locator('#answer').boundingBox())!]
  assert.ok(got.x + got.width <= field.x)
  assert.equal(await page.locator('.count').count(), 0)
  await page.waitForSelector('text=Ver blocos prontos')
  await show('mensagem-pendente')
  assert.equal(await page.locator('.points li').count(), 3)
  await page.getByRole('button', { name: 'Continuar', exact: true }).waitFor()
  // Fora da mensagem, nada muda.
  await show('escrita')
  assert.equal(await page.locator('.count, .needs, .revise').count(), 0)
})

test('texto corrido: à vista na pergunta e na correção, sem perder a rolagem; na janela estreita, acima', async () => {
  for (const [w, h, beside] of [[1280, 800, true], [900, 620, false]] as const) {
    await show('texto-corrido', w, h)
    const [t, r] = [(await page.locator('.passage').boundingBox())!, (await page.locator('.reply').boundingBox())!]
    assert.ok(beside ? t.x + t.width <= r.x : t.y + t.height <= r.y, `${w}`)
    await page.locator('.passage').evaluate((e) => { e.scrollTop = 60 })
    const top = await page.locator('.passage').evaluate((e) => e.scrollTop)
    assert.ok(top > 0, `${w}: o texto precisa rolar`)
    await page.waitForTimeout(100)
    const kept = async () => assert.equal(await page.locator('.passage').evaluate((e) => e.scrollTop), top)
    await page.getByRole('radio').nth(1).check()
    await page.getByRole('button', { name: 'Verificar', exact: true }).click()
    await page.waitForSelector('.verdict')
    await kept()
    await page.evaluate(() => {
      const win = window as any, v = win.state.session
      win.override('nextItem', { ...v, revision: v.revision + 1, screen: { type: 'item', item: { ...v.screen.item, presentationId: 't3', instructionPt: 'Quem confere o nível do chamado?', position: { index: 3, total: 4 } } } })
    })
    await page.locator('main .btn.primary').click()
    await page.waitForSelector('text=Questão 3 de 4')
    await kept()
  }
})

test('gráficos de Evolução: já nascem na largura do lugar deles', async () => {
  await show('hoje-dia17', 640, 410)
  await page.evaluate(() => {
    const w = window as any
    w.widths = []
    w.which = '.chart:not(.spark) svg'
    // A mensagem enviada no quadro só chega depois da pintura.
    const frame = () => {
      const c = new MessageChannel()
      c.port1.onmessage = () => { const svg = document.querySelector(w.which); if (svg?.checkVisibility()) w.widths.push(svg.getAttribute('width')) }
      c.port2.postMessage(0)
      requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  })
  await page.getByRole('button', { name: 'Evolução' }).click()
  await details('Provas')
  const whole = async (chart: string) => {
    const real = await page.locator(chart).first().evaluate((e) => e.getBoundingClientRect().width)
    const widths = (await page.evaluate(() => (window as any).widths)).map(Number)
    assert.ok(widths.length > 0 && widths.every((n: number) => Math.abs(n - real) < 1), `${widths} e ${real}`)
  }
  await whole('.chart:not(.spark):has(svg)')
})

test('Notícias reais: desligadas até ligar, temas com pelo menos um marcado, e formatos em Ver detalhes', async () => {
  await show('preferencias-noticias')
  assert.equal(await page.locator('.pref:nth-child(3) .value').innerText(), 'Desligadas')
  assert.equal(await page.getByRole('checkbox', { name: 'Viagem' }).count(), 0)
  await page.getByRole('switch', { name: 'Buscar notícias novas' }).click()
  await page.getByRole('checkbox', { name: 'Viagem' }).click()
  await page.waitForSelector('.pref:nth-child(3) .value >> text=Tecnologia, IA, Curiosidades')
  assert.deepEqual(await calls('setNews'), [{ enabled: true, topics: ['tech', 'ai', 'travel', 'curiosities'] }, { enabled: true, topics: ['tech', 'ai', 'curiosities'] }])
  await page.getByRole('checkbox', { name: 'IA', exact: true }).click()
  await page.getByRole('checkbox', { name: 'Curiosidades' }).click()
  await page.waitForSelector('.pref:nth-child(3) .value >> text=/^Tecnologia$/')
  assert.ok(await page.getByRole('checkbox', { name: 'Tecnologia' }).isDisabled())
  await show('evolucao')
  await details('Como o treino se ajusta')
  await page.getByRole('row', { name: 'Traduzir 71% (17 de 24)' }).waitFor()
  await shot('evolucao-formatos-1280x800', true)
  await show('evolucao-vazia')
  assert.equal(await page.locator('text=Acerto depois de 7 dias').count(), 0)
})

test('medição de leitura: sem glossário, texto some e resposta em branco vai como nula', async () => {
  await show('medicao-leitura')
  await page.click('[data-w="3"]')
  assert.deepEqual(await calls('readingLookup'), [])
  await page.click('text=Terminei de ler')
  await page.waitForSelector('fieldset')
  assert.equal(await page.locator('.passage').count(), 0)
  assert.equal(await page.locator('fieldset').count(), 6)
  await page.click('fieldset >> nth=0 >> label >> nth=1')
  await page.waitForSelector('text=5 perguntas sem resposta')
  await page.click('text=Enviar respostas')
  await page.waitForSelector('text=Você acertou 4 de 6 perguntas.')
  assert.deepEqual((await calls('answerReading'))[0].answers.map((a: any) => a.option), [1, null, null, null, null, null])
})

test('Hoje só oferece a leitura extra depois do treino, e Evolução não promete vocabulário total', async () => {
  await show('hoje-dia17')
  await page.evaluate(() => { const w = window as any; w.state.today = { ...w.state.today, state: 'resume', extraReading: { minutes: 15, kind: 'daily', status: 'available' } }; w.emit({ type: 'today-changed' }) })
  await page.waitForTimeout(100)
  assert.equal(await page.locator('#extra-reading').count(), 0)
  await show('leitura-extra-oferta-sem-tempo')
  assert.equal(await page.locator('#extra-reading').count(), 0)
  assert.equal(await page.textContent('#extra-full'), 'Sem tempo para a leitura extra hoje. Ela usa só o que sobra de 110 minutos por dia.')
  await show('reteste')
  const block = (await page.textContent('.block:has(h3:text("Palavras e leitura extra"))'))!
  assert.match(block, /2 de 6.*3 de 6.*5 de 6/)
  assert.doesNotMatch(block, /%|vocabulário total/i)
  await show('preferencias')
  assert.match((await page.textContent('main'))!, /Browne.*Culligan.*Phillips.*CC BY-SA 4\.0/)
})

test('nota da prova se explica: de 100, régua igual para as duas, onde começou e a diferença, no claro e no escuro', async () => {
  const cases = [
    ['evolucao-4', [[33, null, 'Seu ponto de partida, no dia 1.'], [11, null, 'Seu ponto de partida, no dia 1.']]],
    ['evolucao-um-ponto', [[33, null, 'Seu ponto de partida, no dia 1.'], [null, null, 'Prova do dia 1, aguardando correção']]],
    ['evolucao-queda', [[33, 33, 'No dia 7, a mesma nota que no dia 1.'], [11, 95, 'No dia 7, 84 a menos que no dia 1.']]],
    ['evolucao', [[70, 33, 'No dia 14, 37 a mais que no dia 1.'], [29, 11, 'No dia 7, 18 a mais que no dia 1.']]],
    ['evolucao-90', [[81, 34, 'No dia 90, 47 a mais que no dia 1.'], [68, 14, 'No dia 90, 54 a mais que no dia 1.']]],
  ] as const
  try {
    for (const night of [false, true]) for (const [w, h] of [[900, 620], [1280, 800], [1920, 1080]] as const) for (const [name, wanted] of cases) {
      await page.evaluate((on) => localStorage[on ? 'setItem' : 'removeItem']('night', '1'), night)
      await show(name, w, h)
      await noSideScroll(`${name} ${w}`)
      const seen = await page.locator('.part.pair > section').evaluateAll((all) => all.map((s) => {
        const svg = s.querySelector('svg.ruler'), box = svg?.getBoundingClientRect(), lines = svg ? [...svg.querySelectorAll('line:not(.todo)')].map((l) => l.getBoundingClientRect()) : []
        const mark = svg?.querySelector('text')?.getBoundingClientRect(), pct = (x: number) => Math.round(((x - box!.left) / box!.width) * 100)
        return {
          big: s.querySelector('.score, .big')!.textContent, note: s.querySelector('.note')!.textContent, label: svg?.getAttribute('aria-label') ?? null, width: box?.width ?? 0,
          fill: box ? pct(lines[0]!.right) : null, start: lines[1] ? pct(lines[1].left + lines[1].width / 2) : null, inside: !mark || (mark.left >= box!.left - 1 && mark.right <= box!.right + 1), figures: getComputedStyle(s.querySelector('.score b, .big')!).fontVariantNumeric,
        }
      }))
      for (const [i, [now, start, note]] of wanted.entries()) {
        const s = seen[i]!, where = `${name} ${w} ${i}`
        assert.deepEqual([s.big, s.note, s.inside, s.figures], [now === null ? '—' : `${now} de 100`, note, true, 'proportional-nums'], where)
        assert.equal(s.label, now === null ? null : `${i ? 'Escrita' : 'Leitura'}: ${now} de 100. ${note}`, where)
        assert.ok(now === null ? s.fill === null : Math.abs(s.fill! - now) <= 1, `${where}: preenchida até ${s.fill}`)
        assert.ok(start === null ? s.start === null : Math.abs(s.start! - start) <= 1, `${where}: começou em ${s.start}`)
        if (now !== null && seen[0]!.width) assert.ok(Math.abs(s.width - seen[0]!.width) < 1, `${where}: mesma escala`)
      }
      if (/-(4|90|queda)$/.test(name) && (night || w === 1920)) await shot(`${name}-${night ? 'escuro-' : ''}${w}x${h}`)
    }
  } finally { await page.evaluate(() => localStorage.removeItem('night')) }
  await show('evolucao-90')
  assert.match((await page.textContent('main'))!, /402Já fixadas, de 996 vistas/)
  await show('evolucao-4')
  assert.match((await page.textContent('main'))!, /38Vistas até agora, nenhuma fixada ainda/)
  await show('evolucao-90')
  assert.doesNotMatch((await page.textContent('main'))!, /consolidada|apresentada/i)
})

test('avaliações: a linha para onde falta nota, o pendente fica vazado e o teclado mostra valor, data e amostra', async () => {
  const lines = (m: string) => page.locator(`.chart:not(.spark) .line.${m}`).count()
  await show('evolucao-90')
  // Escrita sem o dia 45: 1 a 30 e 60 a 90, sem ponte.
  assert.deepEqual([await lines('READ'), await lines('WRITE'), await page.locator('.chart:not(.spark) .point.WRITE').count()], [8, 6, 8])
  await show('evolucao')
  assert.deepEqual([await lines('READ'), await lines('WRITE'), await page.locator('.chart:not(.spark) .point.open').count()], [2, 1, 1])
  assert.equal(await page.locator('.chart text', { hasText: 'aguardando' }).count(), 1)
  // Questão perdida: a média não sai, então nada promete correção.
  await show('evolucao-sem-nota')
  assert.equal(await page.locator('.chart text', { hasText: 'sem nota' }).count(), 1)
  assert.match((await page.locator('.chart:not(.spark) svg').getAttribute('aria-label'))!, /Leitura: dia 1, 33; dia 7, sem nota/)
  await details('Provas')
  await page.locator('.chart:not(.spark) .point.open').hover({ force: true })
  assert.match(await page.innerText('.tip'), /Sem nota\s*5 de 6/)
  assert.doesNotMatch(await page.innerText('.chart:not(.spark):has(svg)'), /aguardando/i)
  assert.ok(await page.locator('.tip p').first().evaluate((e) => e.getBoundingClientRect().height < 30), 'dica em uma linha')
  await page.waitForTimeout(200)
  await shot('evolucao-sem-nota-1280x800')
  await show('evolucao-um-ponto')
  assert.deepEqual([await lines('READ'), await lines('WRITE')], [0, 0])
  await show('reteste')
  assert.equal(await lines('READ'), 2)
  await show('evolucao-90')
  await details('Provas')
  const chart = page.locator('.chart:not(.spark) svg')
  await page.keyboard.press('Tab')
  assert.ok(await chart.evaluate((e) => e === document.activeElement))
  const tip = () => page.innerText('.tip')
  assert.match(await tip(), /Dia 90, .* 2026[^]*81[^]*6 de 6[^]*68[^]*6 de 6/)
  await shot('evolucao-90-dica-1280x800')
  await page.keyboard.press('ArrowLeft')
  assert.match(await tip(), /Dia 75/)
  await page.keyboard.press('Home')
  assert.match(await tip(), /Dia 1,/)
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('.tip').count(), 0)
  // A dica nunca sai da coluna, e a tabela traz os mesmos números.
  for (const [w, h] of [[1280, 800], [900, 620], [640, 410]] as const) for (const name of ['evolucao-90', 'evolucao', 'evolucao-um-ponto', 'evolucao-sem-nota']) {
    await show(name, w, h)
    await details('Provas')
    const n = await page.locator('.chart:not(.spark) .point').count()
    for (let i = 0; i < n; i++) {
      await page.locator('.chart:not(.spark) .point').nth(i).hover({ force: true })
      assert.ok(await page.evaluate(() => { const t = document.querySelector('.tip')!.getBoundingClientRect(), c = document.querySelector('.chart')!.getBoundingClientRect(); return t.left >= c.left - 1 && t.right <= c.right + 1 }), `${name} ${w}: dica ${i}`)
    }
    assert.ok(await page.evaluate(() => { const c = document.querySelector('.chart')!.getBoundingClientRect(), t = [...document.querySelectorAll('.chart text')].map((e) => e.getBoundingClientRect()); return t.every((a, i) => a.left >= c.left - 1 && a.right <= c.right + 1 && t.slice(i + 1).every((b) => a.right <= b.left || b.right <= a.left || a.bottom <= b.top + 4 || b.bottom <= a.top + 4)) }), `${name} ${w}: nomes`)
  }
})

test('90 treinos: uma parada de Tab, setas entre os feitos, Enter abre o dia e o foco volta', async () => {
  await show('evolucao')
  assert.equal(await page.locator('.strip > *').count(), 90)
  assert.deepEqual([await page.locator('.strip > button').count(), await page.locator('.strip > .half').count(), await page.locator('.strip > button[tabindex="0"]').count()], [17, 1, 1])
  await page.locator('#day-s17').focus()
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('Home')
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.evaluate(() => document.activeElement!.id), 'day-s2')
  assert.match(await page.innerText('.tip'), /Dia 2[^]*2 mai/)
  await page.keyboard.press('Enter')
  await page.click('text=Voltar para Evolução')
  assert.equal(await page.evaluate(() => document.activeElement!.id), 'day-s2')
  await details('Todos os treinos')
  await page.click('#list-s5')
  await page.click('text=Voltar para Evolução')
  assert.equal(await page.evaluate(() => document.activeElement!.id), 'list-s5')
  assert.ok(await page.locator('#list-s5').isVisible())
})

test('Evolução no dia 17: quatro blocos em até três janelas, o caminho inteiro na primeira, e nada perdido nos detalhes', async () => {
  for (const [w, h, plot] of [[1280, 800, 240], [900, 620, 200]] as const) {
    await show('evolucao', w, h)
    assert.deepEqual(await page.locator('main :is(h2, h3):visible').allInnerTexts(), ['Leitura', 'Escrita', 'Suas palavras', 'Antes e agora'])
    assert.ok(await page.evaluate(() => document.documentElement.scrollHeight) <= 1800)
    const strip = (await page.locator('.strip').boundingBox())!
    assert.ok(strip.y + strip.height <= h, `${w}: o caminho termina em ${strip.y + strip.height}`)
    await details('Provas')
    await page.locator('.more summary', { hasText: 'Provas' }).evaluate((e) => e.scrollIntoView())
    const m = await page.evaluate(() => { const g = [...document.querySelectorAll('.chart .grid')].map((e) => e.getBoundingClientRect().top); return { plot: Math.max(...g) - Math.min(...g), bottom: Math.max(...g) } })
    assert.equal(Math.round(m.plot), plot)
    assert.ok(m.bottom <= h, `${w}: gráfico termina em ${m.bottom}`)
  }
  assert.equal(await page.locator('h3:text("Análise da semana")').count(), 0)
  assert.match(await page.innerText('main'), /17 de 90 treinos\s+23h04 em 20 dias corridos\s+Correções pendentes: 2 aguardando, 1 em revisão/)
  const text = (await page.textContent('main'))!
  for (const t of ['Transferência', 'Retenção observada', 'Habilidades independentes', '248 palavras', 'Notas de cada avaliação', 'Todos os treinos', 'Velocidade com compreensão', 'Já fixada: certa em 2 dias, com 7 ou mais entre eles.']) assert.ok(text.includes(t), t)
  await show('evolucao-90')
  await details('Provas', 'Habilidades e palavras')
  assert.deepEqual(await page.locator('.groups:not(.week) > div').evaluateAll((all) => all.map((g) => g.querySelectorAll(':scope > ul > li').length)), [3, 1, 1])
  await page.click('text=Mais 3')
  await page.getByText('Descrever um problema').waitFor()
  assert.deepEqual(await page.getByRole('columnheader', { name: /^Dia \d/ }).allInnerTexts(), ['Dia 90'])
  await page.click('text=Dias anteriores')
  await page.getByRole('columnheader', { name: 'Dia 60' }).waitFor()
  await page.getByRole('button', { name: 'Exportar relatório' }).click()
  await page.waitForSelector('text=Arquivo salvo em')
})

test('AC50 com menos de 5 respostas, a prática mostra só a fração', async () => {
  await show('evolucao-um-ponto')
  const rows = await page.locator('.practice dd p').evaluateAll((all) => all.map((p) => [p.lastElementChild!.textContent!, !!p.querySelector('.track')] as const))
  assert.ok(rows.some(([t]) => t === '1 de 4') && rows.some(([t]) => t === '50% (3 de 6)'))
  for (const [text, bar] of rows) assert.equal(bar, text.includes('%'), text)
})

test('fuso horário: busca sem acento, setas, Enter e Esc; escolher já salva', async () => {
  await show('preferencias-aberta-perfil')
  const field = page.getByRole('combobox', { name: 'Fuso horário' })
  await field.focus()
  await page.keyboard.press('ArrowDown')
  await page.waitForSelector('[role=option][aria-selected=true]')
  assert.equal(await field.getAttribute('aria-expanded'), 'true')
  await page.waitForTimeout(300)
  assert.ok(await page.getByRole('option', { selected: true }).evaluate((e) => { const q = e.getBoundingClientRect(); return e.contains(document.elementFromPoint(q.left + 20, q.top + 20)) }), 'a lista não pode ser recortada pela linha')
  await page.keyboard.type('são pau')
  assert.equal(await page.getByRole('option').count(), 1)
  await page.keyboard.press('Escape')
  assert.equal(await field.inputValue(), 'America/Sao Paulo')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.type('zzz')
  await page.waitForSelector('text=Nenhum fuso encontrado.')
  await field.fill('lisb')
  assert.equal(await page.locator(`#${await field.getAttribute('aria-activedescendant')}`).innerText().then((t) => t.split('\n')[0]), 'Europe/Lisbon')
  assert.equal((await calls('updateSettings')).length, 0)
  await page.keyboard.press('Enter')
  await page.waitForSelector('text=Salvo')
  assert.equal(await field.inputValue(), 'Europe/Lisbon')
  assert.deepEqual(await calls('updateSettings'), [{ timezone: 'Europe/Lisbon' }])
})

test('Perfil salva ao sair do campo, sem mover nada; vazio volta e falha mantém o texto', async () => {
  await show('preferencias-aberta-perfil')
  const name = page.getByLabel('Nome'), place = () => page.evaluate(() => [...document.querySelectorAll('.form input')].map((e) => e.getBoundingClientRect().top))
  const before = await place()
  await name.fill('Ana')
  await page.keyboard.press('Tab')
  await page.waitForSelector('text=Salvo')
  assert.deepEqual(await place(), before)
  assert.deepEqual(await calls('updateSettings'), [{ name: 'Ana' }])
  assert.equal(await page.locator('.pref:nth-child(4) .value').innerText(), 'Ana')
  await name.fill(' ')
  await page.keyboard.press('Tab')
  assert.equal(await name.inputValue(), 'Ana')
  await page.evaluate(() => (window as any).override('updateSettings', { ok: false, errorCode: 'STORAGE_FAILED', retryable: true, message: 'Não foi possível gravar.' }))
  await name.fill('Bia')
  await page.keyboard.press('Tab')
  await page.waitForSelector('text=Não foi possível gravar.')
  assert.equal(await name.inputValue(), 'Bia')
  await name.focus()
  await page.keyboard.press('Tab')
  assert.equal((await calls('updateSettings')).length, 3)
})

test('Preferências: seis linhas sem rolagem nem parágrafo, uma aberta por vez, tudo pelo teclado', async () => {
  for (const [w, h] of [[900, 620], [1024, 700], [1280, 800], [1440, 900]] as const) for (const name of ['preferencias', 'preferencias-conectado', 'preferencias-limite', 'preferencias-sem-claude']) {
    await show(name, w, h)
    assert.ok(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight), `${name} ${w}`)
    assert.deepEqual(await page.locator('main h2:visible').allInnerTexts(), ['Conta Claude', 'Professor', 'Notícias reais', 'Perfil', 'Backup', 'Avançado'])
    assert.equal(await page.locator('main p:visible, main small:visible').count(), 0)
    // As setas, os interruptores e os valores ficam nas mesmas duas colunas.
    assert.equal(new Set(await page.locator('.pref summary > .icon').evaluateAll((all) => all.map((e) => Math.round(e.getBoundingClientRect().right)))).size, 1)
    assert.equal(new Set(await page.locator('summary > .value, details + .aside > :last-child').evaluateAll((all) => all.map((e) => Math.round(e.getBoundingClientRect().right)))).size, 1)
    // A linha que não abre leva o controle até a borda.
    for (const gap of await page.locator('.still + .aside > :last-child').evaluateAll((all) => all.map((e) => e.closest('.pref')!.getBoundingClientRect().right - e.getBoundingClientRect().right))) assert.ok(Math.abs(gap) <= 1)
  }
  // Zoom de 200%: rótulo, estado e ação não se sobrepõem.
  for (const name of ['preferencias', 'preferencias-limite', 'preferencias-sem-claude']) {
    await show(name, 450, 310)
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.pref')].filter((row) => {
      const all = [...row.querySelectorAll('h2, summary > .value, .aside > *')].map((e) => e.getBoundingClientRect())
      return all.some((a, i) => all.slice(i + 1).some((b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom))
    }).map((e) => e.textContent)), [], name)
  }
  for (const n of ['conta', 'professor', 'perfil', 'backup', 'avancado']) {
    await show(`preferencias-aberta-${n}`, 900, 620)
    assert.equal(await page.locator('.pref details[open]').count(), 1)
  }
  await show('preferencias-conectado')
  for (const [i, name] of ['Conta Claude', 'Notícias reais', 'Perfil', 'Backup', 'Avançado'].entries()) {
    await page.locator('summary').nth(i).focus()
    await page.keyboard.press('Enter')
    await page.waitForTimeout(300)
    assert.equal(await page.locator('.pref details[open] h2').first().innerText(), name)
    assert.equal(await page.locator('.pref details[open]').count(), 1)
  }
  for (const t of ['Sonnet 5.6 · Médio', 'Falhas hoje', 'Pasta', 'Espaço usado', 'CC BY-SA 4.0', 'Versão']) assert.ok(await page.getByText(t).isVisible(), t)
  for (const t of ['Verificar conexão', 'Testar com um envio', 'Selecionar executável', 'Exportar registro do piloto', 'Copiar diagnóstico técnico', 'Começar nova jornada']) assert.ok(await page.getByRole('button', { name: t }).isVisible(), t)
  const compare = page.getByRole('switch', { name: 'Comparar formatos de treino' })
  await compare.press('Space')
  assert.deepEqual(await calls('setAdaptiveEnabled'), [{ value: false, revision: 1 }])
  // Os controles desta seção aceitam uma gravação por vez.
  await page.waitForFunction((el) => !(el as HTMLInputElement).disabled, await compare.elementHandle())
  await page.waitForTimeout(300)
  await page.getByLabel('Limite diário de envios').fill('30')
  await page.keyboard.press('Enter')
  assert.deepEqual(await calls('updateSettings'), [{ dailyLimit: 30 }])
  await page.getByLabel('Limite diário de envios').fill('9999')
  await page.keyboard.press('Tab')
  assert.equal(await page.getByLabel('Limite diário de envios').inputValue(), '30')
})

test('Avançado: linhas simples com a mesma altura, respiro na nota e no campo e perfil novo já ligado, sem aviso', async () => {
  await show('preferencias-perfil-novo')
  assert.equal(await page.locator('text=Falta uma escolha').count(), 0)
  assert.ok(await page.getByRole('switch', { name: 'Comparar formatos de treino' }).isChecked())
  await page.waitForTimeout(300)
  const rows = await page.locator('.body .facts > div, .body > .last').evaluateAll((all) => all.map((e) => Math.round(e.getBoundingClientRect().height)))
  assert.deepEqual([...new Set(rows)], [61])
  // A linha com nota tem dois textos: o respiro até a divisória é o que importa, não a altura.
  const gap = await page.locator('.pref:last-child .body > .switch').evaluate((e) => e.getBoundingClientRect().bottom - e.querySelector('small')!.getBoundingClientRect().bottom)
  assert.ok(gap >= 12, `respiro ${gap}`)
  const [above, below] = await page.locator('#limit').evaluate((e) => { const a = e.getBoundingClientRect(), b = e.closest('.facts > div')!.getBoundingClientRect(); return [a.top - b.top, b.bottom - a.bottom] })
  assert.ok(above! >= 8 && below! >= 8, `${above} ${below}`)
})

test('Backup automático que falhou aparece na linha, com a ação ao lado e o resultado visível', async () => {
  await show('preferencias-backup-falhou', 900, 620)
  assert.match(await page.locator('.pref:nth-child(5)').innerText(), /Último backup automático falhou/)
  await page.getByRole('button', { name: 'Exportar backup' }).click()
  await page.waitForSelector('text=Arquivo salvo em')
  assert.equal((await calls('exportBackup')).length, 1)
})

test('Preferências: escolha pendente aparece antes de comparar, e o link da conta abre a linha certa', async () => {
  await show('preferencias-escolha')
  assert.equal(await page.locator('.pref:last-child .value').innerText(), 'Falta uma escolha')
  assert.equal(await page.getByRole('switch', { name: 'Comparar formatos de treino' }).count(), 0)
  assert.equal((await calls('setAdaptiveEnabled')).length, 0)
  await page.click('text=Manter o treino padrão')
  await page.waitForSelector('text=Falta uma escolha', { state: 'detached' })
  assert.deepEqual(await calls('setAdaptiveEnabled'), [{ value: false, revision: 1 }])
  await show('preferencias-ia')
  assert.equal(await page.evaluate(() => document.activeElement!.textContent), 'Conta ClaudeModo local')
  assert.ok(await page.getByRole('button', { name: 'Usar minha conta Claude' }).isVisible())
})

test('prévia e dados sintéticos ficam fora do build de produção', () => {
  const html = readFileSync(join(root, 'src/renderer/index.html'), 'utf8') + readFileSync(join(root, 'src/renderer/main.tsx'), 'utf8') + readFileSync(join(root, 'vite.config.ts'), 'utf8')
  assert.doesNotMatch(html, /preview|fixtures/)
})

test('jogo do robô: ele faz o que foi escrito, explica o que faltou e a fase termina na tela', async () => {
  await show('jogo-robo')
  await shot('jogo-robo')
  const order = async (text: string) => { await page.fill('#order', text); await page.keyboard.press('Enter'); await page.waitForFunction(() => !document.querySelector<HTMLInputElement>('#order')?.readOnly && document.querySelector('.said')!.textContent) }
  await order('open chest')
  assert.equal(await page.innerText('.said'), 'Falta “the” antes de “chest”.')
  await order('Open the chest.')
  assert.equal(await page.innerText('.said'), 'Feito. Ainda falta alguma coisa.')
  await order('put the book in')
  assert.equal(await page.innerText('.said'), 'Pôr onde? Diga o lugar, mesmo que já tenha escrito: “in the chest”.')
  await shot('jogo-robo-lugar')
  await order('put the book in the chest. close the chest')
  assert.equal(await page.innerText('.said'), 'Missão cumprida.')
  await shot('jogo-robo-certo')
  await page.keyboard.press('Enter')
  await page.waitForSelector('text=2 de 2')
  await order('Take the key.')
  await shot('jogo-robo-2')
  for (let i = 0; i < 3; i++) await order('take cup')
  await page.click('text=Ver uma resposta')
  for (const x of ['Open the chest.', 'Put the key on the floor.', 'Put the cup on the counter.']) await order(x)
  await page.click('text=Continuar')
  const [end] = await calls('endGame')
  assert.deepEqual([end.gameId, end.solved, end.skipped, end.misses], ['g1', 2, false, 6])
})

test('jogo do café: a bandeja errada diz o que falta, e a certa passa ao próximo cliente', async () => {
  const { orders } = makeCafe('foto', 12)
  await show('jogo-cafe')
  await shot('jogo-cafe')
  assert.ok(await page.evaluate(() => document.querySelector('main')!.scrollHeight <= document.querySelector('main')!.clientHeight && document.documentElement.scrollHeight <= innerHeight), 'o café cabe na janela')
  await page.locator('.menu button').nth(11).click()
  await page.click('text=Entregar')
  assert.notEqual(await page.innerText('.said'), '')
  await page.locator('.cafe button').first().click()
  assert.equal(await page.locator('.cafe button').count(), 0)
  const ids = ['black-coffee', 'milk-coffee', 'tea', 'iced-tea', 'orange-juice', 'water', 'chocolate-cake', 'lemon-cake', 'cheese-sandwich', 'ham-sandwich', 'cookie', 'apple']
  for (const [n, o] of orders.entries()) {
    for (const [id, k] of Object.entries(o.tray)) for (let i = 0; i < k!; i++) await page.locator('.menu button').nth(ids.indexOf(id)).click()
    if (!n) await shot('jogo-cafe-bandeja')
    await page.click('text=Entregar')
    assert.equal(await page.innerText('.said'), 'Pedido certo.')
    await page.click('text=Continuar')
  }
  const [end] = await calls('endGame')
  assert.deepEqual([end.solved, end.misses, end.skipped], [4, 1, false])
})

test('jogo do detetive: a escolha errada mostra a pista que não bate, e dá para pular', async () => {
  const { cases } = makeDetective('foto', 24)
  await show('jogo-detetive')
  await shot('jogo-detetive')
  const [c] = cases, people = page.locator('.rua button'), right = c!.scene.indexOf(c!.answer)
  await people.nth(right ? 0 : 1).click()
  assert.match(await page.innerText('.said'), /^Não bate com “.+\.”$/)
  await people.nth(right).click()
  await shot('jogo-detetive-certo')
  await page.click('text=Continuar')
  await page.waitForSelector('text=2 de 3')
  await page.click('text=Pular o jogo')
  const [end] = await calls('endGame')
  assert.deepEqual([end.solved, end.misses, end.skipped], [1, 1, true])
})

test('jogos: cabem sem rolagem lateral na janela mínima e à noite', async () => {
  for (const name of ['jogo-robo', 'jogo-cafe', 'jogo-detetive']) { await show(name, 900, 620); await noSideScroll(name); await shot(`${name}-900x620`, true) }
  await show('jogo-detetive')
  const color = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  const day = await color()
  await page.evaluate(() => document.documentElement.classList.add('night'))
  assert.notEqual(await color(), day)
  await shot('jogo-detetive-noite')
  await page.evaluate(() => document.documentElement.classList.remove('night'))
})

test('dúvida na correção: o termo vem explicado, a pergunta e a resposta ficam na tela, e a falha devolve a pergunta', async () => {
  await show('correcao-artigo')
  assert.match(await page.locator('.glosses').innerText(), /artigo.+a ou an \(um, uma\)/)
  await page.getByRole('button', { name: 'Tirar uma dúvida' }).click()
  const field = page.getByLabel('Sua dúvida, em português')
  assert.ok(await field.evaluate((e) => e === document.activeElement))
  await page.keyboard.press('Enter')
  assert.equal((await calls('askDoubt')).length, 0, 'vazio não envia')
  await field.fill('Mas o que é artigo?')
  await page.keyboard.press('Enter')
  await page.getByText('Artigo é a palavrinha').waitFor()
  assert.equal(await field.inputValue(), '')
  await shot('duvida-1280x800')
  await field.fill('passou do limite?')
  await page.getByRole('button', { name: 'Perguntar' }).click()
  await page.getByText('O restante do limite').waitFor()
  assert.equal(await field.inputValue(), 'passou do limite?')
  assert.equal((await calls('askDoubt'))[1].history.length, 1)
  await page.getByRole('button', { name: 'Reescrever' }).click()
  await page.locator('.talk').waitFor({ state: 'detached' })
  await show('correcao-artigo', 900, 620)
  await page.getByRole('button', { name: 'Tirar uma dúvida' }).click()
  await noSideScroll('duvida')
  await shot('duvida-900x620', true)
})

test('responder falando: só nas respostas em português, abre o ditado com o campo em foco, e o texto ditado não conta como colado', async () => {
  await show('escrita')
  assert.equal(await page.locator('.dictate').count(), 0)
  for (const [w, h] of [[900, 620], [1280, 800]] as const) {
    await page.setViewportSize({ width: w, height: h })
    await show('leitura')
    const [label, speak] = await Promise.all(['.field-head label', '.dictate'].map((q) => page.locator(q).boundingBox()))
    assert.ok(label!.x + label!.width < speak!.x, 'rótulo e botão lado a lado')
    assert.ok(Math.abs(label!.y + label!.height / 2 - speak!.y - speak!.height / 2) <= 1, 'rótulo e botão na mesma linha')
    await noSideScroll(`fala ${w}`)
    await shot(`fala-${w}x${h}`)
  }
  await page.click('text=Responder falando')
  assert.equal((await calls('dictate')).length, 1)
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'answer')
  await page.keyboard.insertText('Ela ligou porque a reunião mudou de horário.')
  assert.equal(await page.inputValue('#answer'), 'Ela ligou porque a reunião mudou de horário.')
  assert.equal(await page.locator('text=Você colou texto').count(), 0)
})

test('atualizar: botão e avisos em três larguras, claro e noite', async () => {
  await show('hoje-dia17')
  for (const night of [false, true]) {
    await page.evaluate((on) => (on ? localStorage.setItem('night', '1') : localStorage.removeItem('night')), night)
    for (const name of ['hoje-atualizar', 'hoje-atualizado', 'hoje-nao-atualizou', 'hoje-final-atualizar', 'preferencias-atualizar']) {
      for (const [w, h] of [[1280, 800], [900, 620], [450, 800]] as const) {
        await show(name, w, h)
        await noSideScroll(`${name} ${w}`)
        await shot(`atualizar-${name}-${w}${night ? '-noite' : ''}`, true)
      }
    }
  }
  await page.evaluate(() => localStorage.removeItem('night'))
  await show('hoje-atualizar')
  await page.getByRole('button', { name: 'Atualizar para a versão 2.7.2' }).focus()
  await page.keyboard.press('Enter')
  assert.equal((await calls('applyUpdate')).length, 1)
})

test('correção: na folha só a resposta; veredito e conselhos ficam fora, em três larguras, claro e noite', async () => {
  const cases = ['erro', 'acerto', 'acerto-ajuste', 'correcao-artigo', 'mensagem-correcao', 'mensagem-pendente', 'correcao-prova', 'texto-corrido-correcao', 'correcao-uma-palavra']
  await show('hoje-dia17')
  for (const night of [false, true]) {
    await page.evaluate((on) => (on ? localStorage.setItem('night', '1') : localStorage.removeItem('night')), night)
    for (const name of cases) {
      for (const [w, h] of [[1280, 800], [900, 620], [450, 800]] as const) {
        await show(name, w, h)
        await noSideScroll(`${name} ${w}`)
        const got = await page.evaluate(() => {
          const sheet = document.querySelector<HTMLElement>('div.ruled')!, note = document.querySelector('.reply-note.verdict')!
          const box = sheet.getBoundingClientRect(), n = note.getBoundingClientRect()
          return {
            answer: !!sheet.querySelector('.answer'), inside: sheet.querySelectorAll('h1, li, .reply-note, .glosses').length, outside: !note.closest('.ruled') && !!note.querySelector('h1'),
            // Sem as duas bordas, a altura é um número inteiro de linhas.
            rest: (box.height - 2) % 36, left: n.left - box.left, gap: n.top - box.bottom,
            after: document.querySelector('.correction .actions')!.getBoundingClientRect().top - n.bottom,
          }
        })
        assert.deepEqual({ ...got, gap: got.gap >= 12, after: got.after >= 16 }, { answer: true, inside: 0, outside: true, rest: 0, left: 0, gap: true, after: true }, `${name} ${w} ${JSON.stringify(got)}`)
        await shot(`${name}-${w}${night ? '-noite' : ''}`, true)
      }
    }
  }
  await page.evaluate(() => localStorage.removeItem('night'))
})

test('questão: o pedido é a primeira coisa, sem rótulo nem “Problema com a questão”, e a folha fecha em linha inteira', async () => {
  const cases = ['escrita', 'leitura', 'mensagem', 'situacao', 'prova', 'exposicao']
  await show('hoje-dia17')
  for (const night of [false, true]) {
    await page.evaluate((on) => (on ? localStorage.setItem('night', '1') : localStorage.removeItem('night')), night)
    for (const name of cases) {
      for (const [w, h] of [[1280, 800], [900, 620], [450, 800]] as const) {
        await show(name, w, h)
        await noSideScroll(`${name} ${w}`)
        const got = await page.evaluate(() => {
          const task = document.querySelector('main .task')!
          const above = [...task.children].slice(0, [...task.children].indexOf(task.querySelector('h1')!))
          const sheets = [...document.querySelectorAll<HTMLElement>('textarea.ruled, input.ruled')]
          return { above: above.filter((e) => e.getBoundingClientRect().width > 1).map((e) => e.textContent), rest: sheets.map((e) => (e.getBoundingClientRect().height - 2) % 36) }
        })
        assert.deepEqual(got.above, name === 'prova' ? [got.above[0]!] : [], `${name} ${w}`)
        if (name === 'prova') assert.match(got.above[0]!, /Prova sem ajuda\. A correção aparece no fim\./)
        assert.ok(got.rest.every((r) => r === 0), `${name} ${w}: ${got.rest}`)
        assert.equal(await page.getByRole('button', { name: 'Problema com a questão' }).count(), 0)
        await shot(`questao-${name}-${w}${night ? '-noite' : ''}`, true)
      }
    }
  }
  await page.evaluate(() => localStorage.removeItem('night'))
})
