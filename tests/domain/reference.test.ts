import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import * as ref from '../../referencia/motor.ts'
import * as refAdapt from '../../referencia/adaptacao.ts'
import * as app from '../../src/domain/adaptive.ts'
import { finish } from '../../src/domain/budget.ts'
import { mastery } from '../../src/domain/mastery.ts'
import type { MasteryEvidence } from '../../src/domain/mastery.ts'
import { delayedYield, summarize } from '../../src/domain/metrics.ts'
import { choose, diagnose } from '../../src/domain/select.ts'
import type { Candidate } from '../../src/domain/select.ts'
import { seeded } from './random.ts'

const root = fileURLToPath(new URL('../../', import.meta.url))
function original(script: string): string {
  return execFileSync(process.execPath, ['--import', './tests/domain/use-app-domain.ts', `referencia/${script}`], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
}
const outcomes = ['pass', 'miss', 'assisted', 'pending', 'invalid'] as const
const modes = ['READ', 'WRITE'] as const
const attempt = (fn: () => unknown) => { try { return fn() } catch (e) { return `erro: ${(e as Error).message}` } }

test('AC76 todos os casos de verificar.mjs passam no domínio do aplicativo', () => {
  assert.match(original('verificar.mjs'), /verificações de regras OK/)
})
test('AC76 AC66 AC67 AC69 AC70 todos os casos de testar-adaptacao.mjs passam no domínio do aplicativo', () => {
  assert.match(original('testar-adaptacao.mjs'), /98 verificações de adaptação aprovadas/)
})
test('AC76 cinco trajetórias do controlador no domínio reproduzem qa/simulacoes-politica.json', () => {
  const got = JSON.parse(original('simular-politica.mjs'))
  assert.deepEqual(got, JSON.parse(readFileSync(root + 'qa/simulacoes-politica.json', 'utf8')))
  assert.equal(got.cenarios.length, 5)
})

test('AC76 diferencial com semente: motor de referência e domínio dão o mesmo resultado', () => {
  const r = seeded(20261228)
  for (let i = 0; i < 4000; i++) {
    const track = r.pick(['maintenance', 'normal', 'intensive', 'exam'] as const)
    const s = { track, active: r.int(120), budget: r.int(125) - 3, read: r.bool(), write: r.bool(), examDone: r.bool(), covered: r.bool(), fatigueConfirmed: r.bool() }
    assert.deepEqual(attempt(() => finish(s)), attempt(() => ref.finish(s)))

    const slots = ['review', 'transfer', 'repair', 'core', 'new'] as const
    const items = r.list(r.int(12), (n): Candidate => ({
      id: 'i' + n, source: r.pick(['practice', 'practice', 'practice', 'assessment', 'holdout'] as const), slot: r.pick(slots), mode: r.pick(modes), ready: r.bool(0.8), seconds: r.int(5) * 30,
      due: r.int(4), lastSeen: r.int(3), misses: r.int(3), family: 'f' + r.int(3), skill: 's' + r.int(3),
    }))
    const c = { now: r.int(4), left: r.int(5) * 30, mode: r.pick(modes), slot: r.pick(slots), previous: 'f' + r.int(4), focus: 's' + r.int(3) }
    assert.deepEqual(choose(items, c), ref.choose(items, c))

    const evidence = r.list(r.int(14), (n): MasteryEvidence => ({
      key: 'k' + r.int(12), skill: 's' + r.int(2), mode: r.pick(modes), family: 'f' + r.int(4), time: r.int(80) * 21_600_000, state: r.pick([...outcomes, 'pass', 'pass', 'pass'] as const),
      primary: r.bool(0.85), guided: r.bool(0.15), revision: n, selectionOnly: r.bool(0.2),
    }))
    assert.equal(mastery(evidence, 's0', 'WRITE'), ref.retained(evidence, 's0', 'WRITE'))

    const tri = () => r.pick([true, false, null])
    const probe = { error: r.pick(['auxiliary', 'meaning', 'time', 'other'] as const), count: r.int(4), recognized: tri(), controlled: tri(), newContext: tri() }
    assert.equal(diagnose(probe), ref.diagnose(probe))

    const list = r.list(r.int(12), () => r.pick(outcomes))
    assert.deepEqual(summarize(list), ref.summarize(list))
    const pairs = r.list(r.int(25), () => ({ id: 'p' + r.int(22), initial: r.pick(['miss', 'assisted', 'miss', 'pass'] as const), after: r.pick([...outcomes, 'pass', 'pass', 'miss', null] as const), days: 6 + r.int(10), sameFamily: r.bool(0.05), minutes: r.int(9) }))
    assert.deepEqual(delayedYield(pairs), ref.delayedYield(pairs))
  }
})

test('AC76 diferencial com semente: camada adaptativa de referência e domínio dão o mesmo resultado', () => {
  const r = seeded(76)
  const { DAY } = refAdapt
  const promoted = { yes: 0, no: 0 }
  for (let i = 0; i < 600; i++) {
    const rows = r.list(r.int(90), (n): refAdapt.Observation => ({
      id: 'o' + (r.bool(0.05) ? r.int(20) : n), revision: 1 + r.int(2), mode: r.pick(modes), skill: 's' + r.int(2), at: r.int(60) * DAY, outcome: r.pick([...outcomes, 'pass', 'miss'] as const), eligible: r.bool(0.9),
      ...(r.bool(0.9) ? { predictedRecall: r.next() } : {}),
    }))
    assert.deepEqual(attempt(() => app.knowledge(rows, 's0', 'WRITE')), attempt(() => refAdapt.knowledge(rows, 's0', 'WRITE')))
    assert.deepEqual(attempt(() => app.memory(rows, 'WRITE')), attempt(() => refAdapt.memory(rows, 'WRITE')))

    const edge = r.bool(0.3), better = r.next()
    const pairs = r.list(r.int(45), (n): refAdapt.Pair => {
      const ordinal = 8 + n, at = ordinal * DAY
      const arm = (name: string, p: number): refAdapt.ArmTrial => ({
        skill: name + n, family: 'x', afterFamily: r.bool(0.02) ? 'x' : 'z', seconds: 60 + r.int(120), at, afterAt: r.bool(0.05) ? null : at + (edge ? 6.9 + r.next() * 7.4 : 8) * DAY,
        outcome: r.bool(0.05) ? r.pick(['pending', 'invalid', 'skip', 'assisted', null] as const) : r.bool(p) ? 'pass' : 'miss', clean: r.bool(0.98),
      })
      return { id: 'p' + n, revision: 1, mode: 'WRITE', protocol: 'v1', ordinal, endedAt: at + 1000, validMatch: r.bool(0.98), a: arm('a', 0.4), b: arm('b', better) }
    })
    const asOf = (20 + r.int(70)) * DAY
    const summary = app.compare(pairs, 'WRITE', 'v1', asOf)
    assert.deepEqual(summary, refAdapt.compare(pairs, 'WRITE', 'v1', asOf))
    promoted[summary.promote ? 'yes' : 'no']++
    const args = [summary, r.pick(['baseline', 'trial', 'personalized', 'cooldown'] as const), r.int(91), r.bool(0.9), r.bool(0.1), r.bool(0.3) ? r.int(90) : 0] as const
    assert.deepEqual(app.decide(...args), refAdapt.decide(...args))
    const b = [r.int(95), r.pick(['normal', 'intensive', 'exam', 'maintenance'] as const), r.int(115)] as const
    assert.deepEqual(attempt(() => app.budget(...b)), attempt(() => refAdapt.budget(...b)))
    const [x, y] = [r.next(), r.next()]
    assert.deepEqual(app.allocate(x, y), refAdapt.allocate(x, y))
    const eligible = r.bool()
    assert.deepEqual(app.selectFormat(args[1], eligible, x), refAdapt.selectFormat(args[1], eligible, x))
  }
  assert(promoted.yes > 10 && promoted.no > 100, 'os casos gerados precisam cobrir os dois ramos')
})
