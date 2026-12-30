// Mensagem do dia, reescrita, situação irmã e texto corrido (docs/METODO.md), só pelos comandos públicos.
import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import type { CatalogItem, GradeRequest, Verdict } from '../../src/domain/types.ts'
import type { PublicItem, SessionView } from '../../src/shared/api.ts'
import { type Rig, rig } from '../fixtures/app.ts'
import { verdictFor, WRONG } from '../fixtures/provider.ts'
import { begin, cmd, day, must, play, right, step, submit, tomorrow } from '../fixtures/student.ts'

const all = (r: Rig, sql: string, ...p: (string | number)[]) => r.app.ctx.db.prepare(sql).all(...p).map(x => ({ ...x })) as Record<string, string | number | null>[]
const slotOf = (r: Rig, i: PublicItem) => String(all(r, 'SELECT slot FROM presentations WHERE id=?', i.presentationId)[0]!.slot)
const itemOn = (v: SessionView) => { assert.equal(v.screen.type, 'item', JSON.stringify(v.screen).slice(0, 300)); return (v.screen as Extract<SessionView['screen'], { type: 'item' }>).item }
const feedbackOn = (v: SessionView) => { assert.equal(v.screen.type, 'feedback', v.screen.type); return (v.screen as Extract<SessionView['screen'], { type: 'feedback' }>).feedback }
const at = (r: Rig, slot: string) => (v: SessionView) => v.screen.type === 'item' && slotOf(r, v.screen.item) === slot
const rewrites = (r: Rig) => all(r, "SELECT * FROM presentations WHERE slot='rewrite'")
/** Treino 2, com o diagnóstico já feito. */
async function open(t: TestContext, ai = true): Promise<Rig> {
  const r = rig({ ai })
  t.after(() => r.dispose())
  await day(r.app, r.clock)
  tomorrow(r.clock)
  return r
}
const advice = (n: number, pass = true) => (req: GradeRequest): Verdict => ({
  ...verdictFor(req, pass), suggestionEn: 'SUGGESTED TEXT', issues: Array.from({ length: n }, (_, i) => ({ code: 'TENSE_PAST', quote: null, advicePt: `Ajuste ${i + 1}.` })),
})
const toMessage = (r: Rig) => play(r.app, r.clock, begin(r.app), { until: at(r, 'message') })
/** Fora do gabarito: só o Claude decide. */
const own = (r: Rig, v: SessionView) => `${right(r.app, itemOn(v))} Thanks a lot!`
const answered = async (r: Rig, v: SessionView, text?: string) => {
  v = await step(r.app, r.clock, v, text === undefined ? {} : { answer: () => ({ text }) })
  while (v.screen.type === 'waiting') v = await step(r.app, r.clock, v)
  return v
}

test('mensagem uma vez por treino e reescrita sempre, com o texto do aluno e até 2 ajustes, sem evidência nova', async t => {
  const r = await open(t)
  for (const issues of [2, 0]) {
    r.provider.judge = advice(issues)
    let v = await toMessage(r)
    const { presentationId: id, focus } = itemOn(v), text = own(r, v)
    assert.equal(focus, null)
    v = await answered(r, v, text)
    const f = feedbackOn(v)
    assert.deepEqual([f.verdict, f.next, f.suggestionEn], ['pass', 'retry', null], 'passou e mesmo assim reescreve')
    const before = [all(r, 'SELECT * FROM review_events'), all(r, 'SELECT * FROM evidence WHERE firstTry=1')]
    v = must(r.app.engine.nextItem(cmd(v)))
    const again = itemOn(v)
    assert.deepEqual([again.presentationId, again.attemptNo, again.draft, again.focus?.map(x => x.advicePt)], [id, 2, text, ['Ajuste 1.', 'Ajuste 2.'].slice(0, issues)])
    v = await answered(r, v, `${text} Thank you!`)
    assert.deepEqual([feedbackOn(v).next, feedbackOn(v).suggestionEn], ['advance', 'SUGGESTED TEXT'])
    assert.deepEqual([all(r, 'SELECT * FROM review_events'), all(r, 'SELECT * FROM evidence WHERE firstTry=1')], before)
    assert.equal(all(r, 'SELECT outcome FROM evidence WHERE presentationId=? AND current=1 AND firstTry=0', id)[0]!.outcome, 'assisted')
    v = await play(r.app, r.clock, v)
    assert.equal(v.screen.type, 'summary')
    assert.equal(all(r, "SELECT 1 FROM presentations WHERE slot='message' AND sessionId=?", v.sessionId).length, 1)
    tomorrow(r.clock)
  }
  assert.equal(rewrites(r).length, 0, 'quem já reescreveu não reescreve de novo')
})

