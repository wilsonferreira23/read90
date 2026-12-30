// O que cada resposta prova: tema do dia, habilidade da pergunta e forma opcional são coisas separadas.
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { test, type TestContext } from 'node:test'
import { createContent } from '../../src/content/index.ts'
import type { GradeRequest, Modality, Verdict } from '../../src/domain/types.ts'
import type { SessionView } from '../../src/shared/api.ts'
import { createApp } from '../../src/main/app.ts'
import { exportBackup, prepareRestore, swapDb } from '../../src/main/data/backup.ts'
import { createStore } from '../../src/main/session/store.ts'
import { type Rig, rig } from '../fixtures/app.ts'
import { seeded } from '../fixtures/clock.ts'
import { scenePractice, verdictFor } from '../fixtures/provider.ts'
import { begin, day, itemIn, must, play, right, step, tomorrow, wrong } from '../fixtures/student.ts'

type Row = Record<string, string | number | null>
const all = (r: Rig, sql: string, ...p: (string | number)[]) => r.app.ctx.db.prepare(sql).all(...p).map(x => ({ ...x })) as Row[]
const item = (v: SessionView) => (v.screen as Extract<SessionView['screen'], { type: 'item' }>).item
const SKILL = 'duration.for.since', META = { model: null, promptVersion: 'teste' }
const WHY = 'l40-a2', SINCE = 'l40-a3'

/** Tudo o que o app sabe da habilidade: cartão, revisões, situação, erros investigados, estimativa e a linha na Evolução. */
function known(r: Rig, skillId = SKILL, modality: Modality = 'READ') {
  const program = String(all(r, 'SELECT id FROM programs')[0]!.id), of = 'programId=? AND skillId=? AND modality=?', key = [program, skillId, modality]
  return {
    card: all(r, `SELECT state, dueAt FROM cards WHERE ${of}`, ...key),
    reviews: all(r, `SELECT rating FROM review_events WHERE ${of} AND current=1 ORDER BY originalAt`, ...key).map(x => x.rating),
    status: createStore(r.app.ctx).skillStatus(program).filter(x => x.skillId === skillId && x.modality === modality),
    probes: all(r, `SELECT errorClass, count FROM diagnostic_probes WHERE ${of}`, ...key),
    estimate: all(r, `SELECT outcome, bktAfter FROM diagnostic_observations WHERE ${of} AND current=1 AND (bktEligible=1 OR memoryEligible=1) ORDER BY eventAt`, ...key),
    shown: r.app.progress.getProgress().skills.filter(x => x.skillId === skillId && x.modality === modality),
  }
}
const repairs = (r: Rig, v: SessionView) => (JSON.parse(String(all(r, 'SELECT state FROM sessions WHERE id=?', v.sessionId)[0]!.state)) as { repairs: { skillId: string; modality: string }[] }).repairs.filter(x => x.skillId === SKILL)

/** Treino 2 com o texto do dia 40; para na pergunta `id`. As anteriores do texto vão certas. */
async function until(t: TestContext, id: string, o: { ai?: boolean; judge?: (req: GradeRequest) => Verdict } = {}) {
  const r = rig({ ai: o.ai ?? true }), { main } = createContent().longReads!(40)!
  t.after(() => r.dispose())
  await day(r.app, r.clock)
  Object.assign(r.app.ctx.content, { longReads: (d: number) => d === 2 || d === 40 ? { main: [main[0]!], easy: [] } : null })
  tomorrow(r.clock)
  const v = await play(r.app, r.clock, begin(r.app), { until: x => x.screen.type === 'item' && itemIn(r.app, item(x).presentationId).id === id })
  if (o.judge) r.provider.judge = o.judge
  return { r, v, pid: item(v).presentationId }
}
async function answer(r: Rig, v: SessionView, text: string) {
  v = await step(r.app, r.clock, v, { answer: () => ({ text }) })
  while (v.screen.type === 'waiting') v = await step(r.app, r.clock, v)
  return v
}
const attempt = (r: Rig, pid: string) => String(all(r, 'SELECT id FROM attempts WHERE presentationId=? AND attemptNo=1', pid)[0]!.id)
const request = (r: Rig, pid: string): GradeRequest => ({ item: itemIn(r.app, pid), attemptId: attempt(r, pid), text: 'Faz tempo.', passageEn: null })

