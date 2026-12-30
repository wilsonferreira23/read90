// Fatia vertical e máquina de estados, com SQLite em arquivo e quedas reais do banco.
import { WRONG } from '../fixtures/provider.ts'
import assert from 'node:assert/strict'
import { setImmediate as turn } from 'node:timers/promises'
import { test, type TestContext } from 'node:test'
import type { SessionView } from '../../src/shared/api.ts'
import { type Rig, rig } from '../fixtures/app.ts'
import { spend } from '../fixtures/clock.ts'
import { begin, cmd, day, itemIn, must, play, right, step, submit, tomorrow, wrong } from '../fixtures/student.ts'

const open = (t: TestContext, o?: Parameters<typeof rig>[0]): Rig => { const r = rig(o); t.after(() => r.dispose()); return r }
const count = (r: Rig, sql: string, ...p: (string | number)[]) => (r.app.ctx.db.prepare(sql).get(...p) as { n: number }).n
const again = (r: Rig, v: SessionView) => must(r.app.engine.getSession({ sessionId: v.sessionId }))
const itemOf = (v: SessionView) => { assert.equal(v.screen.type, 'item'); return (v.screen as Extract<SessionView['screen'], { type: 'item' }>).item }
const feedbackOf = (v: SessionView) => { assert.equal(v.screen.type, 'feedback'); return (v.screen as Extract<SessionView['screen'], { type: 'feedback' }>).feedback }
/** Leva o dia 1 até a primeira questão de prática com resposta que satisfaça o filtro. */
const reach = (r: Rig, v: SessionView, ok: (v: SessionView) => boolean) => play(r.app, r.clock, v, { until: x => x.screen.type === 'item' && x.screen.item.mode === 'answer' && !x.screen.item.assessment && ok(x), seconds: () => 20 })
const writes = (v: SessionView) => v.screen.type === 'item' && v.screen.item.responseLocale === 'en-US' && !v.screen.item.options.length

test('AC01 AC55 perfil vazio abre o diagnóstico em um clique, sem chave e sem chamada externa', t => {
  const r = open(t)
  const today = must(r.app.engine.getToday())
  assert.equal(today.state, 'first')
  assert.equal(today.ordinal, 1)
  assert.equal(today.completed, 0)
  assert.doesNotMatch(JSON.stringify(today), /%/)
  assert.equal(today.ctaLabel, 'Começar diagnóstico')
  const item = itemOf(begin(r.app))
  assert.equal(item.assessment, true)
  assert.deepEqual(item.position, { index: 1, total: 12 })
  assert.equal(r.provider.calls.length, 0)
})

test('AC02 iniciante sem respostas agrupa a faixa, recebe exemplo e não é barrado', async t => {
  const r = open(t)
  const groups: number[] = []
  const end = await day(r.app, r.clock, {
    seconds: () => 40, answer: () => ({ text: '', unknown: true }),
    onView: v => { if (v.screen.type === 'group-unknown') groups.push(v.screen.band) },
    until: v => v.screen.type === 'feedback',
  })
  assert.deepEqual(groups.slice(0, 1), [1])
  assert.equal(count(r, "SELECT COUNT(*) n FROM presentations WHERE usage='assessment'"), 20, 'doze do núcleo e quatro casos em duas partes')
  assert.ok(count(r, "SELECT COUNT(*) n FROM attempts WHERE kind='group-unknown'") > 0)
  assert.equal(count(r, "SELECT COUNT(*) n FROM grades g JOIN attempts a ON a.id=g.attemptId JOIN presentations p ON p.id=a.presentationId WHERE p.usage='assessment' AND (g.score<>0 OR g.status<>'judged')"), 0)
  assert.equal(count(r, "SELECT COUNT(*) n FROM review_events e JOIN presentations p ON p.id=e.presentationId WHERE p.usage='assessment'"), 0)
  const f = feedbackOf(end)
  assert.ok(f.suggestionEn || f.explanationPt)
  assert.notEqual(f.next, 'retry')
})

