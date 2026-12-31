// P1: tarefa integrada dos dias 30, 60 e 90 e do reteste pelo caminho real, com SQLite, pausa, queda e correção tardia.
import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import type { SessionView } from '../../src/shared/api.ts'
import { tasks, TASK_VERSION } from '../../src/content/tasks.ts'
import { type Rig, rig } from '../fixtures/app.ts'
import { verdictFor } from '../fixtures/provider.ts'
import { begin, cmd, day, itemIn, must, play, right, submit, tomorrow } from '../fixtures/student.ts'

const open = (t: TestContext, o?: Parameters<typeof rig>[0]): Rig => { const r = rig(o); t.after(() => r.dispose()); return r }
const all = (r: Rig, sql: string, ...p: (string | number)[]) => r.app.ctx.db.prepare(sql).all(...p).map(x => ({ ...x }))
const count = (r: Rig, sql: string, ...p: (string | number)[]) => (r.app.ctx.db.prepare(sql).get(...p) as { n: number }).n
const itemOf = (x: SessionView) => { assert.equal(x.screen.type, 'item', JSON.stringify(x.screen).slice(0, 300)); return (x.screen as Extract<SessionView['screen'], { type: 'item' }>).item }
const META = { model: 'claude-sonnet-5-6', promptVersion: 'teste' }
const slotOf = (r: Rig, id: string) => (r.app.ctx.db.prepare('SELECT slot FROM presentations WHERE id=?').get(id) as { slot: string }).slot
const inTask = (r: Rig) => (v: SessionView) => v.screen.type === 'item' && slotOf(r, v.screen.item.presentationId).startsWith('task-')
const progress = (r: Rig) => r.app.progress.getProgress()

/** Pré-condição sintética: treinos anteriores vazios. O marco corre pelo caminho real. */
function at(r: Rig, ordinal: number): string {
  const { db } = r.app.ctx, { programId } = must(r.app.engine.getToday())
  const add = db.prepare(`INSERT INTO sessions(id,programId,kind,ordinal,track,status,budgetMs,timezone,startedAt,startLocalDate,completedAt,localCompletionDate,stopReason,state)
    VALUES(?,?,'day',?,'normal','COMPLETED',4200000,'America/Sao_Paulo',?,?,?,?,'complete',?)`)
  const blank = JSON.stringify({ repairs: [], fatigue: { confirmed: false }, did: { READ: true, WRITE: true } })
  for (let i = 1; i < ordinal; i++) {
    const day = new Date(Date.parse('2025-10-01T12:00:00Z') + i * 86_400_000).toISOString()
    add.run(`s${i}`, programId, i, day, day.slice(0, 10), day, day.slice(0, 10), blank)
  }
  db.prepare("UPDATE programs SET startedAt='2025-10-02T12:00:00.000Z'").run()
  return programId
}
const NEEDS: Record<number, number> = { 30: 20, 60: 20, 90: 22 }