test('contestar a reescrita não abre uma terceira tentativa', async t => {
  const r = await open(t)
  r.provider.judge = advice(1, false)
  let v = await toMessage(r)
  v = await answered(r, v, own(r, v))
  v = await answered(r, must(r.app.engine.nextItem(cmd(v))), 'Another try.')
  r.provider.hold()
  must(r.app.engine.reviewGrade({ attemptId: feedbackOn(v).attemptId }))
  v = must(r.app.engine.getSession({ sessionId: v.sessionId }))
  assert.equal(feedbackOn(v).next, 'advance')
  r.provider.release()
})

test('correção que chega durante outra atividade não mexe na tela; a reescrita entra logo depois, uma vez', async t => {
  const r = await open(t)
  r.provider.judge = advice(1)
  let v = await toMessage(r)
  const text = own(r, v), original = itemOn(v)
  r.provider.hold()
  v = await step(r.app, r.clock, v, { answer: () => ({ text }) })
  assert.equal(v.screen.type, 'waiting')
  v = await step(r.app, r.clock, v, { defer: true })
  v = await play(r.app, r.clock, v, { defer: true, until: x => x.screen.type === 'item' && x.screen.item.mode === 'answer' })
  const shown = itemOn(v)
  r.provider.release()
  for (let i = 0; i < 60; i++) await new Promise(setImmediate)
  v = must(r.app.engine.getSession({ sessionId: v.sessionId }))
  assert.deepEqual(itemOn(v), shown)
  v = await play(r.app, r.clock, v, { until: at(r, 'rewrite') })
  const again = itemOn(v)
  assert.deepEqual([again.attemptNo, again.draft, again.focus?.map(x => x.advicePt), again.instructionPt, again.passageEn], [2, text, ['Ajuste 1.'], original.instructionPt, original.passageEn])
  assert.notEqual(again.assistance, 'H0')
  const id = again.presentationId, before = all(r, 'SELECT * FROM review_events')
  // Fechar no meio da reescrita: volta igual, com o rascunho.
  must(r.app.engine.saveDraft({ presentationId: id, text: `${text} Bye.`, draftRevision: again.draftRevision }))
  r.crash()
  r.provider.judge = advice(1, false)
  v = begin(r.app)
  assert.deepEqual([itemOn(v).presentationId, itemOn(v).draft, itemOn(v).attemptNo, itemOn(v).focus], [id, `${text} Bye.`, 2, again.focus])
  v = await answered(r, v, `${text} Bye.`)
  assert.equal(feedbackOn(v).next, 'advance')
  assert.deepEqual(all(r, 'SELECT DISTINCT firstTry, outcome FROM evidence WHERE presentationId=? AND current=1', id), [{ firstTry: 0, outcome: 'assisted' }])
  assert.deepEqual(all(r, 'SELECT * FROM review_events'), before)
  assert.equal((JSON.parse(String(all(r, 'SELECT state FROM sessions WHERE id=?', v.sessionId)[0]!.state)) as { repairs: { seq: number }[] }).repairs.some(x => x.seq === again.seq), false)
  r.provider.judge = req => verdictFor(req)
  assert.equal((await play(r.app, r.clock, v)).screen.type, 'summary')
  assert.equal(rewrites(r).length, 1)
})

test('correção depois do fim do treino: a reescrita abre a prática do treino seguinte; dias sem Claude não viram fila', async t => {
  const r = await open(t)
  r.app.ctx.db.exec("UPDATE profiles SET aiMode='local'")
  const messages: string[] = []
  for (let i = 0; i < 2; i++) {
    let v = await toMessage(r)
    messages.push(itemOn(v).presentationId)
    v = await answered(r, v, own(r, v))
    const f = feedbackOn(v)
    assert.deepEqual([f.verdict, f.next, f.points.length], ['pending', 'advance', 3], 'sem Claude, a pessoa confere sozinha')
    assert.equal((await play(r.app, r.clock, v)).screen.type, 'summary')
    tomorrow(r.clock)
  }
  assert.equal(rewrites(r).length, 0)
  r.app.ctx.db.exec("UPDATE profiles SET aiMode='subscription'")
  r.crash()
  r.provider.judge = advice(1)
  for (let i = 0; i < 40; i++) { r.app.ai.kick(); await new Promise(resolve => { setTimeout(resolve, 5) }) }
  const shown = new Set<string>()
  await day(r.app, r.clock, { onView: v => { if (v.screen.type === 'item') shown.add(v.screen.item.presentationId) } })
  const list = rewrites(r)
  assert.equal(list.length, 1, 'uma por treino')
  assert.equal([...shown][0], list[0]!.id)
  assert.equal(list[0]!.itemId, all(r, 'SELECT itemId FROM presentations WHERE id=?', messages[1]!)[0]!.itemId, 'a mais recente')
})

