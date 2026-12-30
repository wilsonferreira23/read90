// Pareceres, agenda, seleção e fim de programa pelo caminho real.
import assert from 'node:assert/strict'
import { setImmediate as turn } from 'node:timers/promises'
import { test, type TestContext } from 'node:test'
import type { Item } from '../../src/domain/types.ts'
import type { SessionView } from '../../src/shared/api.ts'
import { type Rig, rig } from '../fixtures/app.ts'
import { spend } from '../fixtures/clock.ts'
import { seenBefore } from '../fixtures/history.ts'
import { scenePractice, verdictFor } from '../fixtures/provider.ts'
import { begin, cmd, day, itemIn, must, play, right, submit, tomorrow, wrong } from '../fixtures/student.ts'

const open = (t: TestContext, o?: Parameters<typeof rig>[0]): Rig => { const r = rig(o); t.after(() => r.dispose()); return r }
const all = (r: Rig, sql: string, ...p: (string | number)[]) => r.app.ctx.db.prepare(sql).all(...p)
const count = (r: Rig, sql: string, ...p: (string | number)[]) => (r.app.ctx.db.prepare(sql).get(...p) as { n: number }).n
const again = (r: Rig, v: SessionView) => must(r.app.engine.getSession({ sessionId: v.sessionId }))
const itemOf = (x: SessionView) => { assert.equal(x.screen.type, 'item'); return (x.screen as Extract<SessionView['screen'], { type: 'item' }>).item }
const META = { model: 'claude-sonnet-5-6', promptVersion: 'teste' }
type Row = { id: string; presentationId: string; text: string }
const pending = (r: Rig) => all(r, `SELECT a.id, a.presentationId, a.text FROM attempts a JOIN grades g ON g.attemptId=a.id AND g.current=1 JOIN presentations p ON p.id=a.presentationId
  WHERE g.status='pending' AND p.usage='practice' ORDER BY a.submittedAt, a.id`) as unknown as Row[]
const judge = (r: Rig, a: Row, pass: boolean) => verdictFor({ item: itemIn(r.app, a.presentationId), attemptId: a.id, text: a.text }, pass)
/** Resposta aberta que o corretor local não decide. */
const free = (r: Rig) => ({
  answer: (i: { presentationId: string; responseLocale: string; options: string[] }) => ({
    text: i.options.length || i.responseLocale === 'value' ? itemIn(r.app, i.presentationId).private.examples[0]! : i.responseLocale === 'en-US' ? 'This is my own sentence for the task' : 'Minha explicação com outras palavras',
  }),
})
const state = (r: Rig) => ({
  cards: all(r, 'SELECT skillId, modality, state, dueAt FROM cards ORDER BY skillId, modality'),
  events: all(r, 'SELECT presentationId, rating, originalAt FROM review_events WHERE current=1 ORDER BY presentationId'),
  evidence: all(r, 'SELECT presentationId, outcome, firstTry, occurredAt FROM evidence WHERE current=1 ORDER BY presentationId, occurredAt, firstTry'),
  probes: all(r, 'SELECT skillId, modality, errorClass, count, decision FROM diagnostic_probes ORDER BY skillId, modality, errorClass'),
})