test('P1 dias 30, 60 e 90: núcleo, quatro casos e a tarefa; o pedido de escrita só aparece depois das três respostas, com o texto à vista e sem ajuda', async t => {
  for (const ordinal of [30, 60, 90] as const) {
    const r = open(t), [main] = tasks[ordinal]
    at(r, ordinal)
    const seen: { mode: string; index: number; total: number; label: string; screen: string }[] = []
    const v = await day(r.app, r.clock, { onView: x => {
      if (!inTask(r)(x)) return
      const i = itemOf(x)
      seen.push({ mode: i.modality, index: i.position!.index, total: i.position!.total, label: x.blockLabel, screen: JSON.stringify(x) })
      assert.equal(i.passageEn, main.passage)
      assert.deepEqual([i.hints, i.hintsLeft, i.model, i.assistance], [[], 0, null, 'H0'])
      assert.equal(r.app.engine.requestHint({ ...cmd(x), presentationId: i.presentationId, grade: 1 }).ok, false)
      assert.equal(r.app.engine.lookupWord({ ...cmd(x), presentationId: i.presentationId, word: 'the' }).ok, false)
    } })
    assert.equal(v.screen.type, 'summary', JSON.stringify(v.screen))
    assert.deepEqual(seen.map(x => [x.mode, x.index, x.total, x.label]), [['READ', 1, 4, 'Ler e responder'], ['READ', 2, 4, 'Ler e responder'], ['READ', 3, 4, 'Ler e responder'], ['WRITE', 4, 4, 'Ler e responder']])
    for (const x of seen.slice(0, 3)) for (const line of main.write) assert.ok(!x.screen.includes(line), 'o pedido não aparece durante a leitura')
    for (const line of main.write) assert.ok(seen[3]!.screen.includes(line))
    assert.match(seen[3]!.screen, new RegExp(`de ${main.words[0]} a ${main.words[1]} palavras`))
    assert.equal(count(r, "SELECT COUNT(*) n FROM presentations WHERE slot='core'"), 12)
    assert.equal(count(r, "SELECT COUNT(*) n FROM presentations WHERE usage='assessment' AND slot NOT LIKE 'task-%'"), NEEDS[ordinal]!)
    assert.deepEqual(all(r, "SELECT slot FROM presentations WHERE usage='assessment' ORDER BY seq DESC LIMIT 4").map(x => x.slot), ['task-write', 'task-read', 'task-read', 'task-read'], 'a tarefa fecha a prova')
    assert.ok(v.activeMs <= 110 * 60_000)
    assert.equal(count(r, "SELECT COUNT(*) n FROM review_events e JOIN presentations p ON p.id=e.presentationId WHERE p.usage='assessment'"), 0)
    assert.equal(count(r, 'SELECT MAX(ordinal) n FROM sessions'), ordinal)
    const p = progress(r)
    assert.ok(p.assessments.every(a => a.total === 6 && a.scores.length === 6), 'a média do núcleo continua com seis notas por modalidade')
    assert.equal(p.cases.length, 4)
    assert.deepEqual(p.tasks.map(x => [x.ordinal, x.version, x.title]), [[ordinal, TASK_VERSION, main.title]])
  }
})

test('P1 prova iniciada na versão anterior termina nela, sem tarefa e sem aviso de questão perdida', async t => {
  const r = open(t)
  at(r, 30)
  const v = begin(r.app)
  // Como a 2.9 gravava: a ordem não tem a tarefa.
  const order = JSON.parse((r.app.ctx.db.prepare('SELECT questionOrder q FROM assessments').get() as { q: string }).q) as string[]
  assert.equal(order.length, 24)
  r.app.ctx.db.prepare('UPDATE assessments SET questionOrder=?').run(JSON.stringify(order.filter(id => !id.startsWith('INT'))))
  const end = await play(r.app, r.clock, v)
  assert.equal(end.screen.type, 'summary')
  assert.equal(count(r, "SELECT COUNT(*) n FROM presentations WHERE slot LIKE 'task-%'"), 0)
  assert.doesNotMatch((end.screen as Extract<SessionView['screen'], { type: 'summary' }>).summary.subtitle, /problema/)
  assert.deepEqual(progress(r).tasks, [])
})

test('P1 fechar com rascunho entre a leitura e a escrita: mesma questão, mesmo texto e mesmo ordinal no dia seguinte', async t => {
  const r = open(t)
  at(r, 60)
  let v = await play(r.app, r.clock, begin(r.app), { until: x => inTask(r)(x) && itemOf(x).modality === 'WRITE' })
  const p = itemOf(v)
  must(r.app.engine.saveDraft({ ...cmd(v), presentationId: p.presentationId, text: 'Hi Daniel! First, fill in', draftRevision: p.draftRevision + 1 }))
  r.crash()
  tomorrow(r.clock)
  const today = must(r.app.engine.getToday())
  assert.deepEqual([today.state, today.ordinal, today.completed], ['resume', 60, 59])
  assert.deepEqual(progress(r).tasks, [], 'prova em coleta não mostra resultado')
  v = begin(r.app)
  assert.deepEqual([itemOf(v).presentationId, itemOf(v).draft, itemOf(v).passageEn], [p.presentationId, 'Hi Daniel! First, fill in', tasks[60][0].passage])
  v = await play(r.app, r.clock, v)
  assert.equal(v.screen.type, 'summary')
  assert.equal(count(r, "SELECT COUNT(*) n FROM presentations WHERE slot LIKE 'task-%'"), 4)
})

