// Escada de Frases depois do treino 18 (docs/ESCADA.md), só pelos comandos públicos.
import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import type { CatalogItem } from '../../src/domain/types.ts'
import type { PublicItem, SessionView } from '../../src/shared/api.ts'
import { type Rig, rig } from '../fixtures/app.ts'
import { verdictFor, WRONG } from '../fixtures/provider.ts'
import { begin, cmd, must, play, right, step, tomorrow } from '../fixtures/student.ts'

const all = (r: Rig, sql: string, ...p: (string | number)[]) => r.app.ctx.db.prepare(sql).all(...p).map(x => ({ ...x })) as Record<string, string | number | null>[]
const slotOf = (r: Rig, i: PublicItem) => String(all(r, 'SELECT slot FROM presentations WHERE id=?', i.presentationId)[0]!.slot)
const idOf = (r: Rig, i: PublicItem) => String(all(r, 'SELECT itemId FROM presentations WHERE id=?', i.presentationId)[0]!.itemId)
const itemOn = (v: SessionView) => { assert.equal(v.screen.type, 'item', JSON.stringify(v.screen).slice(0, 300)); return (v.screen as Extract<SessionView['screen'], { type: 'item' }>).item }
const feedbackOn = (v: SessionView) => { assert.equal(v.screen.type, 'feedback', v.screen.type); return (v.screen as Extract<SessionView['screen'], { type: 'feedback' }>).feedback }
const at = (r: Rig, slot: string) => (v: SessionView) => v.screen.type === 'item' && slotOf(r, v.screen.item) === slot
const quick = { seconds: () => 40 }
/** Um treino comum com os anteriores já concluídos. A medição fica fora: ela reduz o tempo da escada no dia. */
function onDay(t: TestContext, ordinal: number, ai = true): Rig {
  const r = rig({ ai })
  t.after(() => r.dispose())
  const program = all(r, 'SELECT id FROM programs')[0]!.id!
  const state = JSON.stringify({ repairs: [], fatigue: { confirmed: false }, did: { READ: true, WRITE: true } })
  for (let i = 1; i < ordinal; i++) {
    const at = new Date(r.clock.now()).toISOString()
    r.app.ctx.db.prepare(`INSERT INTO sessions(id,programId,kind,ordinal,track,status,budgetMs,timezone,startedAt,startLocalDate,completedAt,localCompletionDate,stopReason,state)
      VALUES(?,?,'day',?,'normal','COMPLETED',4200000,'America/Sao_Paulo',?,?,?,?,'complete',?)`).run(`antes${i}`, program, i, at, at.slice(0, 10), at, at.slice(0, 10), state)
    tomorrow(r.clock)
  }
  Object.assign(r.app.ctx.content, { check: () => [] })
  return r
}
const answered = async (r: Rig, v: SessionView, text: string) => {
  v = await step(r.app, r.clock, v, { ...quick, answer: () => ({ text }) })
  while (v.screen.type === 'waiting') v = await step(r.app, r.clock, v)
  return v
}

test('treino 20: a escada vem depois da mensagem, fica no tempo dela, e as traduções do dia continuam', async t => {
  const r = onDay(t, 20)
  const v = await play(r.app, r.clock, begin(r.app), quick)
  assert.equal(v.screen.type, 'summary')
  const rows = all(r, 'SELECT itemId, slot, guided, activeMs FROM presentations WHERE sessionId=? ORDER BY seq', v.sessionId), first = (f: (x: (typeof rows)[number]) => boolean) => rows.findIndex(f)
  const steps = rows.filter(x => x.slot === 'ladder')
  assert.deepEqual(steps.map(x => x.itemId), ['esc20a-1', 'esc20a-2', 'esc20a-3'])
  assert.ok(steps.every(x => x.guided === 1))
  assert.ok(first(x => x.slot === 'message') >= 0 && first(x => x.slot === 'message') < first(x => x.slot === 'ladder'), 'mensagem primeiro')
  assert.ok(steps.reduce((n, x) => n + Number(x.activeMs), 0) <= 10 * 60_000)
  assert.ok(rows.some(x => String(x.itemId).startsWith('d20-') && String(x.slot) === 'focus'), 'o material novo do dia não sai')
  const log = all(r, "SELECT detail FROM change_log WHERE type='ladder' AND sessionId=?", v.sessionId).map(x => JSON.parse(String(x.detail)))
  assert.deepEqual(log.map(x => x.today), [[{ family: 'escada.20a', offered: 3, of: 3, state: 'done', support: 1 }]])
})