test('AC27 AC71 mesmo parecer duas vezes tem um efeito; ordem invertida dá o mesmo estado e não toca a questão aberta', async t => {
  const results = [], facts: unknown[] = []
  for (const reverse of [false, true]) {
    const r = open(t)
    await day(r.app, r.clock, free(r))
    tomorrow(r.clock)
    await day(r.app, r.clock, free(r))
    tomorrow(r.clock)
    const v = await play(r.app, r.clock, begin(r.app), { ...free(r), until: x => x.screen.type === 'item' && x.screen.item.mode === 'answer' && x.activeMs > 10 * 60_000 })
    const before = again(r, v)
    const list = pending(r)
    assert.ok(list.length >= 6, `pendentes: ${list.length}`)
    const { completed } = must(r.app.engine.getToday())
    for (const [i, a] of (reverse ? list.toReversed() : list).entries()) {
      const verdict = judge(r, a, list.indexOf(a) % 3 !== 0)
      r.app.engine.applyVerdict(a.id, verdict, 'ai', META)
      if (i % 2) r.app.engine.applyVerdict(a.id, verdict, 'ai', META)
    }
    assert.deepEqual(again(r, v), before, 'a questão aberta e a revisão da tela não mudam')
    assert.equal(must(r.app.engine.getToday()).completed, completed)
    assert.equal(count(r, 'SELECT MAX(revision) n FROM grades'), 2)
    assert.equal(count(r, 'SELECT COUNT(*) n FROM (SELECT presentationId FROM review_events WHERE current=1 GROUP BY presentationId HAVING COUNT(*)>1)'), 0)
    // IDs são aleatórios: compara pela posição da questão.
    const key = new Map(all(r, 'SELECT p.id, s.ordinal, p.seq FROM presentations p JOIN sessions s ON s.id=p.sessionId').map(x => [x.id, `${x.ordinal}/${x.seq}`]))
    facts.push(all(r, 'SELECT s.ordinal, m.facts FROM summaries m JOIN sessions s ON s.id=m.sessionId ORDER BY s.ordinal').map(x => ({ ...x })))
    const { lastSummary } = must(r.app.engine.getToday()), first = all(r, 'SELECT skillId FROM cards ORDER BY dueAt, skillId LIMIT 1')[0]!
    assert.ok(lastSummary!.nextReview!.includes(r.app.ctx.content.skills.find(k => k.id === first.skillId)!.label), 'a próxima revisão é a dos cartões atuais')
    results.push(JSON.parse(JSON.stringify(state(r)), (k, x) => k === 'presentationId' ? key.get(x) : x) as ReturnType<typeof state>)
  }
  const sort = (s: ReturnType<typeof state>) => ({ ...s, events: s.events.map(e => JSON.stringify(e)).sort(), evidence: s.evidence.map(e => JSON.stringify(e)).sort() })
  assert.deepEqual(sort(results[0]!), sort(results[1]!))
  assert.deepEqual(facts[0], facts[1])
})

test('AC24 contestação cria revisão, refaz só o cartão afetado e não muda a contagem de dias', async t => {
  const r = open(t)
  await day(r.app, r.clock, free(r))
  const list = pending(r).filter(a => count(r, 'SELECT guided n FROM presentations WHERE id=?', a.presentationId) === 0)
  for (const a of list) r.app.engine.applyVerdict(a.id, judge(r, a, true), 'ai', META)
  // Só a primeira resposta da data move o cartão, e só a que conta para a habilidade tem evento.
  const events = (x: Row) => count(r, 'SELECT COUNT(*) n FROM review_events WHERE presentationId=? AND current=1', x.presentationId)
  const a = list.find(x => events(x) && count(r, `SELECT COUNT(*) n FROM review_events o JOIN review_events e ON e.skillId=o.skillId AND e.modality=o.modality AND e.current=1
    WHERE o.presentationId=? AND o.current=1 AND (e.originalAt, e.presentationId) < (o.originalAt, o.presentationId)`, x.presentationId) === 0)!
  const p = r.app.ctx.db.prepare('SELECT skillId, modality FROM presentations WHERE id=?').get(a.presentationId) as { skillId: string; modality: string }
  const others = () => all(r, 'SELECT * FROM cards WHERE NOT (skillId=? AND modality=?) ORDER BY skillId, modality', p.skillId, p.modality)
  const card = () => r.app.ctx.db.prepare('SELECT state FROM cards WHERE skillId=? AND modality=?').get(p.skillId, p.modality)?.state
  const [othersBefore, cardBefore] = [others(), card()]
  assert.equal(must(r.app.engine.reviewGrade({ attemptId: a.id })).status, 'disputed')
  assert.equal(must(r.app.engine.reviewGrade({ attemptId: a.id })).status, 'disputed')
  const reject = judge(r, a, false)
  r.app.engine.applyVerdict(a.id, reject, 'dispute', META)
  r.app.engine.applyVerdict(a.id, reject, 'dispute', META)
  assert.deepEqual(all(r, 'SELECT revision, status, pass, current FROM grades WHERE attemptId=? ORDER BY revision', a.id).map(x => ({ ...x })), [
    { revision: 1, status: 'pending', pass: null, current: 0 }, { revision: 2, status: 'disputed', pass: 1, current: 0 }, { revision: 3, status: 'judged', pass: 0, current: 1 },
  ])
  assert.notEqual(card(), cardBefore)
  assert.deepEqual(others(), othersBefore)
  assert.equal(must(r.app.engine.getToday()).completed, 1)
  // É a mensagem do dia: aprovada com a forma, valia crédito; recusada, o crédito sai e não vira esquecimento.
  assert.equal(count(r, "SELECT json_extract(content,'$.evidence')='optional' n FROM presentations WHERE id=?", a.presentationId), 1)
  assert.equal(events(a), 0)
  // A pergunta que mede a habilidade continua com um evento só, agora de erro.
  const c = list.find(x => x !== a && events(x) && count(r, "SELECT json_extract(content,'$.evidence')='specific' n FROM presentations WHERE id=?", x.presentationId))!
  must(r.app.engine.reviewGrade({ attemptId: c.id }))
  r.app.engine.applyVerdict(c.id, judge(r, c, false), 'dispute', META)
  assert.deepEqual(all(r, 'SELECT rating FROM review_events WHERE presentationId=? AND current=1', c.presentationId).map(x => x.rating), ['Again'])
  assert.equal((r.app.ctx.db.prepare('SELECT text FROM attempts WHERE id=?').get(a.id) as { text: string }).text, a.text)
  // Pareceres divergentes: fora do domínio e do agendador.
  const b = list.find(x => x !== a && x !== c)!
  must(r.app.engine.reviewGrade({ attemptId: b.id }))
  r.app.engine.markInconclusive(b.id)
  r.app.engine.markInconclusive(b.id)
  assert.equal(count(r, "SELECT COUNT(*) n FROM grades WHERE attemptId=? AND status='inconclusive' AND current=1", b.id), 1)
  assert.equal(count(r, 'SELECT COUNT(*) n FROM review_events WHERE presentationId=? AND current=1', b.presentationId), 0)
  assert.equal(count(r, 'SELECT COUNT(*) n FROM grades WHERE attemptId=?', b.id), 3)
})