test('AC09 AC22 dia 1 completo: doze questões, quatro casos, treino guiado e resumo; a data fica encerrada', async t => {
  const r = open(t)
  const slots: string[] = []
  const v = await day(r.app, r.clock, { onView: x => { if (x.screen.type === 'item') slots.push(x.screen.item.mode) } })
  assert.equal(v.screen.type, 'summary', JSON.stringify(v.screen))
  const { summary } = v.screen as Extract<SessionView['screen'], { type: 'summary' }>
  assert.equal(summary.ordinal, 1)
  assert.equal(count(r, "SELECT COUNT(*) n FROM presentations WHERE slot='core'"), 12)
  assert.equal(count(r, "SELECT COUNT(*) n FROM presentations WHERE slot IN ('case-read','case-write')"), 8)
  assert.ok(slots.includes('exposure'), 'treino guiado no mesmo dia')
  const today = must(r.app.engine.getToday())
  assert.deepEqual([today.state, today.completed, today.ordinal], ['planned', 1, 2], 'o próximo treino abre na mesma data')
  assert.equal(r.app.engine.startOrResume({ programId: today.programId, ordinal: 2 }).ok, true)
  assert.equal(count(r, "SELECT COUNT(*) n FROM summaries"), 1)
})

test('AC08 AC10 dias regulares: pausa no meio, blocos em ordem, faltas não pulam ordinal e a terceira regular fica intensiva', async t => {
  const r = open(t)
  await day(r.app, r.clock)
  const tracks: string[] = []
  for (const gap of [1, 1, 5]) {
    tomorrow(r.clock, gap)
    let breaks = 0
    const labels: string[] = []
    const v = await day(r.app, r.clock, { onView: x => { if (x.screen.type === 'break') breaks++; labels.push(x.blockLabel) } })
    assert.equal(v.screen.type, 'summary', JSON.stringify(v.screen))
    tracks.push(v.track)
    assert.equal(breaks, v.track === 'normal' ? 1 : 2)
    assert.ok(v.activeMs <= v.budgetMs + 5 * 60_000)
    assert.ok(labels.indexOf('Leitura') < labels.indexOf('Escrita'))
  }
  assert.deepEqual(tracks, ['normal', 'normal', 'intensive'])
  const today = must(r.app.engine.getToday())
  assert.equal(today.completed, 4)
  assert.equal(today.calendarDays, 8)
  assert.deepEqual(r.app.ctx.db.prepare("SELECT ordinal FROM sessions ORDER BY ordinal").all().map(x => x.ordinal), [1, 2, 3, 4])
})

test('AC05 duplo clique e comandos repetidos: uma sessão, uma apresentação, uma tentativa', t => {
  const r = open(t)
  const a = begin(r.app), b = begin(r.app)
  assert.deepEqual(a, b)
  assert.equal(count(r, 'SELECT COUNT(*) n FROM sessions'), 1)
  assert.equal(count(r, 'SELECT COUNT(*) n FROM presentations'), 1)
  const p = itemOf(a)
  const input = { ...cmd(a), submissionId: 'envio-1', presentationId: p.presentationId, text: 'às nove', unknown: false, pasted: false, hesitated: false }
  const one = must(r.app.engine.submitAnswer(input)), two = must(r.app.engine.submitAnswer(input))
  assert.deepEqual(one, two)
  must(r.app.engine.submitAnswer({ ...input, commandId: 'outro' }))
  assert.equal(count(r, 'SELECT COUNT(*) n FROM attempts'), 1)
  const changed = r.app.engine.submitAnswer({ ...input, commandId: 'mais-um', text: 'às dez' })
  assert.equal(!changed.ok && changed.errorCode, 'CONFLICT')
  assert.equal((r.app.ctx.db.prepare('SELECT text FROM attempts').get() as { text: string }).text, 'às nove')
  const reused = r.app.engine.pause({ ...cmd(one), commandId: input.commandId, reason: 'user' })
  assert.equal(!reused.ok && reused.errorCode, 'CONFLICT')
  const stale = r.app.engine.pause({ ...cmd(a), reason: 'user' })
  assert.equal(!stale.ok && stale.errorCode, 'STALE_REVISION')
  assert.equal(!stale.ok && (stale.current as SessionView).revision, one.revision)
})