test('situação irmã: sete dias depois, sem pista aberta, primeira tentativa com evidência própria', async t => {
  const r = await open(t)
  for (let i = 0; i < 9; i++) { await day(r.app, r.clock); tomorrow(r.clock) }
  const dates = new Map(all(r, "SELECT itemId, presentedAt FROM presentations WHERE slot='message'").map(p => [String(p.itemId), String(p.presentedAt)]))
  const later = all(r, "SELECT p.itemId, p.presentedAt, p.guided, e.outcome, e.firstTry, e.independent FROM presentations p JOIN evidence e ON e.presentationId=p.id AND e.current=1 WHERE p.slot='message-later'")
  assert.ok(later.length >= 1)
  for (const x of later) {
    const main = dates.get(String(x.itemId).replace('sister', 'main'))!
    assert.ok(Date.parse(String(x.presentedAt)) - Date.parse(main) >= 6.5 * 86_400_000, `${x.itemId}`)
    assert.deepEqual([x.guided, x.outcome, x.firstTry, x.independent], [0, 'pass', 1, 1])
  }
})

test('texto corrido: perguntas seguidas até o fim, com bloco virando, pausa vencida e app fechado; nada das próximas aparece', async t => {
  const r = await open(t)
  const base = r.app.ctx.content.practice(2, 'x').find(c => c.role === 'read')!
  const passageEn = 'Ana works at a small hotel near the beach. '.repeat(7).trim()
  const names = ['Alfa', 'Bravo', 'Charlie', 'Delta']
  const text = names.map((name, i): CatalogItem => ({
    ...base, role: 'read', seconds: 60, passageGroup: 'l2.a', explanationPt: `Explicação ${name}.`,
    item: { ...base.item, id: `l2-a${i + 1}`, day: 2, familyId: 'l2.a', public: { instructionPt: `Pergunta ${name}?`, passageEn, stimulus: null, responseLocale: 'pt-BR', options: [`Certa ${name}`, `Errada ${name}`] }, private: { ...base.item.private, exhaustive: true, examples: [`Certa ${name}`] } },
  }))
  const equip = () => { r.app.ctx.content.longReads = d => d === 2 ? { main: [text], easy: [] } : null }
  equip()
  let v = await play(r.app, r.clock, begin(r.app), { until: at(r, 'long') })
  // No primeiro mês saem duas perguntas por texto; as outras não aparecem hoje.
  for (let i = 0; i < 2; i++) {
    const item = itemOn(v)
    assert.deepEqual([item.instructionPt, item.position, item.passageEn], [`Pergunta ${names[i]}?`, { index: i + 1, total: 2 }, passageEn])
    for (const other of names.slice(i + 1)) assert.ok(!JSON.stringify(v).includes(other), other)
    if (i === 1) { r.crash(); equip(); v = begin(r.app); assert.equal(itemOn(v).presentationId, item.presentationId) }
    // Tempo de sobra para o bloco virar e a pausa vencer no meio do texto.
    v = await step(r.app, r.clock, v, { seconds: () => 170 })
    assert.equal(feedbackOn(v).next, 'advance')
    if (i === 1) r.app.ctx.db.prepare('UPDATE sessions SET breaksTaken=0, activeMs=activeMs+? WHERE id=?').run(25 * 60_000, v.sessionId)
    v = must(r.app.engine.nextItem(cmd(must(r.app.engine.getSession({ sessionId: v.sessionId })))))
  }
  assert.ok(!(v.screen.type === 'item' && slotOf(r, v.screen.item) === 'long'))
  assert.equal((await play(r.app, r.clock, v)).screen.type, 'summary')
})

test('“Ainda não sei” e texto em português na mensagem não travam o treino', async t => {
  const r = await open(t)
  let v = await toMessage(r)
  v = must(submit(r.app, v, { text: '', unknown: true }))
  assert.equal(feedbackOn(v).next, 'reconstruct')
  assert.equal((await play(r.app, r.clock, v)).screen.type, 'summary')
  tomorrow(r.clock)
  v = await toMessage(r)
  v = must(submit(r.app, v, { text: `Eu não sei escrever isso ainda ${WRONG}` }))
  assert.equal(feedbackOn(v).next, 'retry')
  assert.equal((await play(r.app, r.clock, v)).screen.type, 'summary')
  assert.equal(rewrites(r).length, 0)
})