test('parecer que viola o contrato não grava nada', async t => {
  const r = open(t)
  await day(r.app, r.clock, free(r))
  const a = pending(r)[0]!
  const before = state(r)
  assert.throws(() => r.app.engine.applyVerdict(a.id, { ...judge(r, a, true), itemId: 'outro' }, 'ai', META))
  assert.deepEqual(state(r), before)
})

test('AC16 leitura certa nunca cria nem move cartão de escrita', async t => {
  const r = open(t)
  await day(r.app, r.clock)
  tomorrow(r.clock)
  await day(r.app, r.clock, { answer: i => i.modality === 'READ' ? { text: right(r.app, i) } : { text: 'não sei', unknown: true } })
  assert.equal(count(r, 'SELECT COUNT(*) n FROM review_events e JOIN presentations p ON p.id=e.presentationId WHERE p.modality<>e.modality'), 0)
  assert.equal(count(r, "SELECT COUNT(*) n FROM review_events e JOIN presentations p ON p.id=e.presentationId JOIN sessions s ON s.id=p.sessionId WHERE s.ordinal=2 AND e.modality='WRITE' AND e.rating<>'Again'"), 0)
  assert.ok(count(r, "SELECT COUNT(*) n FROM review_events WHERE modality='READ' AND rating='Good'") > 0)
  assert.ok(count(r, "SELECT COUNT(*) n FROM attempts WHERE kind='unknown' AND text='não sei'") > 0, 'o texto digitado fica guardado')
})

test('AC18 o erro volta depois de três itens e cinco minutos, em outra família; sem família seguida nem item repetido', async t => {
  const r = open(t, { ai: true })
  // Num treino sem a medição da semana, que toma parte do bloco de escrita.
  Object.assign(r.app.ctx.content, { check: () => [] })
  await day(r.app, r.clock)
  tomorrow(r.clock)
  const failed: { seq: number; skill: string; family: string }[] = []
  await day(r.app, r.clock, {
    answer: i => {
      const p = r.app.ctx.db.prepare('SELECT * FROM presentations WHERE id=?').get(i.presentationId) as Record<string, unknown>
      if (!failed.length && i.modality === 'WRITE' && !p.guided && !i.options.length && p.slot === 'focus') failed.push({ seq: i.seq, skill: String(p.skillId), family: String(p.familyId) })
      return { text: failed[0]?.seq === i.seq && i.assistance !== 'H4' ? wrong(r.app, i) : right(r.app, i) }
    },
  })
  const f = failed[0]!
  assert.ok(f)
  const repair = all(r, "SELECT p.* FROM presentations p JOIN sessions s ON s.id=p.sessionId WHERE s.ordinal=2 AND p.slot='repair' ORDER BY seq")[0]
  assert.ok(repair, 'o alvo volta no mesmo treino')
  assert.ok(Number(repair.seq) - f.seq > 3, 'três atividades entre o erro e a volta')
  assert.equal(repair.skillId, f.skill)
  assert.notEqual(repair.familyId, f.family)
  // Do primeiro envio errado (60 s de resposta) até o reparo.
  const spent = all(r, 'SELECT activeMs FROM presentations WHERE sessionId=? AND seq>=? AND seq<?', String(repair.sessionId), f.seq, Number(repair.seq)).reduce((n, x) => n + Number(x.activeMs), 0)
  assert.ok(spent - 60_000 >= 5 * 60_000, String(spent))
  assert.equal(count(r, 'SELECT COUNT(*) n FROM presentations'), count(r, 'SELECT COUNT(DISTINCT itemId) n FROM presentations'))
  const seq = all(r, "SELECT p.familyId, COALESCE(json_extract(p.content,'$.passageGroup'), json_extract(p.content,'$.ladder.rung')) g FROM presentations p JOIN sessions s ON s.id=p.sessionId WHERE s.ordinal=2 ORDER BY seq")
  for (const [i, x] of seq.entries()) if (i && !x.g) assert.notEqual(x.familyId, seq[i - 1]!.familyId)
  assert.equal(count(r, "SELECT COUNT(*) n FROM presentations WHERE selectionReason=''"), 0)
})