test('entrada inválida é recusada sem efeito', t => {
  const r = open(t)
  const v = begin(r.app), p = itemOf(v)
  const base = { ...cmd(v), submissionId: 'x', presentationId: p.presentationId, text: '   ', unknown: false, pasted: false, hesitated: false }
  for (const input of [base, { ...base, text: 5 }, { ...base, unknown: 'sim' }, { ...base, submissionId: '' }, undefined]) {
    const res = r.app.engine.submitAnswer(input as never)
    assert.equal(!res.ok && res.errorCode, 'INVALID_INPUT')
  }
  assert.equal(count(r, 'SELECT COUNT(*) n FROM attempts'), 0)
  assert.equal(r.app.engine.getSession({ sessionId: 'nada' }).ok, false)
})

test('AC06 queda depois do checkpoint recupera texto, item, pista e saldo', async t => {
  const r = open(t)
  let v = await reach(r, begin(r.app), writes)
  const p = itemOf(v)
  v = must(r.app.engine.requestHint({ ...cmd(v), presentationId: p.presentationId, grade: 1 }))
  const saved = must(r.app.engine.saveDraft({ presentationId: p.presentationId, text: 'I am Lu', draftRevision: p.draftRevision }))
  const old = r.app.engine.saveDraft({ presentationId: p.presentationId, text: 'velho', draftRevision: p.draftRevision })
  assert.equal(!old.ok && old.errorCode, 'STALE_REVISION')
  assert.deepEqual(!old.ok && old.current, { draft: 'I am Lu', draftRevision: saved.draftRevision })
  spend(r.app, r.clock, 30_000, v.sessionId)
  const before = again(r, v)
  const app = r.crash()
  r.clock.advance(3 * 3_600_000)
  const today = must(app.engine.getToday())
  assert.equal(today.state, 'resume')
  assert.match(today.ctaLabel, /^Retomar dia 1 · \d+ min restantes$/)
  assert.equal(must(app.engine.getSession({ sessionId: v.sessionId })).status, 'PAUSED')
  const back = begin(app)
  assert.equal(back.activeMs, before.activeMs)
  const q = itemOf(back)
  assert.equal(q.presentationId, p.presentationId)
  assert.equal(q.draft, 'I am Lu')
  assert.equal(q.assistance, 'H1')
  assert.equal(q.hints.length, 1)
  assert.equal(count(r, 'SELECT COUNT(*) n FROM sessions'), 1)
})

test('AC07 sono, janela sem foco e ociosidade não viram treino nem criam item', t => {
  const r = open(t)
  let v = begin(r.app)
  const id = v.sessionId
  spend(r.app, r.clock, 60_000, id)
  const base = again(r, v).activeMs
  assert.equal(base, 60_000)
  r.app.engine.lifecycle('blur')
  spend(r.app, r.clock, 60_000, id, false)
  r.app.engine.lifecycle('focus')
  assert.equal(again(r, v).activeMs, base)
  r.app.engine.lifecycle('suspend')
  r.clock.sleep(8 * 3_600_000)
  r.app.engine.lifecycle('resume')
  v = again(r, v)
  assert.equal(v.screen.type, 'paused')
  assert.equal(v.activeMs, base)
  v = must(r.app.engine.resume(cmd(v)))
  // Sono sem aviso do sistema: o buraco entre checkpoints não conta.
  r.clock.advance(3_600_000)
  r.app.engine.tick()
  v = again(r, v)
  assert.equal(v.status, 'PAUSED')
  assert.equal(v.activeMs, base)
  v = must(r.app.engine.resume(cmd(v)))
  spend(r.app, r.clock, 3 * 60_000, id, false)
  assert.equal(again(r, v).screen.type, 'idle-check')
  spend(r.app, r.clock, 30_000, id, false)
  v = again(r, v)
  assert.equal(v.status, 'PAUSED')
  assert.equal(v.activeMs, base, 'devolve o tempo desde a última atividade')
  v = must(r.app.engine.resume(cmd(v)))
  spend(r.app, r.clock, 3 * 60_000, id, false)
  v = must(r.app.engine.confirmActivity(cmd(again(r, v))))
  assert.equal(v.activeMs, base + 3 * 60_000, 'quem confirma mantém o tempo de leitura')
  assert.equal(count(r, 'SELECT COUNT(*) n FROM presentations'), 1)
  assert.equal(count(r, 'SELECT SUM(activeMs) n FROM activity_segments'), v.activeMs)
})