test('degrau aberto: outra redação vai para a correção pelo sentido, com uma nova tentativa só; o modelo do degrau anterior some', async t => {
  const r = onDay(t, 20)
  let v = await play(r.app, r.clock, begin(r.app), { ...quick, until: v => v.screen.type === 'item' && idOf(r, v.screen.item) === 'esc20a-3' })
  const i = itemOn(v), model = right(r.app, i)
  assert.deepEqual([i.kind, i.stimulus, i.fix, i.hints], ['compose', null, null, []])
  assert.ok(!JSON.stringify(i).includes(model))
  v = await answered(r, v, `${WRONG} was slow`)
  assert.deepEqual([feedbackOn(v).verdict === 'pass', feedbackOn(v).next, feedbackOn(v).suggestionEn], [false, 'retry', null])
  v = must(r.app.engine.nextItem(cmd(v)))
  assert.equal(itemOn(v).attemptNo, 2)
  v = await answered(r, v, `${WRONG} is slow`)
  assert.equal(feedbackOn(v).next, 'advance', 'sem três redações iguais')
  // Uma formulação livre passa pelo Claude, nunca por comparação de palavras.
  const free = onDay(t, 20)
  v = await play(free.app, free.clock, begin(free.app), { ...quick, until: v => v.screen.type === 'item' && idOf(free, v.screen.item) === 'esc20a-3' })
  v = await answered(free, v, 'Our users could not open the page early today and got mad. It works again.')
  assert.equal(feedbackOn(v).verdict, 'pass')
})

test('fechar no meio da escada e reabrir: mesmo degrau, mesma ajuda, mesmo rascunho', async t => {
  const r = onDay(t, 47)
  let v = await play(r.app, r.clock, begin(r.app), { ...quick, until: v => v.screen.type === 'item' && idOf(r, v.screen.item) === 'esc47a-2' })
  const i = itemOn(v)
  v = must(r.app.engine.requestHint({ ...cmd(v), presentationId: i.presentationId, grade: 1 }))
  must(r.app.engine.saveDraft({ presentationId: i.presentationId, text: 'Hello. I need a small', draftRevision: itemOn(v).draftRevision + 1 }))
  r.crash()
  v = begin(r.app)
  const back = itemOn(v)
  assert.deepEqual([back.presentationId, back.assistance, back.hints.length, back.draft], [i.presentationId, 'H1', 1, 'Hello. I need a small'])
})

test('degraus não promovem domínio; a volta em situação nova conta só para a habilidade do dia', async t => {
  const r = onDay(t, 47)
  await play(r.app, r.clock, begin(r.app), quick)
  assert.equal(all(r, "SELECT 1 FROM evidence e JOIN presentations p ON p.id=e.presentationId WHERE p.slot='ladder' AND e.guided=0").length, 0)
  // A volta próxima traz detalhe trocado; a outra vem a partir de uma semana.
  tomorrow(r.clock)
  let v = await play(r.app, r.clock, begin(r.app), { ...quick, until: at(r, 'ladder-back') })
  assert.equal(idOf(r, itemOn(v)), 'esc47a-volta')
  await play(r.app, r.clock, v, quick)
  tomorrow(r.clock, 8)
  // A situação irmã da mensagem é da mesma habilidade: a volta da escada espera o treino seguinte.
  v = await play(r.app, r.clock, begin(r.app), quick)
  assert.deepEqual(all(r, "SELECT itemId FROM presentations WHERE sessionId=? AND itemId IN ('m47-sister','esc47a-semana')", v.sessionId), [{ itemId: 'm47-sister' }])
  tomorrow(r.clock)
  v = await play(r.app, r.clock, begin(r.app), { ...quick, until: at(r, 'ladder-week') })
  assert.deepEqual([idOf(r, itemOn(v)), itemOn(v).kind, itemOn(v).assistance], ['esc47a-semana', 'compose', 'H0'])
  const skill = r.app.ctx.content.curriculum[46]!.skillId
  await answered(r, v, right(r.app, itemOn(v)))
  assert.deepEqual(all(r, "SELECT e.skillId, e.guided, e.outcome FROM evidence e JOIN presentations p ON p.id=e.presentationId WHERE p.itemId='esc47a-semana' AND e.current=1"), [{ skillId: skill, guided: 0, outcome: 'pass' }])
})