test('exercício gerado pronto vence o local do mesmo alvo; sem ele o local entra na hora; o erro repetido vai como sinal', async t => {
  const r = open(t, { ai: true })
  // Num treino sem a medição da semana, que toma parte do bloco de escrita.
  Object.assign(r.app.ctx.content, { check: () => [] })
  await day(r.app, r.clock)
  tomorrow(r.clock)
  r.provider.practice = scenePractice()
  // Só a questão que mede a habilidade vira sinal; errar texto livre não diz qual forma falhou.
  const specific = (id: string) => count(r, "SELECT json_extract(content,'$.item.private.rubric')='directed' n FROM presentations WHERE id=?", id) === 1
  const v = await day(r.app, r.clock, { answer: i => ({ text: i.modality === 'WRITE' && !i.options.length && i.attemptNo === 1 && specific(i.presentationId) ? wrong(r.app, i) : right(r.app, i) }) })
  assert.equal(v.screen.type, 'summary')
  const rows = all(r, 'SELECT p.origin, p.slot, p.seq, p.selectionReason FROM presentations p JOIN sessions s ON s.id=p.sessionId WHERE s.ordinal=2 ORDER BY seq')
  assert.equal(rows[0]!.origin, 'local', 'a primeira questão é sempre local')
  assert.ok(rows.some(x => x.origin === 'ai'), JSON.stringify(all(r, 'SELECT status, reason, COUNT(*) n FROM generated_items GROUP BY 1,2')))
  assert.ok(rows.filter(x => x.origin === 'ai').every(x => ['repair', 'focus', 'transfer', 'new'].includes(String(x.slot))))
  const signals = r.provider.calls.filter(c => c.type === 'generate').map(c => (c.req as { priorSignal: { code: string; occurrences: number } | null }).priorSignal)
  assert.equal(signals[0], null, 'uma ocorrência é só observação')
  assert.ok(signals.some(s => s?.code === 'TENSE_PAST' && s.occurrences >= 2), JSON.stringify(signals))
})

test('correção remota mostra espera fora do cronômetro; adiar segue adiante e o parecer entra depois', async t => {
  const r = open(t, { ai: true })
  let v = await play(r.app, r.clock, begin(r.app), { until: x => x.screen.type === 'item' && x.screen.item.mode === 'answer' && !x.screen.item.assessment })
  for (let i = 0; i < 40; i++) await turn()
  r.provider.hold()
  v = must(submit(r.app, v, { text: 'I am Ana and I am a good teacher' }))
  assert.equal(v.screen.type, 'waiting')
  const { activeMs } = v
  spend(r.app, r.clock, 20_000, v.sessionId, false)
  assert.equal(again(r, v).activeMs, activeMs)
  const waiting = v.screen as Extract<SessionView['screen'], { type: 'waiting' }>
  const next = must(r.app.engine.deferGrade({ ...cmd(v), presentationId: waiting.item.presentationId }))
  assert.notEqual(next.screen.type, 'waiting')
  r.provider.release()
  for (let i = 0; i < 30; i++) await turn()
  assert.deepEqual(again(r, next).screen, next.screen)
  assert.equal(count(r, "SELECT COUNT(*) n FROM grades g JOIN attempts a ON a.id=g.attemptId WHERE a.presentationId=? AND g.current=1 AND g.status='judged'", waiting.item.presentationId), 1)
})