test('pergunta aberta do texto corrido sem Claude: nunca vira erro; mostra a resposta possível e o trecho, e as seguintes seguem sem ajuda', async t => {
  const r = await open(t, false)
  const base = r.app.ctx.content.practice(2, 'x').find(c => c.role === 'read')!
  const text = [1, 2, 3].map((n): CatalogItem => ({
    ...base, role: 'read', seconds: 60, passageGroup: 'l2.a', explanationPt: `Trecho ${n}.`,
    item: { ...base.item, id: `l2-a${n}`, day: 2, familyId: 'l2.a', public: { instructionPt: `Pergunta ${n}?`, passageEn: 'Ana works at a hotel. She likes it.', stimulus: null, responseLocale: 'pt-BR', options: [] }, private: { ...base.item.private, rubric: 'facts', exhaustive: false, examples: [`Modelo ${n}.`] } },
  }))
  r.app.ctx.content.longReads = d => d === 2 ? { main: [text], easy: [] } : null
  let v = await play(r.app, r.clock, begin(r.app), { until: at(r, 'long') })
  const first = itemOn(v).presentationId
  assert.doesNotMatch(JSON.stringify(v), /Modelo|Trecho/)
  v = await step(r.app, r.clock, v, { answer: () => ({ text: 'Ela trabalha num hotel' }) })
  assert.deepEqual([feedbackOn(v).verdict, feedbackOn(v).next, feedbackOn(v).explanationPt], ['pending', 'advance', 'Resposta possível: Modelo 1. Trecho 1.'])
  v = must(r.app.engine.nextItem(cmd(v)))
  assert.deepEqual([itemOn(v).instructionPt, itemOn(v).assistance], ['Pergunta 2?', 'H0'])
  v = await step(r.app, r.clock, v, { answer: () => ({ text: 'modelo 2' }) })
  assert.equal(feedbackOn(v).verdict, 'pass')
  // O parecer chega depois: vale a primeira tentativa, feita sem ajuda, e não abre reparo.
  const { id } = all(r, 'SELECT id FROM attempts WHERE presentationId=?', first)[0]!
  r.app.engine.applyVerdict(String(id), verdictFor({ item: text[0]!.item, attemptId: String(id), text: 'Ela trabalha num hotel' }), 'ai', { model: null, promptVersion: null })
  assert.deepEqual(all(r, 'SELECT outcome, independent FROM evidence WHERE presentationId=? AND current=1', first), [{ outcome: 'pass', independent: 1 }])
  const { repairs } = JSON.parse(String(all(r, 'SELECT state FROM sessions WHERE id=?', v.sessionId)[0]!.state)) as { repairs: { familyId: string }[] }
  assert.ok(!repairs.some(x => x.familyId === 'l2.a'))
})

test('redação longa não é refeita inteira: mostra o modelo e segue; o erro volta no reparo', async t => {
  const r = await open(t)
  const { practice } = r.app.ctx.content
  r.app.ctx.content.practice = (...a) => practice(...a).map(c => c.item.modality === 'WRITE' ? { ...c, seconds: 400 } : c)
  let v = await play(r.app, r.clock, begin(r.app), { until: v => v.screen.type === 'item' && v.screen.item.modality === 'WRITE' && !['message', 'rewrite', 'demo', 'check', 'ladder'].includes(slotOf(r, v.screen.item)) })
  const { presentationId: id } = itemOn(v)
  r.provider.judge = advice(1, false)
  v = await answered(r, v, 'She want go to the market yesterday with friends.')
  assert.deepEqual([feedbackOn(v).verdict !== 'pass', feedbackOn(v).next, feedbackOn(v).suggestionEn], [true, 'advance', 'SUGGESTED TEXT'])
  must(r.app.engine.nextItem(cmd(v)))
  assert.equal(all(r, 'SELECT 1 FROM attempts WHERE presentationId=?', id).length, 1)
})

test('reescrita que não cabe no tempo de hoje fica para o treino seguinte', async t => {
  const r = await open(t)
  r.provider.judge = advice(1)
  let v = await toMessage(r)
  const { presentationId: id } = itemOn(v), text = own(r, v)
  r.app.ctx.db.prepare('UPDATE sessions SET budgetMs=activeMs+20000 WHERE id=?').run(v.sessionId)
  v = await answered(r, v, text)
  assert.equal(feedbackOn(v).next, 'advance')
  v = await play(r.app, r.clock, must(r.app.engine.nextItem(cmd(v))))
  assert.equal(v.screen.type, 'summary')
  assert.equal(rewrites(r).length, 0)
  tomorrow(r.clock)
  v = await play(r.app, r.clock, begin(r.app), { until: at(r, 'rewrite') })
  assert.deepEqual([itemOn(v).draft, itemOn(v).focus?.length], [text, 1])
  assert.equal(all(r, 'SELECT 1 FROM attempts WHERE presentationId=?', id).length, 1)
})