test('duas voltas falhas abrem a primeira pista na escada seguinte; sem correção, nada muda', async t => {
  const r = onDay(t, 47)
  for (const [n, outcome] of [[0, 'miss'], [1, 'miss']] as const) past(r, 40 + n, outcome)
  let v = await play(r.app, r.clock, begin(r.app), { ...quick, until: at(r, 'ladder') })
  assert.deepEqual([itemOn(v).hints.length, itemOn(v).assistance], [1, 'H1'])
  v = await answered(r, v, right(r.app, itemOn(v)))
  v = must(r.app.engine.nextItem(cmd(v)))
  assert.deepEqual([idOf(r, itemOn(v)), itemOn(v).hints.length], ['esc47a-2', 1], 'a sequência inteira fica com o mesmo apoio')
  for (const [outcome, gloss] of [['pass', 0], ['pending', 1]] as const) {
    const q = onDay(t, 47)
    for (const n of [0, 1]) past(q, 40 + n, outcome)
    const i = itemOn(await play(q.app, q.clock, begin(q.app), { ...quick, until: at(q, 'ladder') }))
    assert.deepEqual([Math.sign(i.ladder!.gloss.length), i.hints.length, i.assistance], [gloss, 0, 'H0'], outcome)
  }
})

/** Uma volta em situação nova já julgada, gravada no treino daquele dia. */
function past(r: Rig, day: number, outcome: string): void {
  const db = r.app.ctx.db, c = r.app.ctx.content.ladders!(day)[0]!.week as CatalogItem, when = String(all(r, 'SELECT startedAt FROM sessions WHERE ordinal=?', day)[0]!.startedAt), pass = outcome === 'pass', judged = outcome !== 'pending'
  db.prepare(`INSERT INTO presentations(id,sessionId,seq,itemId,itemVersion,content,contentHash,origin,slot,skillId,modality,familyId,difficulty,usage,assistance,hintsShown,guided,state,selectionReason,presentedAt)
    VALUES(?,?,1,?,'1',?,?,'local','ladder-week',?,'WRITE',?,3,'practice','H0',0,0,'DONE','teste',?)`).run(`p${day}`, `antes${day}`, c.item.id, JSON.stringify(c), `h${day}`, c.item.skillId, c.item.familyId, when)
  db.prepare("INSERT INTO attempts(id,presentationId,attemptNo,submissionId,text,kind,assistanceAtSubmit,submittedAt,payloadHash) VALUES(?,?,1,?,'x','answer','H0',?,'x')").run(`a${day}`, `p${day}`, `s${day}`, when)
  db.prepare("INSERT INTO grades(id,attemptId,revision,status,source,score,pass,rubricVersion,result,createdAt) VALUES(?,?,1,?,'claude',?,?,'1',?,?)")
    .run(`g${day}`, `a${day}`, judged ? 'judged' : 'pending', judged ? (pass ? 100 : 20) : null, judged ? Number(pass) : null, JSON.stringify(verdictFor({ item: c.item, attemptId: `a${day}`, text: 'x' }, pass)), when)
  db.prepare("INSERT INTO evidence(id,gradeId,programId,presentationId,skillId,modality,familyId,outcome,firstTry,independent,guided,targetObserved,communicationPass,valid,revision,occurredAt) VALUES(?,?,?,?,?,'WRITE',?,?,1,1,0,?,?,1,1,?)")
    .run(`e${day}`, `g${day}`, String(all(r, 'SELECT id FROM programs')[0]!.id), `p${day}`, c.item.skillId, c.item.familyId, outcome, judged ? Number(pass) : null, judged ? Number(pass) : null, when)
}