test('AC12 fadiga: dois erros, dois controles conhecidos, pergunta e confirmação; dificuldade sozinha não corta o dia', async t => {
  for (const cause of ['tired', 'hard'] as const) {
    const r = open(t, { ai: true })
    for (let i = 0; i < 3; i++) { await day(r.app, r.clock); tomorrow(r.clock) }
    // A partir dos 40 minutos o aluno erra tudo, inclusive o que já sabia: antes de 30 min de prática o cansaço pausa, não encerra.
    let v = await play(r.app, r.clock, begin(r.app), {
      answer: (i, x) => ({ text: x.activeMs >= 40 * 60_000 ? wrong(r.app, i) : right(r.app, i) }), until: x => x.screen.type === 'fatigue-check',
    })
    assert.equal(v.screen.type, 'fatigue-check', JSON.stringify([v.screen, all(r, 'SELECT slot, COUNT(*) n FROM presentations GROUP BY slot')]))
    assert.equal(count(r, "SELECT COUNT(*) n FROM presentations WHERE slot='control'"), 2)
    v = must(r.app.engine.answerFatigue({ ...cmd(v), cause }))
    if (cause === 'hard') { assert.equal(v.status, 'ACTIVE'); continue }
    assert.equal(v.screen.type, 'summary', JSON.stringify(v.screen))
    const { summary } = v.screen as Extract<SessionView['screen'], { type: 'summary' }>
    assert.equal(summary.completionReason, 'reduced')
    assert.match(summary.subtitle, /carga foi reduzida/)
  }
})

test('AC34 AC50 dia 90 é terminal; reteste só depois de 30 dias, uma vez, sem ordinal 91', async t => {
  const r = open(t)
  const { db } = r.app.ctx
  const { programId } = must(r.app.engine.getToday())
  // Pré-condição sintética: 89 conclusões vazias; o dia 90 e o reteste correm pelo caminho real.
  const add = db.prepare(`INSERT INTO sessions(id,programId,kind,ordinal,track,status,budgetMs,timezone,startedAt,startLocalDate,completedAt,localCompletionDate,stopReason,state)
    VALUES(?,?,'day',?,'normal','COMPLETED',4200000,'America/Sao_Paulo',?,?,?,?,'complete',?)`)
  const blank = JSON.stringify({ repairs: [], fatigue: { confirmed: false }, did: { READ: true, WRITE: true } })
  for (let i = 1; i <= 89; i++) {
    const at = new Date(Date.parse('2025-10-01T12:00:00Z') + i * 86_400_000).toISOString()
    add.run(`s${i}`, programId, i, at, at.slice(0, 10), at, at.slice(0, 10), blank)
  }
  db.prepare("UPDATE programs SET startedAt='2025-10-02T12:00:00.000Z'").run()
  let v = await day(r.app, r.clock)
  assert.equal(v.screen.type, 'summary', JSON.stringify(v.screen))
  assert.equal(v.ordinal, 90)
  assert.equal(count(r, "SELECT COUNT(*) n FROM presentations WHERE usage='practice'"), 0)
  assert.ok(count(r, "SELECT COUNT(*) n FROM presentations WHERE slot LIKE 'external-%'") >= 2)
  for (const gap of [1, 5, 20]) {
    tomorrow(r.clock, gap)
    const view = must(r.app.engine.getToday())
    assert.deepEqual([view.state, view.ordinal, view.completed], ['finished', 90, 90])
    for (const kind of ['day', 'maintenance', 'followup'] as const) assert.equal(r.app.engine.startOrResume({ programId, ordinal: 90, kind }).ok, false)
  }
  tomorrow(r.clock, 4)
  const start = () => r.app.engine.startOrResume({ programId, ordinal: 90, kind: 'followup' })
  v = await play(r.app, r.clock, must(start()), { until: x => x.screen.type === 'item' && x.screen.item.position?.index === 4 })
  must(r.app.engine.pause({ ...cmd(v), reason: 'exit' }))
  r.crash()
  tomorrow(r.clock, 2)
  v = await play(r.app, r.clock, must(start()))
  assert.equal(v.screen.type, 'summary')
  assert.equal(count(r, "SELECT COUNT(*) n FROM presentations p JOIN sessions s ON s.id=p.sessionId WHERE s.kind='followup'"), 24, 'doze do núcleo, quatro casos em duas partes e a tarefa integrada')
  assert.equal(start().ok, false)
  assert.equal(count(r, 'SELECT MAX(ordinal) n FROM sessions'), 90)
  assert.equal(must(r.app.engine.getToday()).completed, 90)
})