test('tempo que acaba na tela da correção: a reescrita não começa e fica para o treino seguinte', async t => {
  const r = await open(t)
  r.provider.judge = advice(1)
  let v = await toMessage(r)
  const { presentationId: id } = itemOn(v), text = own(r, v)
  v = await answered(r, v, text)
  assert.equal(feedbackOn(v).next, 'retry')
  r.app.ctx.db.prepare('UPDATE sessions SET budgetMs=activeMs+20000 WHERE id=?').run(v.sessionId)
  v = await play(r.app, r.clock, must(r.app.engine.nextItem(cmd(v))))
  assert.equal(v.screen.type, 'summary')
  assert.deepEqual([all(r, 'SELECT 1 FROM attempts WHERE presentationId=?', id).length, rewrites(r).length], [1, 0])
  tomorrow(r.clock)
  v = await play(r.app, r.clock, begin(r.app), { until: at(r, 'rewrite') })
  assert.equal(itemOn(v).draft, text)
})

test('ajuste apontado na mensagem volta no dia seguinte, com a frase da pessoa, e uma semana depois em outra frase', async t => {
  const r = await open(t)
  // Só a mensagem do segundo treino recebe um ajuste com trecho e versão corrigida.
  const said = 'I am here for the job. a you?', fixed = 'I am here for the job. And you? Thanks!'
  r.provider.judge = req => req.text === said ? { ...verdictFor(req), suggestionEn: fixed, issues: [{ code: 'INCOMPLETE_QUESTION', quote: 'a you?', advicePt: 'Comece com “And”.' }] } : verdictFor(req)
  await answered(r, await toMessage(r), said)
  await day(r.app, r.clock)
  for (let i = 0; i < 9; i++) { tomorrow(r.clock); await day(r.app, r.clock) }
  const back = all(r, "SELECT p.itemId, p.content, s.ordinal FROM presentations p JOIN sessions s ON s.id=p.sessionId WHERE p.slot='own-error' ORDER BY p.presentedAt")
  assert.deepEqual(back.map(x => x.ordinal), [3, 9])
  const [next, week] = back.map(x => (JSON.parse(String(x.content)) as CatalogItem).item)
  assert.equal(next!.public.stimulus, 'a you?')
  assert.deepEqual(next!.private.examples, ['And you?'])
  assert.match(next!.public.instructionPt, /Comece com “And”/)
  assert.equal(week!.public.stimulus, null, 'uma semana depois a frase certa não aparece sem pedir pista')
  assert.match(week!.public.instructionPt, /frase nova/)
})

test('texto relido sozinho é contado em inglês, sem ele na tela; o corretor recebe o texto', async t => {
  const r = await open(t), views: PublicItem[] = []
  for (let i = 0; i < 9; i++) {
    await day(r.app, r.clock, { onView: v => { if (v.screen.type === 'item' && slotOf(r, v.screen.item) === 'retell') views.push(v.screen.item) }, answer: i => ({ text: `${right(r.app, i)}${slotOf(r, i) === 'retell' ? ' I liked it.' : ''}` }) })
    tomorrow(r.clock)
  }
  const told = all(r, "SELECT p.id, p.seq, p.sessionId, p.content, s.ordinal FROM presentations p JOIN sessions s ON s.id=p.sessionId WHERE p.slot='retell'")
  assert.ok(told.length > 0)
  assert.ok(told.every(x => Number(x.ordinal) >= 8), 'só depois da primeira semana')
  assert.ok(views.every(x => x.passageEn === null && x.modality === 'WRITE' && x.responseLocale === 'en-US'))
  for (const x of told) {
    const before = all(r, 'SELECT slot, content FROM presentations WHERE sessionId=? AND seq<? ORDER BY seq DESC LIMIT 1', String(x.sessionId), Number(x.seq))[0]!
    const { passageEn } = (JSON.parse(String(before.content)) as CatalogItem).item.public, { id } = (JSON.parse(String(x.content)) as CatalogItem).item
    assert.equal(before.slot, 'long-again')
    const sent = r.provider.calls.find(c => c.type === 'grade' && (c.req as GradeRequest).item.id === id)!.req as GradeRequest
    assert.equal(sent.passageEn, passageEn)
  }
})