test('P1 tempo do dia no fim durante a tarefa: avisa uma vez e retoma na hora o mesmo ordinal, sem repetir resposta', async t => {
  // Pessoa lenta: 680 s por parte acabam com o tempo entre a leitura e a escrita; 900 s batem no teto do treino com a questão aberta.
  for (const [seconds, answered] of [[680, 3], [900, 2]] as const) {
    const r = open(t)
    at(r, 90)
    const slow = await play(r.app, r.clock, begin(r.app), { seconds: i => i.passageEn === tasks[90][0].passage ? seconds : 200 })
    assert.equal(slow.screen.type, 'paused', JSON.stringify(slow.screen))
    assert.match((slow.screen as { reason: string }).reason, /ainda falta responder algumas questões/)
    assert.equal(count(r, "SELECT COUNT(*) n FROM presentations WHERE slot LIKE 'task-%' AND state='DONE'"), answered)
    const done = () => all(r, "SELECT id, itemId FROM presentations WHERE usage='assessment' AND state='DONE' ORDER BY seq")
    const before = done()
    if (seconds === 900) assert.equal(slow.activeMs, 110 * 60_000)
    assert.equal(must(r.app.engine.getToday()).completed, 89)
    const v = await play(r.app, r.clock, must(r.app.engine.resume(cmd(slow))))
    assert.equal(v.screen.type, 'summary', 'uma pausa só')
    assert.equal(v.ordinal, 90)
    assert.ok(v.activeMs > slow.activeMs && v.activeMs === count(r, `SELECT SUM(activeMs) n FROM activity_segments WHERE sessionId='${v.sessionId}'`), 'o tempo depois do teto conta')
    assert.deepEqual(done().slice(0, before.length), before)
    assert.equal(count(r, "SELECT COUNT(*) n FROM presentations WHERE usage='assessment'"), 26)
    assert.equal(count(r, "SELECT COUNT(DISTINCT itemId) n FROM presentations WHERE usage='assessment'"), 26)
    assert.equal(must(r.app.engine.getToday()).state, 'finished')
    assert.equal(count(r, 'SELECT MAX(ordinal) n FROM sessions'), 90)
  }
})

const reply = (r: Rig, over: { read?: string; write?: string } = {}) => ({
  answer: (i: { presentationId: string; modality: string }) => {
    const { slot } = r.app.ctx.db.prepare('SELECT slot FROM presentations WHERE id=?').get(i.presentationId) as { slot: string }
    return { text: slot === 'task-write' && over.write !== undefined ? over.write : slot === 'task-read' && over.read !== undefined ? over.read : right(r.app, i as never) }
  },
})
type Open = { id: string; presentationId: string; text: string; slot: string }
const waiting = (r: Rig) => all(r, `SELECT a.id, a.presentationId, a.text, p.slot FROM attempts a JOIN grades g ON g.attemptId=a.id AND g.current=1 JOIN presentations p ON p.id=a.presentationId
  WHERE p.slot LIKE 'task-%' AND g.status='pending' ORDER BY p.seq`) as unknown as Open[]
const grade = (r: Rig, a: Open, pass: boolean) => r.app.engine.applyVerdict(a.id, verdictFor({ item: itemIn(r.app, a.presentationId), attemptId: a.id, text: a.text }, pass), 'ai', META)