for (const good of [true, false]) test(`dia 40: ${good ? 'acertar' : 'errar'} por que ele trabalha sem pressa não mexe em for/since`, async t => {
  const { r, v, pid } = await until(t, WHY)
  const before = known(r)
  assert.equal(before.reviews.length, 1, 'a primeira pergunta do texto, há quanto tempo, já mediu a duração')
  const w = await answer(r, v, good ? right(r.app, item(v)) : wrong(r.app, item(v)))
  assert.equal(all(r, 'SELECT pass FROM grades WHERE attemptId=? AND current=1', attempt(r, pid))[0]!.pass, Number(good), 'a compreensão continua corrigida')
  assert.deepEqual(known(r), before)
  assert.deepEqual(repairs(r, w), [], 'errar o motivo não abre reparo de duração')
  assert.equal(r.app.progress.getEvidence(v.sessionId)!.entries.some(e => e.attemptId === attempt(r, pid)), true, 'a resposta continua no histórico')
})

for (const good of [true, false]) test(`dia 40: ${good ? 'acertar' : 'errar'} desde quando ele usa o martelinho mede a leitura de duração, e só a leitura`, async t => {
  const { r, v } = await until(t, SINCE)
  const writing = known(r, SKILL, 'WRITE')
  const w = await answer(r, v, good ? right(r.app, item(v)) : 'Desde 2019')
  const now = known(r)
  assert.deepEqual(now.reviews, ['Good', good ? 'Good' : 'Again'])
  assert.equal(now.status[0]!.last, good ? 'pass' : 'miss')
  assert.equal(repairs(r, w).length, Number(!good))
  assert.deepEqual(known(r, SKILL, 'WRITE'), writing)
})

test('parecer tardio, contestação e reabertura: a pergunta geral continua sem efeito e a específica converge', async t => {
  for (const id of [WHY, 'l40-a1']) {
    const { r, v, pid } = await until(t, id, { ai: false })
    const before = known(r)
    await step(r.app, r.clock, v, { answer: () => ({ text: 'Faz tempo.' }), defer: true })
    const aid = attempt(r, pid), verdict = (good: boolean) => verdictFor(request(r, pid), good)
    r.app.engine.applyVerdict(aid, verdict(false), 'ai', META)
    const missed = known(r)
    if (id === WHY) assert.deepEqual(missed, before)
    else assert.deepEqual([missed.reviews, missed.status[0]!.last], [['Again'], 'miss'])
    r.app.engine.applyVerdict(aid, verdict(false), 'ai', META)
    assert.deepEqual(known(r), missed, 'o mesmo parecer não conta duas vezes')
    r.app.ctx.db.exec("UPDATE profiles SET aiMode='subscription', aiConsentAt='2026-01-01T00:00:00.000Z', aiDailyLimit=500")
    r.provider.hold()
    must(r.app.engine.reviewGrade({ attemptId: aid }))
    r.app.engine.applyVerdict(aid, verdict(true), 'dispute', META)
    const revised = known(r)
    if (id === WHY) assert.deepEqual(revised, before)
    else assert.deepEqual([revised.reviews, revised.status[0]!.last, revised.probes], [['Good'], 'pass', []])
    r.crash()
    assert.deepEqual(known(r), revised)
  }
})

test('histórico de versão anterior: ao abrir, a pergunta geral deixa de contar para a habilidade e a nota fica como estava', async t => {
  const { r, v, pid } = await until(t, WHY)
  const before = known(r)
  await answer(r, v, wrong(r.app, item(v)))
  const { db } = r.app.ctx, grade = all(r, 'SELECT * FROM grades WHERE attemptId=?', attempt(r, pid))
  // Como a 2.9.0 gravava: sem classificação na apresentação, evidência e revisão no alvo do dia.
  db.exec("UPDATE presentations SET content=json_remove(content,'$.evidence')")
  db.exec("UPDATE evidence SET aboutSkill=1; DELETE FROM meta WHERE key='evidence-rule'")
  db.prepare(`INSERT INTO review_events(id,programId,presentationId,skillId,modality,rating,originalAt,createdAt)
    SELECT 'antiga', e.programId, e.presentationId, e.skillId, e.modality, 'Again', e.occurredAt, e.occurredAt FROM evidence e WHERE e.presentationId=? AND e.current=1`).run(pid)
  db.prepare("UPDATE diagnostic_observations SET bktEligible=1, bktAfter=0.1, reason='elegível' WHERE presentationId=?").run(pid)
  assert.notDeepEqual(known(r), before)
  const file = join(r.dir, 'antigo.zip'), target = join(r.dir, 'outro', 'read90.sqlite')
  await exportBackup(db, r.dir, r.clock.now(), '2.9.0', file)
  r.crash()
  assert.deepEqual(known(r), before)
  assert.deepEqual(all(r, 'SELECT * FROM grades WHERE attemptId=?', attempt(r, pid)), grade)
  r.crash()
  assert.deepEqual(known(r), before)
  // O backup daquela versão, restaurado em outro perfil, passa pela mesma conta.
  mkdirSync(join(r.dir, 'outro'))
  swapDb(target, prepareRestore(file, join(r.dir, 'outro'))).done()
  const app = createApp({ dbPath: target, dataDir: join(r.dir, 'outro'), clock: r.clock, random: seeded(1), provider: r.provider, emit: () => {} }, null)
  t.after(() => app.close())
  assert.deepEqual(known({ ...r, app }), before)
})