test('leitura com tempo: some o texto, reabrir fica registrado e só a primeira pergunta guarda a medida', async t => {
  const r = open(t)
  await day(r.app, r.clock)
  let v: SessionView | null = null
  for (let i = 0; i < 6 && !v; i++) {
    tomorrow(r.clock)
    const x = await day(r.app, r.clock, { until: y => y.screen.type === 'item' && y.screen.item.timedReading })
    if (x.screen.type === 'item') v = x
  }
  assert.ok(v, 'há leitura medida na primeira semana')
  assert.ok(itemOf(v).passageEn)
  assert.equal(submit(r.app, v, { text: 'x' }).ok, false)
  spend(r.app, r.clock, 40_000, v.sessionId)
  const first = itemOf(v).presentationId
  v = must(r.app.engine.finishReading({ ...cmd(again(r, v)), presentationId: first }))
  assert.deepEqual([itemOf(v).passageEn, itemOf(v).passageHidden], [null, true])
  assert.equal(count(r, 'SELECT readingMs n FROM presentations WHERE id=?', first), 40_000)
  v = must(submit(r.app, v, { text: right(r.app, itemOf(v)) }))
  v = must(r.app.engine.nextItem(cmd(v)))
  assert.deepEqual([itemOf(v).timedReading, itemOf(v).passageHidden], [true, true])
  v = must(r.app.engine.reopenPassage({ ...cmd(v), presentationId: itemOf(v).presentationId }))
  assert.ok(itemOf(v).passageEn)
  assert.equal(count(r, 'SELECT reopened n FROM presentations WHERE id=?', itemOf(v).presentationId), 1)
})

test('clicar em nome próprio diz que é nome e não conta como ajuda', async t => {
  const r = open(t)
  const v = await play(r.app, r.clock, begin(r.app), { until: x => x.screen.type === 'item' && x.screen.item.mode === 'answer' && !x.screen.item.assessment && !!x.screen.item.passageEn })
  const p = itemOf(v)
  const c = { ...cmd(v), presentationId: p.presentationId, word: 'Otto' }
  const one = must(r.app.engine.lookupWord(c))
  assert.equal(one.notePt, 'nome de pessoa')
  assert.equal(must(r.app.engine.lookupWord(c)).notePt, 'nome de pessoa')
  assert.equal(itemOf(one.view).assistance, 'H0')
})
test('consulta de palavra conta como ajuda na questão e nas seguintes da mesma passagem', async t => {
  const r = open(t)
  // A primeira do texto do dia 2 mede a habilidade, então a ajuda aparece também na agenda.
  await day(r.app, r.clock)
  tomorrow(r.clock)
  let v = await play(r.app, r.clock, begin(r.app), { until: x => x.screen.type === 'item' && itemIn(r.app, x.screen.item.presentationId).id === 'd2-a1' })
  const p = itemOf(v)
  // O glossário é do conteúdo; aqui importa o registro da ajuda.
  r.app.ctx.content.gloss = w => `nota de ${w}`
  const [word] = p.passageEn!.match(/[a-z]{3,}/g)!
  const c = { ...cmd(v), presentationId: p.presentationId, word: word! }
  const one = must(r.app.engine.lookupWord(c))
  assert.ok(one.notePt)
  assert.equal(must(r.app.engine.lookupWord(c)).notePt, one.notePt)
  assert.equal(itemOf(one.view).assistance, 'H1')
  v = must(submit(r.app, one.view, { text: right(r.app, p) }))
  v = must(r.app.engine.nextItem(cmd(v)))
  assert.equal(itemOf(v).passageEn, p.passageEn)
  assert.equal(itemOf(v).assistance, 'H1')
  assert.equal(count(r, "SELECT COUNT(*) n FROM review_events WHERE presentationId=? AND rating='Hard'", p.presentationId), 1)
})