test('P1 sem conexão a tarefa fica pendente; a correção tardia fecha leitura e escrita uma vez, sem duplicar', async t => {
  const r = open(t)
  at(r, 60)
  const text = 'Hi Daniel! First, you need to complete the paper at the desk. Then bring something that shows your address. You only pay when they call you. Before you travel, write to them, so they keep your place. Which month is your trip? See you soon, and good luck with the vegetables, my friend!'
  await day(r.app, r.clock, reply(r, { read: 'uma resposta com outras palavras', write: text }))
  const list = waiting(r)
  assert.deepEqual(list.map(a => a.slot), ['task-read', 'task-read', 'task-read', 'task-write'])
  const [before] = progress(r).tasks
  assert.deepEqual([before!.pending, before!.autonomy, before!.read, before!.write, before!.reason], [true, null, { hit: 0, n: 0 }, null, 'Falta correção.'])
  for (const a of list) { grade(r, a, true); grade(r, a, true) }
  const [after] = progress(r).tasks
  assert.deepEqual([after!.pending, after!.autonomy, after!.read, after!.write, after!.reason], [false, true, { hit: 3, n: 3 }, 100, null])
  assert.deepEqual([after!.facts, after!.organization, after!.words, after!.range, after!.extended], [{ hit: 4, n: 4 }, 4, text.split(' ').length, [45, 70], true])
  assert.ok(after!.minutes > 0)
})

test('P1 núcleo alto com falha na tarefa mostra os dois resultados e nenhuma autonomia integrada', async t => {
  const r = open(t)
  at(r, 30)
  await day(r.app, r.clock, reply(r, { read: 'outra leitura', write: 'Hi Paula, Julia can not come on Thursday. Bye.' }))
  // Tudo do núcleo certo; na tarefa, uma leitura errada e a condição invertida na escrita.
  for (const a of all(r, `SELECT a.id, a.presentationId, a.text, p.slot FROM attempts a JOIN grades g ON g.attemptId=a.id AND g.current=1 JOIN presentations p ON p.id=a.presentationId WHERE g.status='pending' AND p.slot NOT LIKE 'task-%'`) as unknown as Open[]) grade(r, a, true)
  const [one, two, three, write] = waiting(r)
  grade(r, one!, true); grade(r, two!, true); grade(r, three!, false)
  const item = itemIn(r.app, write!.presentationId), ok = verdictFor({ item, attemptId: write!.id, text: write!.text }, true)
  r.app.engine.applyVerdict(write!.id, { ...ok, meaningPreserved: false, criticalError: 'Recusa a aula de quinta', factResults: ok.factResults.map((f, i) => i ? f : { ...f, result: 'contradicted' as const }), levels: { ...ok.levels!, task: 1 } }, 'ai', META)
  const p = progress(r), [task] = p.tasks
  assert.ok(p.assessments.every(a => a.score === 100), JSON.stringify(p.assessments))
  assert.deepEqual([task!.read, task!.autonomy, task!.extended], [{ hit: 2, n: 3 }, false, false])
  assert.equal(task!.reason, 'Leitura: 2 de 3 respostas certas. Escrita: Recusa a aula de quinta.')
})

test('P1 resposta curta que cumpre tudo comunica; a extensão fica à parte, e texto copiado ou repetido não a demonstra', async t => {
  const passage = tasks[30][0].passage
  const copied = `Hi Paula. ${passage.split('\n\n')[1]!} Thank you.`
  for (const write of ['Yes, Thursday at 5:30, school on Oak Street. Julia will bring water. Can we come fifteen minutes early?', copied, 'Julia can come on Thursday at five thirty. '.repeat(6)]) {
    const r = open(t)
    at(r, 30)
    await day(r.app, r.clock, reply(r, { read: 'outra leitura', write }))
    for (const a of waiting(r)) grade(r, a, true)
    const [task] = progress(r).tasks
    assert.deepEqual([task!.autonomy, task!.extended, task!.reason], [true, false, null], write)
  }
})

test('P1 texto colado na tarefa não vira autonomia', async t => {
  const r = open(t)
  at(r, 30)
  const v = await play(r.app, r.clock, begin(r.app), { ...reply(r, { read: 'outra leitura' }), until: x => inTask(r)(x) && itemOf(x).modality === 'WRITE' })
  await play(r.app, r.clock, must(submit(r.app, v, { text: 'Thursday is fine, see you there with the water', pasted: true })))
  for (const a of waiting(r)) grade(r, a, true)
  const [task] = progress(r).tasks
  assert.deepEqual([task!.autonomy, task!.reason], [false, 'Houve texto colado.'])
})

