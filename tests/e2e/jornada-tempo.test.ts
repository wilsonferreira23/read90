// Intervalos e tempo ausente no app real. O engine semeia o estado com relógio falso; a janela, a tela e o relógio daqui são de verdade.
import assert from 'node:assert/strict'
import test from 'node:test'
import { breakPoints } from '../../src/domain/budget.ts'
import { rig } from '../fixtures/app.ts'
import { begin, day, tomorrow } from '../fixtures/student.ts'
import { button, emit, enter, lapse, open, pause, plant, profile, shot, walk } from './apoio.ts'
import type { Profile } from './apoio.ts'

type Row = { activeMs: number; breakMs: number; breaksTaken: number; status: string; presentations: number; segments: number }
const session = (p: Profile) => p.query<Row>(`SELECT s.activeMs, s.breakMs, s.breaksTaken, s.status, (SELECT count(*) FROM presentations WHERE sessionId=s.id) presentations,
  (SELECT sum(activeMs) FROM activity_segments WHERE sessionId=s.id) segments FROM sessions s ORDER BY s.startedAt DESC LIMIT 1`)[0]!

/** Treino intensivo com uma questão aberta e o tempo ativo logo depois do ponto de pausa. */
async function beforeBreak(p: Profile, index: 0 | 1): Promise<string> {
  const r = rig()
  for (let i = 0; i < 3; i++) { await day(r.app, r.clock); tomorrow(r.clock) }
  const v = await lapse(r, begin(r.app), breakPoints('intensive')[index]!)
  assert.equal(v.track, 'intensive')
  return plant(p, r)
}

for (const index of [0, 1] as const) {
  test(`AC08 ${index + 1}º intervalo do treino intensivo: entra depois da resposta, fica fora do tempo ativo e só termina por ação do aluno`, { timeout: 100_000 }, async t => {
    const p = profile()
    const now = await beforeBreak(p, index)
    const { page } = await open(t, p.env(now))
    // READ90_TEST desloca só o relógio do processo principal; a contagem na tela usa o da página.
    await page.clock.setSystemTime(now)
    await enter(page)
    assert.equal(await walk(page, p, { until: s => s === 'break', steps: 12 }), 'break')
    await shot(page, `intervalo-${index + 1}`)
    const before = session(p)
    assert.equal(before.breaksTaken, index + 1)
    assert.equal(before.status, 'BREAK')
    await page.getByText('Pausa de 5 minutos, fora do tempo de treino.').waitFor()
    // Passa por um checkpoint inteiro sem que o intervalo vire treino nem termine sozinho.
    await pause(6500)
    await page.getByRole('timer').filter({ hasText: /^0:0[5-9]$/ }).waitFor()
    await button(page, 'Retomar').waitFor()
    assert.equal(await page.getByText('Levante, beba água e ande um pouco.').count(), index === 0 ? 1 : 0)
    if (index === 1) {
      // Sem som no teste, mas com o arquivo real, pelo esquema e pela política do app.
      const heard = () => page.locator('audio').evaluate((a: HTMLAudioElement) => ({ paused: a.paused, at: a.currentTime, length: a.duration }))
      assert.deepEqual([(await heard()).paused, (await heard()).at], [true, 0], 'nada toca sem clique')
      await page.locator('audio').evaluate((a: HTMLAudioElement) => { a.muted = true })
      await button(page, 'Ouvir meditação').click()
      await button(page, 'Pausar meditação').waitFor()
      await page.waitForFunction(() => document.querySelector('audio')!.currentTime > 0.5)
      const now = await heard()
      assert.ok(!now.paused && now.length > 150, JSON.stringify(now))
      await button(page, 'Pausar meditação').click()
      await button(page, 'Ouvir meditação').waitFor()
      assert.equal((await heard()).paused, true)
    }
    assert.deepEqual({ ...session(p), breakMs: 0 }, { ...before, breakMs: 0 })
    await button(page, 'Retomar').click()
    await page.getByRole('heading', { name: 'Intervalo' }).waitFor({ state: 'detached' })
    const after = session(p)
    assert.equal(after.status, 'ACTIVE')
    assert.ok(after.activeMs - before.activeMs < 2000, `${before.activeMs} → ${after.activeMs}`)
    assert.ok(after.breakMs - before.breakMs >= 6000, `${before.breakMs} → ${after.breakMs}`)
  })
}

test('AC07 janela sem foco, minimizada e Mac em repouso: o tempo ausente não conta, o rascunho fica e nenhum item entra', { timeout: 100_000 }, async t => {
  const p = profile()
  const { app, page } = await open(t, p.env())
  await button(page, /Começar diagnóstico/).click()
  await walk(page, p, { reply: () => 'unknown', until: async s => s === 'item' && await page.getByRole('textbox').isVisible() })
  await page.getByRole('textbox').fill('meia frase')
  await page.getByText('Rascunho salvo').waitFor()
  const power = (name: string) => app.evaluate(({ powerMonitor }, event) => { powerMonitor.emit(event) }, name)

  for (const [out, back] of [['blur', 'focus'], ['minimize', 'restore']] as const) {
    await emit(app, 'focus')
    await pause(300)
    await emit(app, out)
    const left = session(p)
    await pause(11_000)
    const away = session(p)
    assert.equal(away.activeMs, left.activeMs, `${out}: ausência contou como treino`)
    assert.equal(away.presentations, left.presentations)
    await emit(app, back)
    await pause(5500)
    const here = session(p)
    assert.equal(here.status, 'ACTIVE')
    assert.ok(here.activeMs > away.activeMs, `${back}: voltar retoma a contagem`)
    assert.ok(here.activeMs - away.activeMs < 7000, `${back}: a ausência entrou depois da volta`)
  }

  // Texto digitado menos de 400 ms antes do repouso ainda precisa chegar ao banco.
  await page.getByRole('textbox').fill('meia frase e mais um pouco')
  await power('suspend')
  await button(page, 'Retomar').waitFor()
  await page.getByText('O Mac entrou em repouso. Esse tempo não conta como treino.').waitFor()
  await shot(page, 'pausa-por-repouso')
  const asleep = session(p)
  await pause(6000)
  await power('resume')
  await pause(300)
  assert.equal(session(p).status, 'PAUSED', 'voltar do repouso não retoma sozinho')
  assert.deepEqual(session(p), asleep)
  await button(page, 'Retomar').click()
  await page.getByRole('textbox').waitFor()
  assert.equal(await page.getByRole('textbox').inputValue(), 'meia frase e mais um pouco')
  const back = session(p)
  assert.equal(back.presentations, asleep.presentations)
  assert.equal(back.segments, back.activeMs)
})