test('verificações de um par: a primeira fica sem correção até a resposta da segunda; depois saem as duas', async t => {
  const r = open(t, { ai: true })
  const probe = (v: SessionView) => 'item' in v.screen && count(r, "SELECT COUNT(*) n FROM presentations WHERE id=? AND slot='probe'", v.screen.item.presentationId) === 1
  let v: SessionView | null = null
  for (let i = 0; i < 24 && !v; i++) {
    const x = await day(r.app, r.clock, { until: probe })
    if (probe(x)) v = x
    else tomorrow(r.clock)
  }
  assert.ok(v, JSON.stringify(all(r, 'SELECT type, toState, COUNT(*) n FROM method_decisions GROUP BY 1,2')))
  const first = itemOf(v)
  v = must(submit(r.app, v, { text: wrong(r.app, first) }))
  assert.equal(v.screen.type, 'item')
  assert.ok(probe(v))
  const second = itemOf(v)
  assert.notEqual(second.presentationId, first.presentationId)
  assert.ok(!JSON.stringify(v).includes(first.presentationId))
  const shown: string[] = []
  v = must(submit(r.app, v, { text: right(r.app, second) }))
  for (let i = 0; i < 6 && shown.length < 2; i++) {
    if (v.screen.type === 'waiting') { for (let k = 0; k < 20; k++) await turn(); v = again(r, v) }
    assert.equal(v.screen.type, 'feedback')
    shown.push((v.screen as Extract<SessionView['screen'], { type: 'feedback' }>).item.presentationId)
    if (shown.length < 2) v = must(r.app.engine.nextItem(cmd(v)))
  }
  for (let k = 0; k < 40; k++) await turn()
  assert.deepEqual(shown, [second.presentationId, first.presentationId])
  assert.equal(count(r, "SELECT COUNT(*) n FROM method_outcomes WHERE horizon='main' AND result IN ('pass','miss')"), 2)
})

test('contradição crítica na correção local fica registrada', async t => {
  const r = open(t)
  await day(r.app, r.clock, { answer: i => ({ text: i.options.find(o => o !== right(r.app, i)) ?? wrong(r.app, i) }) })
  const rows = all(r, "SELECT g.result, p.content FROM grades g JOIN attempts a ON a.id=g.attemptId JOIN presentations p ON p.id=a.presentationId WHERE g.current=1 AND g.source='local' AND g.status='judged' AND g.pass=0 AND a.kind='answer'")
    .map(x => ({ v: JSON.parse(String(x.result)) as { criticalError: string | null }, item: (JSON.parse(String(x.content)) as { item: Item }).item })).filter(x => x.item.private.facts.some(f => f.critical))
  assert.ok(rows.length)
  assert.ok(rows.every(x => x.item.private.facts.some(f => f.critical && f.meaningPt === x.v.criticalError)))
})

test('cartões vencidos sem material novo não travam a revisão; o já visto volta só depois de sete dias', async t => {
  const r = open(t)
  await day(r.app, r.clock)
  tomorrow(r.clock, 20)
  const { content, db } = r.app.ctx, now = r.clock.now()
  const senses = content.skills.filter(k => !content.curriculum.some(d => d.skillId === k.id)).slice(0, 10)
  assert.equal(senses.length, 10)
  // Oito alvos esgotados anteontem e dois esgotados há dez dias, todos mais vencidos que os cartões do dia 1.
  for (const [i, k] of senses.entries()) for (const [v, c] of [...new Map(Array.from({ length: 40 }, (_, v) => content.review(k.id, 'READ', 's', v)!).map(c => [c.item.id, c])).values()].entries()) seenBefore(r, c, now - (i < 8 ? 2 : 10) * 86_400_000 + v * 60_000)
  db.prepare("UPDATE cards SET dueAt=? WHERE skillId IN (SELECT value FROM json_each(?))").run(new Date(now - 30 * 86_400_000).toISOString(), JSON.stringify(senses.map(k => k.id)))
  await day(r.app, r.clock)
  const served = all(r, "SELECT p.skillId, p.itemId FROM presentations p JOIN sessions s ON s.id=p.sessionId WHERE s.ordinal=2 AND p.slot='review' ORDER BY p.seq")
  const ids = served.map(x => String(x.skillId))
  assert.equal(count(r, `SELECT COUNT(*) n FROM presentations p JOIN sessions s ON s.id=p.sessionId JOIN presentations q ON q.contentHash=p.contentHash AND q.id<>p.id
    WHERE s.ordinal=2 AND p.slot='review' AND julianday(p.presentedAt)-julianday(q.presentedAt) BETWEEN 0 AND 6.99`), 0, 'nenhum enunciado repetido antes de sete dias')
  assert.ok(ids.some(id => !senses.some(k => k.id === id)), 'outros vencidos são servidos')
  assert.deepEqual(ids.filter(id => senses.slice(0, 8).some(k => k.id === id)), [], 'visto há dois dias não volta')
  assert.deepEqual(ids.filter(id => senses.slice(8).some(k => k.id === id)).sort(), senses.slice(8).map(k => k.id).sort(), 'visto há dez dias volta')
})