test('P1 problema técnico na leitura troca a tarefa inteira pela paralela; o resultado usa só ela', async t => {
  const r = open(t), [main, spare] = tasks[90]
  at(r, 90)
  let v = await play(r.app, r.clock, begin(r.app), { until: x => inTask(r)(x) && itemOf(x).position!.index === 2 })
  v = must(r.app.engine.reportItem({ ...cmd(v), presentationId: itemOf(v).presentationId, reason: 'texto cortado' }))
  assert.equal(itemOf(v).passageEn, spare.passage)
  assert.deepEqual([itemOf(v).position!.index, itemOf(v).position!.total], [1, 4])
  const seen: (string | null)[] = []
  v = await play(r.app, r.clock, v, { onView: x => { if (x.screen.type === 'item') seen.push(x.screen.item.passageEn) } })
  assert.equal(v.screen.type, 'summary')
  assert.ok(!seen.includes(main.passage))
  assert.doesNotMatch((v.screen as Extract<SessionView['screen'], { type: 'summary' }>).summary.subtitle, /problema/)
  assert.deepEqual(progress(r).tasks.map(x => x.title), [spare.title])
  assert.equal(count(r, "SELECT COUNT(*) n FROM presentations WHERE slot='task-write'"), 1)
})

test('P1 questão da tarefa perdida sem substituta: o resumo avisa e a tarefa fica sem conclusão, não como erro', async t => {
  const r = open(t)
  at(r, 30)
  let v = await play(r.app, r.clock, begin(r.app), { until: x => inTask(r)(x) && itemOf(x).modality === 'WRITE' })
  v = must(r.app.engine.reportItem({ ...cmd(v), presentationId: itemOf(v).presentationId, reason: 'campo travado' }))
  v = await play(r.app, r.clock, v)
  assert.equal(v.screen.type, 'summary')
  assert.match((v.screen as Extract<SessionView['screen'], { type: 'summary' }>).summary.subtitle, /Uma questão da avaliação teve problema/)
  const [task] = progress(r).tasks
  assert.deepEqual([task!.autonomy, task!.write, task!.reason], [null, null, 'Uma parte teve problema e ficou sem nota.'])
})

test('P1 reteste usa a forma paralela, compara só com o dia 90 e nunca abre o treino 91', async t => {
  for (const based of [true, false]) {
    const r = open(t), programId = at(r, 90)
    let v = begin(r.app)
    if (!based) r.app.ctx.db.exec("UPDATE assessments SET questionOrder=(SELECT json_group_array(value) FROM json_each(questionOrder) WHERE value NOT LIKE 'INT%')")
    v = await play(r.app, r.clock, v)
    assert.equal(v.screen.type, 'summary')
    tomorrow(r.clock, 30)
    const start = () => r.app.engine.startOrResume({ programId, ordinal: 90, kind: 'followup' })
    v = await play(r.app, r.clock, must(start()))
    assert.equal(v.screen.type, 'summary', JSON.stringify(v.screen))
    for (const a of waiting(r)) grade(r, a, true)
    const list = progress(r).tasks, last = list.at(-1)!
    assert.deepEqual(list.map(x => x.ordinal), based ? [90, 120] : [120])
    assert.equal(last.title, tasks.followup[0].title)
    assert.equal(last.comparison, based ? 'Dia 90: leitura 3 de 3 e pedido cumprido. Reteste: leitura 3 de 3 e pedido cumprido.' : 'O dia 90 não teve esta tarefa. Sem base para comparar.')
    assert.ok(list.slice(0, -1).every(x => x.comparison === null))
    assert.equal(start().ok, false)
    assert.equal(count(r, 'SELECT MAX(ordinal) n FROM sessions'), 90)
  }
})

test('P1 texto da tarefa nunca passa na proteção da reserva', () => {
  const r = rig()
  try {
    for (const t of Object.values(tasks).flat()) for (const s of [t.passage, t.sample]) assert.ok(r.app.ctx.content.nearReserved(s), t.id)
    assert.ok(!r.app.ctx.content.nearReserved('The purple giraffe sold umbrellas to a sleepy pirate.'))
  } finally { r.dispose() }
})