test('AC11 meia-noite mantém ID e conclui na data em que termina; fuso novo vale só para sessões futuras', async t => {
  const r = open(t, { start: '2026-01-05T23:00:00-03:00' })
  const v = await day(r.app, r.clock)
  assert.equal(v.screen.type, 'summary')
  const s = r.app.ctx.db.prepare('SELECT startLocalDate a, localCompletionDate b FROM sessions').get() as { a: string; b: string }
  assert.deepEqual([s.a, s.b], ['2026-01-05', '2026-01-06'])
  assert.equal(must(r.app.engine.getToday()).state, 'planned')
  r.app.ctx.db.prepare("UPDATE profiles SET timezone='America/Los_Angeles'").run()
  const west = must(r.app.engine.getToday())
  assert.equal(west.state, 'closed', 'recuar o fuso não reabre a data')
  assert.match(west.notice ?? '', /relógio ou o fuso/)
  r.app.ctx.db.prepare("UPDATE profiles SET timezone='America/Sao_Paulo'").run()
  r.clock.set('2026-01-03T09:00:00-03:00')
  assert.equal(must(r.app.engine.getToday()).state, 'closed', 'relógio atrasado preserva o histórico')
  r.clock.set('2026-01-07T00:05:00-03:00')
  assert.equal(must(r.app.engine.getToday()).state, 'planned')
})

test('AC13 português serve para interpretar e não como solução de escrita; nome próprio não bloqueia', async t => {
  const r = open(t)
  let v = await reach(r, begin(r.app), writes)
  v = must(submit(r.app, v, { text: 'Eu sou o Luiz e trabalho em casa' }))
  const f = feedbackOf(v)
  assert.equal(f.verdict, 'miss')
  assert.match(f.points[0]!.advicePt, /Tente escrever em inglês/)
  assert.equal(f.suggestionEn, null)
  v = must(r.app.engine.nextItem(cmd(v)))
  const p = itemOf(v)
  assert.equal(p.attemptNo, 2)
  v = must(submit(r.app, v, { text: right(r.app, p) }))
  assert.equal(feedbackOf(v).verdict, 'pass')
})

test('AC14 rever a atividade anterior com a questão aberta conta como ajuda só nela', async t => {
  const r = open(t)
  let v = await reach(r, begin(r.app), x => writes(x) && itemOf(x).assistance === 'H0')
  const p = itemOf(v), c = { ...cmd(v), presentationId: p.presentationId }
  v = must(r.app.engine.lookBack(c))
  assert.equal(itemOf(v).assistance, 'H3')
  assert.equal(must(r.app.engine.lookBack(c)).revision, v.revision, 'comando repetido não conta de novo')
  must(submit(r.app, v, { text: right(r.app, p) }))
  const rows = r.app.ctx.db.prepare('SELECT independent FROM evidence WHERE presentationId=? AND current=1').all(p.presentationId)
  assert.ok(rows.length > 0 && rows.every(x => x.independent === 0))
  const others = r.app.ctx.db.prepare("SELECT COUNT(*) n FROM presentations WHERE assistance='H3' AND id<>?").get(p.presentationId) as { n: number }
  assert.equal(others.n, 0)
})