test('mensagem livre: a forma opcional só conta quando aparece, e o pedido que falhou não apaga o que já estava provado', async t => {
  const text = "Please cancel my subscription."
  for (const [good, used, reviews] of [[true, true, ['Good']], [true, false, []], [false, false, []], [false, true, []]] as const) {
    const r = rig({ ai: true }), letter = createContent().message!(40)!
    t.after(() => r.dispose())
    await day(r.app, r.clock)
    Object.assign(r.app.ctx.content, { message: () => letter })
    tomorrow(r.clock)
    const v = await play(r.app, r.clock, begin(r.app), { until: x => x.screen.type === 'item' && itemIn(r.app, item(x).presentationId).id === letter.main.item.id })
    r.provider.judge = req => ({ ...verdictFor(req, good), targetObserved: used })
    const w = await answer(r, v, text), now = known(r, SKILL, 'WRITE')
    assert.deepEqual(now.reviews, reviews, `passou ${good}, usou ${used}`)
    assert.equal(now.status.length, reviews.length)
    assert.deepEqual(repairs(r, w), [])
  }
})

test('revisão e reparo de leitura usam pergunta que mede a habilidade, também com a IA ligada', async t => {
  const r = rig({ ai: true })
  t.after(() => r.dispose())
  r.provider.practice = scenePractice()
  const measured = (id: string) => all(r, "SELECT 1 FROM presentations WHERE id=? AND json_extract(content,'$.evidence')='specific'", id).length > 0
  for (let i = 0; i < 6; i++) {
    await day(r.app, r.clock, { answer: q => ({ text: !q.options.length && q.attemptNo === 1 && measured(q.presentationId) ? wrong(r.app, q) : right(r.app, q) }) })
    tomorrow(r.clock)
  }
  const read = all(r, "SELECT s.ordinal, p.seq, p.slot, p.origin, p.itemId, json_extract(p.content,'$.evidence') ev FROM presentations p JOIN sessions s ON s.id=p.sessionId WHERE s.ordinal>1 AND p.usage='practice' AND p.modality='READ'")
  assert.ok(read.some(x => x.slot === 'repair') && read.some(x => x.slot === 'review'))
  // Trocada por pergunta que não mede, a revisão vencida voltaria todo dia e o reparo não provaria nada.
  assert.deepEqual(read.filter(x => ['review', 'repair', 'new'].includes(String(x.slot)) && x.ev !== 'specific'), [])
  // Sem a classe gravada, a pergunta da IA passaria por uma das duas vezes em que o alvo é pedido.
  assert.deepEqual([...new Set(read.filter(x => x.origin === 'ai').map(x => x.ev))], ['ambiguous'])
})

test('quem demora na escrita livre ainda responde, no próprio dia, uma questão que mede a forma do dia', async t => {
  const r = rig({ ai: true })
  t.after(() => r.dispose())
  for (let i = 0; i < 6; i++) {
    await day(r.app, r.clock, i ? { answer: q => ({ text: q.modality === 'WRITE' && !q.options.length && q.attemptNo === 1 ? wrong(r.app, q) : right(r.app, q) }) } : {})
    tomorrow(r.clock)
  }
  const asked = all(r, "SELECT DISTINCT s.ordinal FROM presentations p JOIN sessions s ON s.id=p.sessionId WHERE p.usage='practice' AND p.modality='WRITE' AND p.guided=0 AND json_extract(p.content,'$.evidence')='specific' AND json_extract(p.content,'$.item.day')=s.ordinal ORDER BY 1").map(x => x.ordinal)
  assert.deepEqual(asked, [1, 2, 3, 4, 5, 6])
})