test('erro de prova não vira hipótese de erro nem sinal para a geração', async t => {
  const r = open(t)
  await day(r.app, r.clock, { answer: i => i.assessment ? { text: '', unknown: true } : { text: right(r.app, i) } })
  for (let i = 0; i < 3; i++) { tomorrow(r.clock); await day(r.app, r.clock) }
  const both = all(r, `SELECT DISTINCT e.skillId FROM evidence e JOIN presentations p ON p.id=e.presentationId WHERE p.usage='assessment' AND e.outcome='miss'
    AND e.skillId IN (SELECT q.skillId FROM presentations q WHERE q.usage='practice' AND q.state='DONE')`)
  assert.ok(both.length > 0, 'algum alvo errado na prova também foi praticado')
  assert.deepEqual(all(r, 'SELECT skillId, modality, count FROM diagnostic_probes'), [])
})

test('AC71 a próxima revisão do resumo acompanha pareceres que chegam depois para outro treino', async t => {
  const r = open(t)
  await day(r.app, r.clock, free(r))
  tomorrow(r.clock)
  await day(r.app, r.clock, free(r))
  const first = new Set(all(r, 'SELECT p.id FROM presentations p JOIN sessions s ON s.id=p.sessionId WHERE s.ordinal=1').map(x => x.id))
  const list = pending(r), old = list.filter(a => first.has(a.presentationId))
  const send = (xs: Row[], pass: boolean) => { for (const a of xs) r.app.engine.applyVerdict(a.id, judge(r, a, pass), 'ai', META) }
  const shown = () => must(r.app.engine.getToday()).lastSummary!.nextReview
  const { db } = r.app.ctx
  send(list.filter(a => !first.has(a.presentationId)), true)
  // Só o cartão do primeiro treino passa a vencer antes de todos.
  send(old, false)
  db.exec("UPDATE cards SET dueAt='2030-01-01T12:00:00.000Z'")
  const before = shown()
  db.prepare("UPDATE cards SET dueAt='2029-02-01T12:00:00.000Z' WHERE skillId='be.identity'").run()
  assert.notEqual(shown(), before)
  assert.match(shown()!, /01\/02/)
  assert.ok(shown()!.includes(r.app.ctx.content.skills.find(k => k.id === 'be.identity')!.label))
  assert.deepEqual(all(r, "SELECT json_extract(facts,'$.nextReview') x FROM summaries").map(x => x.x), [null, null])
})

test('AC40 questão e substituta com problema na prova: resumo avisa, Evolução não espera nota e nada vira erro', async t => {
  for (const reports of [0, 1, 2]) {
    const r = open(t)
    let v = begin(r.app)
    const { modality } = itemOf(v)
    // A reserva técnica tem uma troca por questão.
    for (let i = 0; i < reports; i++) v = must(r.app.engine.reportItem({ ...cmd(v), presentationId: itemOf(v).presentationId, reason: 'texto cortado' }))
    // Escrita aberta sem Claude: fica à espera do avaliador.
    v = await play(r.app, r.clock, v, { answer: i => i.responseLocale === 'en-US' ? free(r).answer(i) : { text: right(r.app, i) } })
    assert.equal(v.screen.type, 'summary', JSON.stringify(v.screen))
    const { summary } = v.screen as Extract<SessionView['screen'], { type: 'summary' }>
    assert.equal(summary.subtitle.includes('Uma questão da avaliação teve problema e ficou sem nota. Isso não conta como erro.'), reports === 2, summary.subtitle)
    assert.ok(summary.provisional && summary.pendingCount > 0)
    assert.equal(summary.independent.hit, summary.independent.n)
    const marks = r.app.progress.getProgress().assessments, own = marks.find(a => a.modality === modality)!, write = marks.find(a => a.modality === 'WRITE')!
    assert.deepEqual([own.scores.length, own.total], [reports === 2 ? 5 : 6, 6])
    if (reports === 2) assert.deepEqual([own.score, own.waiting], [null, false])
    else assert.deepEqual([write.score, write.waiting], [null, true])
    for (const a of marks) if (a.score !== null) assert.equal(a.waiting, false)
    assert.equal(count(r, "SELECT COUNT(*) n FROM evidence e JOIN presentations p ON p.id=e.presentationId WHERE p.usage='assessment' AND e.current=1 AND e.outcome NOT IN ('pass','pending','invalid')"), 0)
  }
})