test('AC14 pista, colagem, modelo e reescrita não viram acerto independente', async t => {
  const r = open(t, { ai: true })
  // A mensagem do dia tem a própria regra de reescrita (session-message.test.ts).
  const graded = async (x: SessionView) => { for (let i = 0; i < 50 && x.screen.type === 'waiting'; i++) { await turn(); x = again(r, x) } return x }
  let v = await reach(r, begin(r.app), x => writes(x) && !!r.app.ctx.db.prepare("SELECT 1 FROM presentations WHERE id=? AND guided=0 AND slot<>'message' AND json_extract(content,'$.evidence')='specific'").get(itemOf(x).presentationId))
  const p = itemOf(v)
  const h4 = r.app.engine.requestHint({ ...cmd(v), presentationId: p.presentationId, grade: 4 })
  assert.equal(!h4.ok && h4.errorCode, 'NOT_ALLOWED', 'modelo só depois de tentar')
  for (const [text, tries] of [[wrong(r.app, p), 1], [wrong(r.app, p) + ' again', 2], [wrong(r.app, p) + ' once more', 3]] as const) {
    r.clock.advance(1000)
    v = await graded(must(submit(r.app, v, { text })))
    assert.equal(feedbackOf(v).next, tries < 3 ? 'retry' : 'reconstruct')
    if (tries < 3) assert.equal(feedbackOf(v).suggestionEn, null)
    v = must(r.app.engine.nextItem(cmd(v)))
  }
  const again3 = itemOf(v)
  assert.equal(again3.draft, '', 'reconstrução começa sem o texto anterior')
  assert.equal(again3.assistance, 'H4')
  // Errou de novo: vê a resposta certa e conserta, em vez de seguir com o erro. Só uma vez a mais.
  const slip = `${right(r.app, again3).replace(/[.?!]$/, '')} ${WRONG}`
  r.clock.advance(1000)
  v = await graded(must(submit(r.app, v, { text: slip })))
  assert.equal(feedbackOf(v).next, 'reconstruct')
  v = must(r.app.engine.nextItem(cmd(v)))
  assert.equal(itemOf(v).presentationId, p.presentationId)
  assert.equal(itemOf(v).draft, slip, 'o que estava certo fica')
  assert.ok(itemOf(v).fix?.pieces.some(x => x.state === 'fix' && x.text === WRONG))
  r.clock.advance(1000)
  v = await graded(must(submit(r.app, v, { text: right(r.app, again3) })))
  assert.equal(feedbackOf(v).next, 'advance')
  const rows = r.app.ctx.db.prepare('SELECT outcome, independent, firstTry FROM evidence WHERE presentationId=? AND current=1 ORDER BY occurredAt').all(p.presentationId)
  assert.equal(rows.length, 5)
  assert.equal(rows.filter(e => e.outcome === 'pass').length, 0)
  assert.equal(rows.filter(e => e.firstTry === 1 && e.outcome === 'miss').length, 1)
  const events = r.app.ctx.db.prepare('SELECT rating FROM review_events WHERE presentationId=? AND current=1').all(p.presentationId)
  assert.deepEqual(events.map(e => e.rating), ['Again'])
  // Colagem no item seguinte.
  v = must(r.app.engine.nextItem(cmd(v)))
  v = await reach(r, v, () => true)
  const q = itemOf(v)
  must(submit(r.app, v, { text: right(r.app, q), pasted: true }))
  const pasted = r.app.ctx.db.prepare('SELECT outcome, independent FROM evidence WHERE presentationId=? AND current=1').get(q.presentationId)!
  assert.deepEqual([pasted.outcome, pasted.independent], ['assisted', 0])
  assert.equal(count(r, 'SELECT COUNT(*) n FROM review_events WHERE presentationId=?', q.presentationId), 0)
})

test('AC31 armazenamento cheio: STORAGE_FAILED, sem confirmação falsa, e a mesma resposta grava depois', t => {
  const r = open(t)
  const v = begin(r.app), p = itemOf(v)
  const { db } = r.app.ctx
  db.exec('VACUUM') // sem página livre sobrando das migrações
  const pages = (db.prepare('PRAGMA page_count').get() as { page_count: number }).page_count
  db.exec(`PRAGMA max_page_count=${pages}`)
  const input = { ...cmd(v), submissionId: 'cheio', presentationId: p.presentationId, text: 'texto longo '.repeat(1500), unknown: false, pasted: false, hesitated: false }
  const full = r.app.engine.submitAnswer(input)
  assert.equal(!full.ok && full.errorCode, 'STORAGE_FAILED')
  assert.equal(!full.ok && full.retryable, true)
  const draft = r.app.engine.saveDraft({ presentationId: p.presentationId, text: 'rascunho '.repeat(2000), draftRevision: 0 })
  assert.equal(!draft.ok && draft.errorCode, 'STORAGE_FAILED')
  assert.equal(count(r, 'SELECT COUNT(*) n FROM attempts'), 0)
  assert.deepEqual(again(r, v), v)
  db.exec('PRAGMA max_page_count=1000000')
  must(r.app.engine.submitAnswer(input))
  assert.equal(count(r, 'SELECT COUNT(*) n FROM attempts'), 1)
})

test('AC40 prova interrompida continua em outra data, sem novo ordinal, sem pista e sem repetir questão', async t => {
  const r = open(t)
  let v = begin(r.app)
  v = await play(r.app, r.clock, v, { until: x => x.screen.type === 'item' && x.screen.item.position?.index === 5 })
  const p = itemOf(v)
  const hint = r.app.engine.requestHint({ ...cmd(v), presentationId: p.presentationId, grade: 1 })
  assert.equal(!hint.ok && hint.errorCode, 'NOT_ALLOWED')
  v = must(r.app.engine.pause({ ...cmd(v), reason: 'exit' }))
  r.crash()
  tomorrow(r.clock, 3)
  const today = must(r.app.engine.getToday())
  assert.deepEqual([today.state, today.ordinal, today.completed], ['resume', 1, 0])
  v = begin(r.app)
  assert.equal(itemOf(v).presentationId, p.presentationId)
  v = await play(r.app, r.clock, v)
  assert.equal(v.screen.type, 'summary')
  assert.equal(count(r, "SELECT COUNT(*) n FROM presentations WHERE slot='core'"), 12)
  assert.equal(count(r, "SELECT COUNT(DISTINCT itemId) n FROM presentations WHERE usage='assessment'"), 20)
  assert.equal(count(r, 'SELECT COUNT(*) n FROM sessions'), 1)
})

test('AC45 AC12 orçamento esgotado sem escrita guarda o saldo; na data seguinte só o faltante', async t => {
  const r = open(t)
  await day(r.app, r.clock)
  tomorrow(r.clock)
  const lazy = { answer: (i: { modality: string }, v: SessionView) => i.modality === 'WRITE' ? { text: '', unknown: true } : { text: right(r.app, itemOf(v)) } }
  let v = await day(r.app, r.clock, lazy)
  assert.equal(v.screen.type, 'paused')
  assert.match((v.screen as { reason: string }).reason, /resposta escrita em inglês/)
  assert.equal(must(r.app.engine.getToday()).state, 'closed')
  assert.equal(must(r.app.engine.getToday()).completed, 1)
  const early = r.app.engine.resume(cmd(v))
  assert.equal(!early.ok && early.errorCode, 'DAY_CLOSED')
  tomorrow(r.clock)
  const n = count(r, 'SELECT COUNT(*) n FROM presentations')
  v = await play(r.app, r.clock, begin(r.app))
  assert.equal(v.screen.type, 'summary')
  assert.ok(count(r, 'SELECT COUNT(*) n FROM presentations') - n <= 2, 'só o que faltava')
  assert.equal(must(r.app.engine.getToday()).completed, 2)
})

test('AC43 manutenção de 20 minutos não avança ordinal e fecha a data', async t => {
  const r = open(t)
  await day(r.app, r.clock)
  tomorrow(r.clock)
  const today = must(r.app.engine.getToday())
  assert.equal(today.canMaintain, true)
  let v = must(r.app.engine.startOrResume({ programId: today.programId, ordinal: today.ordinal, kind: 'maintenance' }))
  assert.equal(v.budgetMs, 20 * 60_000)
  v = await play(r.app, r.clock, v)
  assert.equal(v.screen.type, 'summary', JSON.stringify(v.screen))
  const { summary } = v.screen as Extract<SessionView['screen'], { type: 'summary' }>
  assert.equal(summary.subtitle, 'Hoje você revisou. O treino 2 continua disponível.')
  assert.equal(summary.completionReason, 'maintained')
  assert.equal(count(r, "SELECT COUNT(*) n FROM presentations p JOIN sessions s ON s.id=p.sessionId WHERE s.kind='maintenance' AND p.usage='assessment'"), 0)
  assert.equal(must(r.app.engine.getToday()).state, 'planned')
  tomorrow(r.clock)
  const next = must(r.app.engine.getToday())
  assert.deepEqual([next.state, next.ordinal, next.completed], ['planned', 2, 1])
})

test('AC44 sessão dividida soma os períodos, não reaplica item e respeita o teto da data', async t => {
  const r = open(t)
  let v = begin(r.app)
  v = await play(r.app, r.clock, v, { until: x => x.activeMs >= 20 * 60_000 })
  const before = again(r, v)
  must(r.app.engine.pause({ ...cmd(before), reason: 'exit' }))
  r.clock.advance(5 * 3_600_000)
  v = begin(r.app)
  assert.equal(v.activeMs, before.activeMs)
  // Teto: a data já tem 109 minutos.
  r.app.ctx.db.prepare('UPDATE activity_segments SET activeMs=activeMs+? WHERE seq=1').run(109 * 60_000 - before.activeMs)
  spend(r.app, r.clock, 90_000, v.sessionId)
  v = again(r, v)
  assert.equal(v.status, 'PAUSED')
  assert.equal(count(r, 'SELECT SUM(activeMs) n FROM activity_segments'), 110 * 60_000)
  const more = r.app.engine.resume(cmd(v))
  assert.equal(!more.ok && more.errorCode, 'DAY_CLOSED')
  assert.equal(count(r, 'SELECT COUNT(*) n FROM presentations'), count(r, 'SELECT COUNT(DISTINCT itemId) n FROM presentations'))
})

test('pouco tempo hoje: para na metade e continua no mesmo ordinal', async t => {
  const r = open(t)
  await day(r.app, r.clock)
  tomorrow(r.clock)
  const v = await play(r.app, r.clock, begin(r.app, true))
  assert.equal(v.screen.type, 'paused')
  assert.ok(v.activeMs >= 35 * 60_000 && v.activeMs < 45 * 60_000)
  assert.equal((await play(r.app, r.clock, begin(r.app))).screen.type, 'summary')
})

test('pouco tempo com a sessão pausada reduz a visita sem criar sessão nem apagar saldo', async t => {
  const r = open(t)
  await day(r.app, r.clock)
  tomorrow(r.clock)
  let v = await play(r.app, r.clock, begin(r.app), { until: x => x.activeMs >= 10 * 60_000 })
  v = must(r.app.engine.pause({ ...cmd(again(r, v)), reason: 'exit' }))
  const { activeMs, budgetMs } = v
  v = await play(r.app, r.clock, begin(r.app, true), { until: x => x.screen.type === 'break' })
  if (v.screen.type === 'break') v = await play(r.app, r.clock, v)
  assert.equal(v.screen.type, 'paused')
  assert.equal(v.budgetMs, budgetMs)
  const visit = v.activeMs - activeMs
  assert.ok(visit >= (budgetMs - activeMs) / 2 && visit < (budgetMs - activeMs) / 2 + 5 * 60_000, String(visit))
  assert.equal(count(r, 'SELECT COUNT(*) n FROM sessions'), 2)
})

test('concluir com a cobertura feita devolve COMPLETED; antes disso é recusado', async t => {
  const r = open(t)
  await day(r.app, r.clock)
  tomorrow(r.clock)
  let v = begin(r.app)
  const early = r.app.engine.finish(cmd(v))
  assert.equal(!early.ok && early.errorCode, 'NOT_ALLOWED')
  v = await play(r.app, r.clock, v, { until: x => x.screen.type === 'feedback' && x.activeMs >= 45 * 60_000 })
  spend(r.app, r.clock, 15 * 60_000, v.sessionId)
  assert.equal(must(r.app.engine.finish(cmd(again(r, v)))).status, 'COMPLETED')
  assert.equal(must(r.app.engine.getToday()).completed, 2)
})

test('falha entre CLOSING e COMPLETED reexecuta o encerramento uma vez só', async t => {
  const r = open(t)
  r.app.ctx.db.exec("CREATE TRIGGER quebra BEFORE INSERT ON summaries BEGIN SELECT RAISE(ABORT,'disco'); END")
  let failed = false
  try { await day(r.app, r.clock) } catch (e) { failed = /STORAGE_FAILED/.test(String(e)) }
  assert.ok(failed)
  assert.equal((r.app.ctx.db.prepare('SELECT status FROM sessions').get() as { status: string }).status, 'CLOSING')
  r.app.ctx.db.exec('DROP TRIGGER quebra')
  r.crash()
  const today = must(r.app.engine.getToday())
  assert.deepEqual([today.state, today.completed], ['planned', 1])
  must(r.app.engine.getToday())
  assert.equal(count(r, 'SELECT revision n FROM summaries'), 1)
})

test('AC21 AC49 nenhuma resposta de comando carrega gabarito, fatos, pistas ocultas, família ou método', async t => {
  const r = open(t)
  const check = (v: SessionView) => {
    const s = v.screen
    if (s.type !== 'item') return
    const text = JSON.stringify(v)
    const { public: pub, private: priv, familyId, id } = itemIn(r.app, s.item.presentationId)
    const shown = JSON.stringify(pub) + s.item.hints.join('\n') + s.item.draft + (s.item.model?.en ?? '') + (s.item.model?.note.map(p => p.text).join('') ?? '')
    for (const secret of [...priv.examples, ...priv.facts.map(f => f.meaningPt), ...priv.hints, priv.target]) {
      if (secret.length > 3 && !shown.includes(secret)) assert.ok(!text.includes(JSON.stringify(secret).slice(1, -1)), `vazou: ${secret}`)
    }
    if (familyId.length > 4) assert.ok(!text.includes(familyId))
    assert.ok(!text.includes(`"${id}"`))
    assert.doesNotMatch(text, /familyId|assignment|"private"|rubric|exhaustive|preRecall|selectionReason/)
    if (s.item.assessment) assert.deepEqual([s.item.hints.length, s.item.hintsLeft, s.item.model], [0, 0, null])
  }
  const seen: string[] = []
  await day(r.app, r.clock, { onView: v => { check(v); if (v.screen.type === 'item' && v.screen.item.assessment) seen.push(v.screen.type) } })
  tomorrow(r.clock)
  await day(r.app, r.clock, { onView: check, answer: (i) => ({ text: wrong(r.app, i) }) })
  assert.equal(seen.length, 20, 'em prova a tela vai de questão a questão, sem feedback')
  const reserved = r.app.ctx.db.prepare("SELECT itemId, familyId FROM presentations WHERE usage='assessment'").all()
  for (const x of reserved) assert.equal(count(r, "SELECT COUNT(*) n FROM presentations WHERE usage='practice' AND (itemId=? OR familyId=?)", String(x.itemId), String(x.familyId)), 0)
})

test('contestação espera a coleta terminar; questão com problema é trocada sem penalidade', async t => {
  const r = open(t)
  let v = begin(r.app)
  v = must(submit(r.app, v, { text: right(r.app, itemOf(v)) }))
  const attempt = r.app.ctx.db.prepare('SELECT id FROM attempts').get() as { id: string }
  const early = r.app.engine.reviewGrade({ attemptId: attempt.id })
  assert.equal(!early.ok && early.errorCode, 'NOT_ALLOWED')
  const p = itemOf(v)
  v = must(r.app.engine.reportItem({ ...cmd(v), presentationId: p.presentationId, reason: 'ambígua' }))
  assert.notEqual(itemOf(v).presentationId, p.presentationId)
  assert.equal(itemOf(v).position!.total, 12)
  v = await play(r.app, r.clock, v)
  assert.equal(v.screen.type, 'summary')
  assert.equal(count(r, "SELECT COUNT(*) n FROM presentations WHERE slot='core' AND state<>'INVALID'"), 12)
  assert.equal((await step(r.app, r.clock, v)).screen.type, 'summary')
})

test('nova jornada confirmada preserva a anterior', async t => {
  const r = open(t)
  await day(r.app, r.clock)
  assert.equal(r.app.engine.newProgram({ confirm: 'sim' } as never).ok, false)
  const today = must(r.app.engine.newProgram({ confirm: 'NOVA JORNADA' }))
  assert.deepEqual([today.state, today.completed, today.ordinal], ['first', 0, 1])
  assert.equal(count(r, "SELECT COUNT(*) n FROM programs WHERE status='ARCHIVED'"), 1)
  assert.ok(count(r, 'SELECT COUNT(*) n FROM attempts') > 0)
})
