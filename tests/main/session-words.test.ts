// Palavras no treino e leitura extra depois dele (docs/VOCABULARIO.md).
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test, type TestContext } from 'node:test'
import { needsOf } from '../../src/content/needs.ts'
import type { Item } from '../../src/domain/types.ts'
import { createVocab } from '../../src/content/vocab/index.ts'
import type { PublicWord, ReadingView, SessionView } from '../../src/shared/api.ts'
import { type Rig, rig } from '../fixtures/app.ts'
import { localDate } from '../../src/domain/calendar.ts'
import { newCard } from '../../src/domain/scheduler.ts'
import { restingWords } from '../../src/main/session/words.ts'
import { spend } from '../fixtures/clock.ts'
import { begin, cmd, day, must, play, tomorrow, wordKey } from '../fixtures/student.ts'
import { fakeVocab } from '../fixtures/vocab.ts'

const open = (t: TestContext): Rig => { const r = rig({ vocab: fakeVocab() }); t.after(() => r.dispose()); return r }
const all = (r: Rig, sql: string, ...p: (string | number)[]) => r.app.ctx.db.prepare(sql).all(...p).map(x => ({ ...x }))
const count = (r: Rig, sql: string, ...p: (string | number)[]) => (r.app.ctx.db.prepare(sql).get(...p) as { n: number }).n
const wordOf = (v: SessionView) => { assert.equal(v.screen.type, 'words', JSON.stringify(v.screen)); return (v.screen as Extract<SessionView['screen'], { type: 'words' }>).word }
const answer = (r: Rig, v: SessionView, text: string, unknown = false) => r.app.engine.answerWord({ ...cmd(v), wordId: wordOf(v).wordId, text, unknown })
const today = (r: Rig) => must(r.app.engine.getToday())
const isWords = (v: SessionView) => v.screen.type === 'words'

test('palavras abrem a prática: apresentar, escolher o sentido e, em outro dia, escrever; dia de prova só depois da prova', async t => {
  const r = open(t)
  const seen: PublicWord[] = []
  const watch = (v: SessionView) => {
    if (v.screen.type !== 'words') return
    assert.equal(count(r, "SELECT COUNT(*) n FROM presentations WHERE usage='assessment' AND state='OPEN'"), 0)
    assert.ok(v.screen.position.index <= v.screen.position.total)
    if (!v.screen.word.feedback) seen.push(v.screen.word)
  }
  assert.equal((await day(r.app, r.clock, { onView: watch })).screen.type, 'summary')
  assert.equal(count(r, "SELECT COUNT(*) n FROM presentations WHERE slot='core'"), 12)
  const first = [...new Map(seen.map(w => [`${w.wordId}/${w.step}`, w])).values()]
  assert.deepEqual([first.filter(w => w.step === 'present').length, first.filter(w => w.step === 'meaning').length], [11, 12], 'cognata entra só na verificação')
  assert.equal(seen.some(w => w.step === 'recall'), false)
  assert.equal(count(r, 'SELECT COUNT(*) n FROM vocab_cards'), 12)
  for (let i = 0; i < 5; i++) { tomorrow(r.clock); await day(r.app, r.clock) }
  const recalled = all(r, `SELECT e.wordId, MIN(substr(e.at,1,10)) d, (SELECT MIN(substr(m.at,1,10)) FROM vocab_events m WHERE m.wordId=e.wordId AND m.step='meaning') m FROM vocab_events e WHERE step='recall' GROUP BY 1`)
  assert.ok(recalled.length >= 8, String(recalled.length))
  for (const x of recalled) assert.ok(String(x.d) > String(x.m))
  assert.equal(count(r, "SELECT COUNT(*) n FROM vocab_events WHERE step='recall' AND wordId='v5'"), 0, 'cognata não pede escrita')
})

test('resposta certa não sai antes de responder; o retorno mostra; erro volta antes do acerto', async t => {
  const r = open(t)
  let v = await play(r.app, r.clock, begin(r.app), { until: x => isWords(x) && wordOf(x).step === 'meaning' })
  const w = wordOf(v)
  assert.deepEqual([w.meaningPt, w.sentencePt, w.feedback, w.options.length], [null, null, null, 4])
  assert.ok(w.options.includes(wordKey(r.app, w)))
  const odd = answer(r, v, 'fora da lista')
  assert.equal(!odd.ok && odd.errorCode, 'INVALID_INPUT')
  v = must(answer(r, v, w.options.find(o => o !== wordKey(r.app, w))!))
  assert.deepEqual(wordOf(v).feedback, { correct: false, answer: wordKey(r.app, w), meaningPt: wordKey(r.app, w) })
  const twice = answer(r, v, w.options[0]!)
  assert.equal(!twice.ok && twice.errorCode, 'NOT_ALLOWED')
  await play(r.app, r.clock, must(r.app.engine.nextItem(cmd(v))))
  const due = (id: string) => String(all(r, 'SELECT dueAt FROM vocab_cards WHERE wordId=?', id)[0]!.dueAt)
  assert.ok(due(w.wordId) < due('v11'))
  tomorrow(r.clock, 5)
  v = await play(r.app, r.clock, begin(r.app), { until: x => isWords(x) && wordOf(x).step === 'recall' })
  const q = wordOf(v), key = wordKey(r.app, q)
  assert.equal(q.lemma, null)
  assert.match(q.sentenceEn, /___/)
  assert.ok(!JSON.stringify(v).includes(key.slice(0, -1)))
  v = must(answer(r, v, ` ${key.toUpperCase()} `))
  assert.equal(wordOf(v).feedback?.correct, true)
  v = await play(r.app, r.clock, must(r.app.engine.nextItem(cmd(v))), { until: x => isWords(x) && wordOf(x).step === 'recall' })
  v = must(answer(r, v, '', true))
  assert.equal(wordOf(v).feedback?.correct, false)
})

test('palavras: idempotência por commandId, retomada depois de queda e nenhum efeito fora do vocabulário', async t => {
  const r = open(t)
  let v = await play(r.app, r.clock, begin(r.app), { until: isWords })
  const before = count(r, 'SELECT COUNT(*) n FROM evidence')
  const input = { ...cmd(v), wordId: wordOf(v).wordId, text: '', unknown: false }
  const one = must(r.app.engine.answerWord(input))
  assert.deepEqual(must(r.app.engine.answerWord(input)), one)
  assert.equal(count(r, 'SELECT COUNT(*) n FROM vocab_events'), 1)
  const other = r.app.engine.answerWord({ ...input, wordId: 'v9' })
  assert.equal(!other.ok && other.errorCode, 'CONFLICT')
  const stale = r.app.engine.answerWord({ ...input, commandId: 'novo' })
  assert.equal(!stale.ok && stale.errorCode, 'STALE_REVISION')
  assert.notEqual(wordOf(one).wordId, input.wordId, 'apresentação segue direto')
  v = await play(r.app, r.clock, one, { until: x => isWords(x) && !!wordOf(x).feedback })
  const mid = v.screen
  r.crash()
  assert.equal(today(r).state, 'resume')
  v = begin(r.app)
  assert.deepEqual(v.screen, mid)
  v = await play(r.app, r.clock, v, { until: x => x.screen.type === 'item' })
  assert.equal(count(r, 'SELECT COUNT(*) n FROM evidence'), before)
  assert.equal(count(r, "SELECT COUNT(*) n FROM presentations WHERE usage='practice'"), 1)
  assert.equal(count(r, 'SELECT COUNT(*) n FROM review_events'), 0)
  assert.equal(count(r, 'SELECT SUM(activeMs) n FROM activity_segments'), v.activeMs)
})

const MIN = 60_000, DAY = 86_400_000
/** Cartões vencidos extras, a partir da palavra 100. */
function overdue(r: Rig, n: number, prefix = 'v'): void {
  const { db } = r.app.ctx, past = new Date(r.clock.now() - MIN).toISOString(), later = new Date(r.clock.now() + 90 * DAY).toISOString()
  db.prepare('UPDATE vocab_cards SET dueAt=?').run(later)
  for (let i = 100; i < 100 + n; i++) db.prepare("INSERT INTO vocab_cards(programId,wordId,introducedAt,state,dueAt,schedulerVersion) SELECT programId,?,introducedAt,state,?,'x' FROM vocab_cards LIMIT 1").run(`${prefix}${i}`, past)
}
type Words = { queue: { id: string; step: string }[]; spentMs?: number }
const wordsState = (r: Rig) => (JSON.parse(String(all(r, "SELECT state FROM sessions ORDER BY startedAt DESC, rowid DESC LIMIT 1")[0]!.state)) as { words: Words }).words
/** Pré-condição sintética: treinos vazios até o dia anterior; o dia pedido corre pelo caminho real. */
function reach(r: Rig, ordinal: number, reason = 'complete'): void {
  const { programId } = today(r)
  const state = JSON.stringify({ repairs: [], fatigue: { confirmed: false }, did: { READ: true, WRITE: true } })
  for (let i = 1; i < ordinal; i++) {
    const at = new Date(r.clock.now() - (ordinal - i) * DAY).toISOString()
    r.app.ctx.db.prepare(`INSERT INTO sessions(id,programId,kind,ordinal,track,status,budgetMs,timezone,startedAt,startLocalDate,completedAt,localCompletionDate,stopReason,state)
      VALUES(?,?,'day',?,'normal','COMPLETED',4200000,'America/Sao_Paulo',?,?,?,?,?,?)`).run(`s${i}`, programId, i, at, at.slice(0, 10), at, at.slice(0, 10), i === ordinal - 1 ? reason : 'complete', state)
  }
}

test('palavras novas: 12 com até 40 vencidas, 6 de 41 a 80, nenhuma acima de 80; vencidas primeiro', async t => {
  for (const [due, fresh] of [[40, 12], [41, 6], [80, 6], [81, 0]] as const) {
    const r = open(t)
    await day(r.app, r.clock)
    tomorrow(r.clock)
    overdue(r, due)
    begin(r.app)
    const { queue } = wordsState(r)
    assert.ok(queue.slice(0, due).every(x => Number(x.id.slice(1)) >= 100), 'vencidas primeiro')
    assert.equal(new Set(queue.slice(due).map(x => x.id)).size, fresh, `${due} vencidas`)
  }
})

/** Perfil que já estudou as palavras até `day` na versão anterior: nenhuma das que ganharam prioridade, salvo as que ele já tinha. */
function migrated(r: Rig, day: number, due: number, cognates = 0): Set<string> {
  const v = createVocab(), { db } = r.app.ctx, { programId } = today(r)
  const old = JSON.parse(readFileSync(new URL('../content/vocab-dias-2.9.json', import.meta.url), 'utf8')) as Record<string, number>
  const mine = [...Object.keys(old).filter(id => old[id]! < day / 2), ...Array.from({ length: 23 }, (_, i) => v.words(i + 1)).flat().filter(w => w.id.startsWith('g-')).map(w => w.id)].slice(0, 200)
  assert.ok(mine.length > due)
  const past = new Date(r.clock.now() - MIN).toISOString(), later = new Date(r.clock.now() + 90 * DAY).toISOString()
  const put = (id: string, at: string) => db.prepare("INSERT INTO vocab_cards VALUES(?,?,'2026-01-01T00:00:00.000Z',?,?,'x')").run(programId, id, JSON.stringify({ stability: 5, difficulty: 5, dueAt: at, reps: 1 }), at)
  mine.forEach((id, i) => put(id, i < due ? past : later))
  Array.from({ length: cognates }, (_, i) => v.cognates!(5 + Math.floor(i / 7))[i % 7]!).forEach(w => put(w.id, past))
  return new Set(mine)
}

test('perfil migrado: uma das palavras antecipadas por treino, depois das 12 ou 6 novas e nenhuma com a fila cheia, sem tocar nos cartões que já existem', async t => {
  const v = createVocab()
  for (const cognates of [0, 21]) for (const [due, fresh] of [[40, 13], [41, 7], [80, 7], [81, 0]] as const) {
    const r = rig({ vocab: v }); t.after(() => r.dispose())
    reach(r, 50)
    const mine = migrated(r, 50, due, cognates), rows = () => all(r, 'SELECT wordId, dueAt, state, introducedAt FROM vocab_cards ORDER BY wordId')
    const before = rows()
    begin(r.app)
    const { queue } = wordsState(r), plain = queue.filter(q => !q.id.startsWith('k-')), ids = [...new Set(plain.map(q => q.id))], news = ids.filter(id => !mine.has(id))
    const name = `${due} vencidas, ${cognates} cognatos`
    assert.equal(news.length, fresh, name)
    const early = news.filter(id => v.word(id)!.early)
    assert.equal(early.length, Math.min(1, fresh), name)
    assert.ok(news.slice(news.length - early.length).every(id => early.includes(id)), 'a antecipada vem depois das outras novas')
    assert.deepEqual(early, early.toSorted((a, b) => v.word(a)!.day - v.word(b)!.day))
    assert.deepEqual(rows(), before, name)
    // Uma palavra não entra duas vezes: nova só com cartão ausente.
    assert.equal(ids.length, due + fresh, name)
    const log = JSON.parse(String(all(r, "SELECT detail FROM change_log WHERE type='words'")[0]!.detail)) as { due: number; slots: number; taken: number; presented: number; written: number; essentialLate: string[] }
    assert.deepEqual([log.due, log.slots, log.taken, log.presented, log.written], [due, fresh - early.length, 12 - fresh + early.length, mine.size, 0], name)
    assert.ok(log.essentialLate.includes('v-hungry') && !log.essentialLate.some(id => mine.has(id)), name)
  }
})

test('palavra guardada na leitura continua à frente das antecipadas, e sorry não volta para quem já tem o cartão', async t => {
  const r = rig({ vocab: createVocab() }); t.after(() => r.dispose())
  reach(r, 50)
  migrated(r, 50, 0)
  const { programId } = today(r), { db } = r.app.ctx
  db.exec('PRAGMA foreign_keys=OFF')
  db.prepare("INSERT INTO vocab_saved(programId,wordId,readingId,at) VALUES(?,?,'r1',?)").run(programId, 'v-horse', '2026-01-02T00:00:00.000Z')
  db.prepare("INSERT INTO vocab_cards VALUES(?,'v-sorry','2026-01-01T00:00:00.000Z','{}','2090-01-01T00:00:00.000Z','x')").run(programId)
  begin(r.app)
  const ids = [...new Set(wordsState(r).queue.map(q => q.id))]
  assert.equal(ids[0], 'v-horse')
  assert.ok(!ids.includes('v-sorry'))
})

test('depois do primeiro acerto na escrita, a palavra volta em outra frase, sem modelo, e a fila guarda qual', async t => {
  const r = rig({ vocab: createVocab() }); t.after(() => r.dispose())
  for (let i = 0; i < 3; i++) { if (i) tomorrow(r.clock); await day(r.app, r.clock) }
  const w = createVocab().word('v-sister')!, frames: string[] = []
  assert.equal(count(r, "SELECT COUNT(*) n FROM vocab_cards WHERE wordId='v-sister'"), 1, 'entra até o terceiro treino')
  for (let i = 0; i < 2; i++) {
    r.app.ctx.db.prepare("UPDATE vocab_cards SET dueAt=CASE wordId WHEN 'v-sister' THEN '2020-01-01T00:00:00.000Z' ELSE '2090-01-01T00:00:00.000Z' END").run()
    tomorrow(r.clock)
    let v = await play(r.app, r.clock, begin(r.app), { until: x => isWords(x) && wordOf(x).wordId === 'v-sister' && wordOf(x).step === 'recall' })
    if (i) { r.crash(); v = begin(r.app) }
    frames.push(wordOf(v).sentenceEn)
    assert.equal(wordOf(v).lemma, null)
    v = must(answer(r, v, 'sister'))
    assert.equal(wordOf(v).feedback?.correct, true)
    await play(r.app, r.clock, must(r.app.engine.nextItem(cmd(v))))
  }
  assert.deepEqual(frames, [w.recallEn, w.again!.en].map(x => x.replace('sister', '___')))
})

test('frase do treino com palavra ainda não ensinada: a primeira pista traz o sentido, e usar a pista tira o crédito de independência', async t => {
  const r = rig({ vocab: createVocab() }); t.after(() => r.dispose())
  const glossed = (v: SessionView) => v.screen.type === 'item' && v.screen.item.kind === 'translate' && !v.screen.item.assessment && !v.screen.item.ladder
  let seen = 0
  const watch = (v: SessionView) => {
    if (!glossed(v) || v.screen.type !== 'item') return
    const { item } = JSON.parse(String(all(r, 'SELECT content FROM presentations WHERE id=?', v.screen.item.presentationId)[0]!.content)) as { item: Item }
    const taught = new Set(all(r, 'SELECT wordId FROM vocab_cards').map(x => String(x.wordId)))
    const missing = needsOf(item).filter(n => !(n.id && taught.has(n.id)) && !n.id?.startsWith('g-'))
    for (const n of missing) { seen++; assert.ok(item.private.hints[0]!.includes(`${n.en} = ${n.pt}`), `${item.id}: ${n.en}`) }
    assert.equal(v.screen.item.hints.length > 0, v.screen.item.assistance !== 'H0')
  }
  for (let i = 0; i < 3; i++) { await day(r.app, r.clock, { onView: watch }); tomorrow(r.clock) }
  assert.ok(seen > 0)
  const v = await play(r.app, r.clock, begin(r.app), { until: x => glossed(x) && x.screen.type === 'item' && x.screen.item.hints.length === 0 && x.screen.item.hintsLeft > 0 })
  assert.equal(v.screen.type, 'item')
  if (v.screen.type !== 'item') return
  const helped = must(r.app.engine.requestHint({ ...cmd(v), presentationId: v.screen.item.presentationId, grade: 1 }))
  assert.equal(helped.screen.type === 'item' && helped.screen.item.assistance, 'H1')
})

test('palavras somam até dezoito minutos ao treino, sem tirar tempo da prática', async t => {
  const practice = []
  for (const vocab of [null, fakeVocab()]) {
    const r = rig({ vocab })
    t.after(() => r.dispose())
    await day(r.app, r.clock)
    tomorrow(r.clock)
    if (vocab) overdue(r, 120)
    const v = await day(r.app, r.clock)
    assert.equal(v.screen.type, 'summary')
    const spent = vocab ? wordsState(r).spentMs! : 0
    if (vocab) assert.ok(spent > 18 * MIN - 20_000 && spent <= 18 * MIN, String(spent))
    assert.ok(Math.abs(v.budgetMs - 70 * MIN - spent) < 1000, String(v.budgetMs))
    const n = (sql: string) => count(r, `SELECT COUNT(*) n FROM presentations WHERE sessionId=? AND ${sql}`, v.sessionId)
    practice.push({ active: v.activeMs - spent, review: n("slot='review'"), read: n("modality='READ'"), write: n("modality='WRITE'") })
  }
  const [without, withWords] = practice as [typeof practice[0], typeof practice[0]]
  assert.ok(withWords!.active >= without!.active - MIN, JSON.stringify(practice))
  for (const k of ['review', 'read', 'write'] as const) assert.ok(withWords![k] >= without![k] - 1, JSON.stringify(practice))
})

test('queda no meio das palavras: a posição e o tempo já gasto continuam contando para os dezoito minutos', async t => {
  const r = open(t)
  await day(r.app, r.clock)
  tomorrow(r.clock)
  overdue(r, 120)
  const v = await play(r.app, r.clock, begin(r.app), { until: x => x.activeMs >= 4 * MIN })
  const { screen } = v
  r.crash()
  tomorrow(r.clock)
  assert.deepEqual(begin(r.app).screen, screen)
  const w = await play(r.app, r.clock, must(r.app.engine.getSession({ sessionId: v.sessionId })), { until: x => x.screen.type === 'item' })
  assert.ok(w.activeMs > 18 * MIN - 20_000 && w.activeMs <= 18 * MIN, String(w.activeMs))
})

test('visita curta e treino depois de carga reduzida ficam com seis minutos de palavras', async t => {
  for (const short of [true, false]) {
    const r = open(t)
    await day(r.app, r.clock)
    tomorrow(r.clock)
    overdue(r, 85)
    if (!short) r.app.ctx.db.prepare("UPDATE sessions SET stopReason='reduced'").run()
    if (!short) assert.equal(today(r).activeMinutes, 76)
    const v = await play(r.app, r.clock, begin(r.app, short), { until: x => x.screen.type === 'item' })
    assert.ok(v.activeMs > 6 * MIN - 20_000 && v.activeMs <= 6 * MIN, String(v.activeMs))
    if (!short) continue
    const end = await play(r.app, r.clock, v)
    assert.equal(end.screen.type, 'paused')
    assert.ok(end.activeMs < 45 * MIN, 'a visita curta não cresce')
  }
})

test('palavra errada em quatro dias distintos sai por 14 dias e volta como apresentação', async t => {
  const wrongOn = (days: number[], extra: { step: string; day: number }[] = []) => async (now: number) => {
    const r = open(t)
    await day(r.app, r.clock)
    const { db } = r.app.ctx, base = r.clock.now()
    tomorrow(r.clock, now)
    const { sessionId, programId } = all(r, 'SELECT id sessionId, programId FROM sessions')[0] as { sessionId: string; programId: string }
    const put = (step: string, d: number, i: number) => db.prepare('INSERT INTO vocab_events VALUES(?,?,?,?,?,?,?,?,?,?)')
      .run(`e${i}`, `x${i}`, programId, sessionId, 'v0', step, '', step === 'present' ? null : 0, step === 'present' ? null : 'Again', new Date(base + d * DAY + i).toISOString())
    for (const [i, e] of [...days.map(d => ({ step: 'recall', day: d })), ...extra].entries()) put(e.step, e.day, i)
    db.prepare("UPDATE vocab_cards SET dueAt=CASE wordId WHEN 'v0' THEN '2020-01-01T00:00:00.000Z' ELSE '2090-01-01T00:00:00.000Z' END").run()
    const resting = () => [...restingWords(db, programId, localDate(r.clock.now(), 'America/Sao_Paulo'))]
    return { r, resting, steps: () => { begin(r.app); return wordsState(r).queue.filter(x => x.id === 'v0').map(x => x.step) } }
  }
  const four = [1, 2, 3, 4]
  assert.deepEqual((await wrongOn([1, 2, 3, 3, 3])(5)).steps(), ['recall'], 'três dias não bastam')
  assert.deepEqual((await wrongOn(four)(5)).steps(), [])
  const last = await wrongOn(four)(17), back = await wrongOn(four)(18)
  assert.deepEqual([last.resting(), last.steps(), back.resting()], [['v0'], [], []])
  assert.deepEqual(back.steps(), ['present', 'meaning'])
  assert.deepEqual((await wrongOn(four, [{ step: 'present', day: 18 }])(18)).steps(), ['meaning'], 'reapresentada, falta escolher o sentido')
  assert.deepEqual((await wrongOn(four, [{ step: 'present', day: 18 }, { step: 'meaning', day: 18 }, { step: 'recall', day: 20 }])(21)).steps(), ['recall'], 'a contagem recomeça')
  const v = await play(back.r.app, back.r.clock, begin(back.r.app))
  assert.equal(v.screen.type, 'summary')
  assert.equal(String(all(back.r, "SELECT step FROM vocab_events WHERE wordId='v0' ORDER BY at DESC, rowid DESC LIMIT 1")[0]!.step), 'meaning')
})

test('Hoje mostra o tempo real por tipo de dia, e nenhum passa de 110 minutos ativos', async t => {
  for (const [ordinal, active, label] of [[2, 88, '1h33 com pausas'], [7, 110, '2h com pausas'], [30, 110, '2h com pausas'], [90, 110, '2h com pausas']] as const) {
    const r = open(t)
    reach(r, ordinal)
    const { programId } = today(r), state = JSON.stringify({})
    for (let i = 0; i < 120; i++) r.app.ctx.db.prepare("INSERT INTO vocab_cards VALUES(?,?,'2026-01-01T00:00:00.000Z',?,'2020-01-01T00:00:00.000Z','x')").run(programId, `v${i}`, state)
    const x = today(r)
    assert.deepEqual([x.activeMinutes, x.durationLabel], [active, label], `dia ${ordinal}`)
    assert.equal(x.blocks.reduce((n, b) => n + b.minutes, 0), active)
    assert.ok(x.blocks.some(b => /palavras/i.test(b.title)))
    assert.equal(new Set(x.blocks.map(b => b.kind)).size, x.blocks.length)
    assert.equal(begin(r.app).budgetMs, active * MIN)
    assert.deepEqual([today(r).activeMinutes, today(r).remainingMinutes], [active, active])
  }
  const none = rig({ vocab: null })
  t.after(() => none.dispose())
  assert.equal(today(none).activeMinutes, 90)
})

test('intensivo: 95 min com as palavras dentro, coberturas cumpridas e leitura extra ou medição inteira de 15 min', async t => {
  for (const [ordinal, kind] of [[17, 'daily'], [32, 'check']] as const) for (const full of [false, true]) {
    const r = open(t), { db } = r.app.ctx
    reach(r, ordinal)
    const { programId } = today(r)
    for (let i = 0; i < 120; i++) db.prepare("INSERT INTO vocab_cards VALUES(?,?,'2026-01-01T00:00:00.000Z',?,'2020-01-01T00:00:00.000Z','x')").run(programId, `v${i}`, newCard(0).state)
    const x = today(r)
    assert.deepEqual([x.track, x.activeMinutes, x.durationLabel], ['intensive', 95, '1h45 com pausas'])
    assert.deepEqual(x.blocks.map(b => [b.title, b.minutes]), [['Palavras', 15], ['Leitura e interpretação', 35], ['Escrita e correção', 45]])
    let v = begin(r.app)
    assert.equal(v.budgetMs, 95 * MIN)
    if (full) {
      v = await play(r.app, r.clock, v, { until: y => y.activeMs >= 50 * MIN && y.screen.type === 'feedback' })
      const add = 94 * MIN - v.activeMs
      db.prepare('UPDATE sessions SET activeMs=activeMs+? WHERE id=?').run(add, v.sessionId)
      db.prepare('UPDATE activity_segments SET activeMs=activeMs+? WHERE rowid=(SELECT MIN(rowid) FROM activity_segments WHERE sessionId=?)').run(add, v.sessionId)
      v = must(r.app.engine.getSession({ sessionId: v.sessionId }))
    }
    v = await play(r.app, r.clock, v)
    assert.equal(v.screen.type, 'summary')
    assert.equal(v.budgetMs, 95 * MIN)
    // A última atividade começa se couber no previsto; o aluno do teste leva 75 s nas previstas para 60.
    assert.ok(v.activeMs <= 95 * MIN + 15_000 && (!full || v.activeMs >= 94 * MIN), String(v.activeMs / MIN))
    assert.ok(['complete', 'budget'].includes(String(all(r, 'SELECT stopReason FROM sessions ORDER BY ordinal DESC LIMIT 1')[0]!.stopReason)))
    // Treino que acaba antes dos 95 min deixa mais tempo para ler; a medição é sempre de 15.
    const free = kind === 'check' ? 15 * MIN : Math.min(30 * MIN, 110 * MIN - v.activeMs)
    assert.deepEqual([today(r).extraReading?.kind, today(r).extraReading?.minutes], [kind, Math.floor(free / MIN)])
    assert.equal(must(r.app.engine.startReading()).budgetMs, free)
  }
})

test('intensivo sem palavras volta a 95 min de prática; palavras que acabam cedo devolvem o tempo', async t => {
  const r = open(t), { db } = r.app.ctx
  reach(r, 17)
  const { programId } = today(r)
  const later = new Date(r.clock.now() + 90 * DAY).toISOString()
  for (let i = 0; i < 17 * 12; i++) db.prepare("INSERT INTO vocab_cards VALUES(?,?,'2026-01-01T00:00:00.000Z',?,?,'x')").run(programId, `v${i}`, newCard(0).state, later)
  const x = today(r)
  assert.deepEqual(x.blocks.map(b => [b.title, b.minutes]), [['Leitura e interpretação', 42], ['Escrita e correção', 53]])
  assert.equal(x.activeMinutes, 95)
  db.prepare("UPDATE vocab_cards SET dueAt='2020-01-01T00:00:00.000Z' WHERE wordId IN ('v0','v1','v2','v3','v4','v5','v6','v7')").run()
  const v = await play(r.app, r.clock, begin(r.app), { until: y => y.screen.type === 'item' })
  const s = JSON.parse(String(all(r, 'SELECT state FROM sessions ORDER BY ordinal DESC LIMIT 1')[0]!.state)) as { wordsMs: number; words: { spentMs: number } }
  assert.deepEqual([v.budgetMs, s.wordsMs], [95 * MIN, s.words.spentMs])
  assert.ok(s.wordsMs > 0 && s.wordsMs < 3 * MIN)
})

test('dia de prova longo: palavras depois da prova, até o teto de 110 min, e o dia conclui', async t => {
  // 100 min de prova no dia 30: 24 questões de 250 s, com a tarefa integrada. Acima do teto, tests/main/session-task.test.ts.
  for (const [ordinal, seconds] of [[7, 60], [30, 60], [30, 250], [90, 60], [90, 240]] as const) {
    const r = open(t)
    reach(r, ordinal)
    await day(r.app, r.clock, { seconds: () => seconds, until: x => x.screen.type === 'words' })
    const from = must(r.app.engine.getToday())
    assert.equal(from.state, 'resume', `dia ${ordinal}, ${seconds} s`)
    assert.equal(count(r, "SELECT COUNT(*) n FROM presentations WHERE usage='assessment' AND state='OPEN'"), 0)
    const steps = new Set<string>()
    const v = await play(r.app, r.clock, begin(r.app), { onView: x => { if (x.screen.type === 'words') steps.add(x.screen.word.step) } })
    assert.equal(v.screen.type, 'summary', `dia ${ordinal}: ${JSON.stringify(v.screen)}`)
    assert.ok(steps.has('present'))
    assert.ok(count(r, 'SELECT SUM(activeMs) n FROM activity_segments') <= 110 * MIN)
  }
})

test('teto de 110 min atingido numa palavra encerra o dia de prova em vez de adiá-lo', async t => {
  const r = open(t)
  reach(r, 30)
  const v = await day(r.app, r.clock, { until: x => x.screen.type === 'words' })
  assert.equal(v.screen.type, 'words')
  r.app.ctx.db.prepare('UPDATE activity_segments SET activeMs=activeMs+? WHERE rowid=(SELECT MIN(rowid) FROM activity_segments)').run(110 * MIN - 20_000 - v.activeMs)
  r.app.ctx.db.prepare('UPDATE sessions SET activeMs=?').run(110 * MIN - 20_000)
  spend(r.app, r.clock, 60_000, v.sessionId)
  assert.equal(must(r.app.engine.getSession({ sessionId: v.sessionId })).screen.type, 'summary')
  assert.equal(today(r).completed, 30)
})

test('manutenção revisa palavras vencidas e não traz novas', async t => {
  const r = open(t)
  await day(r.app, r.clock)
  tomorrow(r.clock, 6)
  const x = today(r), steps = new Set<string>()
  const v = await play(r.app, r.clock, must(r.app.engine.startOrResume({ programId: x.programId, ordinal: x.ordinal, kind: 'maintenance' })), { onView: y => { if (y.screen.type === 'words') steps.add(y.screen.word.step) } })
  assert.equal(v.screen.type, 'summary')
  assert.deepEqual([...steps].sort(), ['meaning', 'recall'])
  assert.equal(count(r, 'SELECT COUNT(*) n FROM vocab_cards'), 12)
})

test('acervo real: seis dias com as palavras e leituras de verdade, sem mostrar a resposta antes', async t => {
  const r = rig({ vocab: createVocab() })
  t.after(() => r.dispose())
  const steps = new Set<string>()
  const watch = (v: SessionView) => {
    if (v.screen.type !== 'words' || v.screen.word.feedback) return
    const w = v.screen.word
    steps.add(w.step)
    if (w.step === 'recall') assert.ok(w.sentenceEn.includes('___') && !w.sentenceEn.toLowerCase().split(/[^a-z']+/).includes(wordKey(r.app, w).toLowerCase()), w.sentenceEn)
    if (w.step === 'meaning') assert.equal(new Set(w.options).size, 4)
  }
  for (let i = 0; i < 6; i++) {
    assert.equal((await day(r.app, r.clock, { onView: watch })).screen.type, 'summary')
    const v = must(r.app.engine.startReading())
    assert.deepEqual([v.kind, v.questions.length], [i === 1 ? 'check' : 'daily', 0])
    assert.ok(v.paragraphs.length > 0)
    assert.equal(must(r.app.engine.endReading({ readingId: v.readingId })).questions.length, i === 1 ? 6 : 0)
    tomorrow(r.clock)
  }
  assert.deepEqual([...steps].sort(), ['meaning', 'present', 'recall'])
})

// ---------- Leitura extra ----------
const beats = (r: Rig, id: string, ms: number, alive = true) => {
  for (let left = ms; left > 0; left -= 5000) {
    r.clock.advance(5000)
    if (alive) must(r.app.engine.readingBeat({ readingId: id }))
    r.app.engine.tick()
  }
}

test('leitura diária: só depois do treino, uma por data, glossário, tempo com foco e batimento, sem tocar em sessions', async t => {
  const r = open(t)
  assert.equal(today(r).extraReading, null)
  const early = r.app.engine.startReading()
  assert.equal(!early.ok && early.errorCode, 'NOT_ALLOWED')
  await day(r.app, r.clock)
  const sessions = all(r, 'SELECT * FROM sessions')
  assert.deepEqual(today(r).extraReading, { minutes: 15, kind: 'daily', status: 'available' })
  const v = must(r.app.engine.startReading())
  assert.deepEqual([v.status, v.kind, v.activeMs, v.budgetMs, v.questions, v.result], ['reading', 'daily', 0, 30 * 60_000, [], null])
  assert.equal(must(r.app.engine.startReading()).readingId, v.readingId)
  beats(r, v.readingId, 60_000)
  const active = () => count(r, 'SELECT activeMs n FROM readings')
  assert.equal(active(), 60_000)
  r.app.engine.lifecycle('blur')
  beats(r, v.readingId, 60_000)
  assert.equal(active(), 60_000, 'sem foco não conta, mesmo com batimento')
  r.app.engine.lifecycle('focus')
  must(r.app.engine.readingBeat({ readingId: v.readingId }))
  beats(r, v.readingId, 5 * 60_000, false)
  assert.equal(active(), 120_000, 'só até um minuto depois do último sinal')
  must(r.app.engine.readingBeat({ readingId: v.readingId }))
  r.app.engine.lifecycle('suspend')
  r.clock.advance(3_600_000)
  r.app.engine.lifecycle('resume')
  must(r.app.engine.readingBeat({ readingId: v.readingId }))
  assert.equal(active(), 120_000, 'sono não conta')
  beats(r, v.readingId, 5000)
  assert.equal(active(), 125_000, 'depois de acordar volta a contar')
  assert.equal(must(r.app.engine.readingLookup({ readingId: v.readingId, word: 'street' })).notePt, 'rua')
  const none = r.app.engine.readingLookup({ readingId: v.readingId, word: 'zzz' })
  assert.equal(!none.ok && none.errorCode, 'NOT_FOUND')
  assert.equal(today(r).extraReading?.status, 'open')
  r.crash()
  assert.equal(must(r.app.engine.startReading()).activeMs, 125_000)
  const end = must(r.app.engine.endReading({ readingId: v.readingId }))
  assert.equal(end.status, 'done')
  assert.deepEqual(must(r.app.engine.endReading({ readingId: v.readingId })), end)
  assert.equal(today(r).extraReading?.status, 'done')
  assert.equal(must(r.app.engine.startReading()).status, 'done')
  assert.deepEqual(all(r, 'SELECT * FROM sessions'), sessions)
  assert.equal(count(r, 'SELECT COUNT(*) n FROM readings'), 1)
})

test('leitura respeita o que resta dos 110 minutos e soma no teto da data', async t => {
  const r = open(t)
  await day(r.app, r.clock)
  const { db } = r.app.ctx
  const add = (ms: number) => db.prepare('UPDATE activity_segments SET activeMs=activeMs+? WHERE rowid=(SELECT MIN(rowid) FROM activity_segments)').run(ms)
  add(102 * 60_000 - count(r, 'SELECT SUM(activeMs) n FROM activity_segments'))
  assert.equal(today(r).extraReading?.minutes, 8)
  const v = must(r.app.engine.startReading())
  assert.equal(v.budgetMs, 8 * 60_000)
  beats(r, v.readingId, 12 * 60_000)
  assert.equal(count(r, 'SELECT activeMs n FROM readings'), 8 * 60_000)
  db.prepare('DELETE FROM readings').run()
  add(7 * 60_000)
  assert.deepEqual(today(r).extraReading, { minutes: 0, kind: 'daily', status: 'full' })
  assert.equal(r.app.engine.startReading().ok, false)
})

test('medição: texto some, sem glossário, seis respostas fechadas, resultado só no fim e gabarito nunca', async t => {
  const r = open(t)
  await day(r.app, r.clock)
  tomorrow(r.clock)
  await day(r.app, r.clock)
  assert.equal(today(r).extraReading?.kind, 'check')
  const views: ReadingView[] = []
  let v = must(r.app.engine.startReading())
  views.push(v)
  assert.deepEqual(v.questions, [])
  const look = r.app.engine.readingLookup({ readingId: v.readingId, word: 'street' })
  assert.equal(!look.ok && look.errorCode, 'NOT_ALLOWED')
  const ids = Array.from({ length: 6 }, (_, i) => `q${i}`)
  const soon = r.app.engine.answerReading({ readingId: v.readingId, answers: ids.map(id => ({ id, option: 0 })) })
  assert.equal(!soon.ok && soon.errorCode, 'NOT_ALLOWED')
  v = must(r.app.engine.endReading({ readingId: v.readingId }))
  views.push(v)
  assert.deepEqual([v.status, v.paragraphs, v.questions.length, v.result], ['questions', [], 6, null])
  for (const answers of [[], [{ id: 'q0', option: 0 }], ids.map(id => ({ id, option: 9 })), ids.map(() => ({ id: 'q0', option: 0 })), 'x']) {
    const bad = r.app.engine.answerReading({ readingId: v.readingId, answers: answers as never })
    assert.equal(!bad.ok && bad.errorCode, 'INVALID_INPUT')
  }
  const answers = ids.map((id, i) => ({ id, option: i === 5 ? null : i % 3 }))
  v = must(r.app.engine.answerReading({ readingId: v.readingId, answers }))
  views.push(v)
  assert.deepEqual([v.status, v.result], ['done', { hit: 5, n: 6 }])
  assert.deepEqual(must(r.app.engine.answerReading({ readingId: v.readingId, answers })), v)
  const changed = r.app.engine.answerReading({ readingId: v.readingId, answers: ids.map(id => ({ id, option: 0 })) })
  assert.equal(!changed.ok && changed.errorCode, 'CONFLICT')
  assert.doesNotMatch(JSON.stringify(views), /"answer"|critical/)
  assert.deepEqual(all(r, 'SELECT hits, total FROM readings'), [{ hits: 5, total: 6 }])
})

test('manutenção e jornada nova não abrem leitura; leitura de outra jornada é recusada', async t => {
  const r = open(t)
  await day(r.app, r.clock)
  const v = must(r.app.engine.startReading())
  tomorrow(r.clock)
  const x = today(r)
  await play(r.app, r.clock, must(r.app.engine.startOrResume({ programId: x.programId, ordinal: x.ordinal, kind: 'maintenance' })))
  assert.equal(today(r).extraReading, null)
  must(r.app.engine.newProgram({ confirm: 'NOVA JORNADA' }))
  assert.equal(today(r).extraReading, null)
  for (const res of [r.app.engine.readingBeat({ readingId: v.readingId }), r.app.engine.endReading({ readingId: v.readingId })]) assert.equal(!res.ok && res.errorCode, 'NOT_FOUND')
})

test('blocos prontos: entram antes das palavras raras, dentro das 12 vagas, e a lacuna pede o bloco inteiro', async t => {
  const base = fakeVocab(), block = {
    ...base.word('v500')!, id: 'c-1', lemma: "I'm on my way", rank: 0, day: 1, cognate: false, form: "I'm on my way", sentenceEn: "I'm on my way to your house.",
    recallForm: "I'm on my way", recallEn: "Wait there. I'm on my way!",
  }
  const vocab = { ...base, words: (d: number) => d === 1 ? [block, ...base.words(1)] : base.words(d), word: (id: string) => id === 'c-1' ? block : base.word(id) }
  const r = rig({ vocab })
  t.after(() => r.dispose())
  await day(r.app, r.clock)
  const first = all(r, 'SELECT wordId FROM vocab_cards').map(x => x.wordId)
  assert.deepEqual([first.length, first.includes('c-1'), first.includes('v11')], [12, true, false])
  tomorrow(r.clock, 4)
  let v = await play(r.app, r.clock, begin(r.app), { until: x => isWords(x) && wordOf(x).wordId === 'c-1' })
  assert.deepEqual([wordOf(v).step, wordOf(v).sentenceEn, wordOf(v).lemma], ['recall', 'Wait there. ___!', null])
  v = must(answer(r, v, 'I’m on my way'))
  assert.equal(wordOf(v).feedback?.correct, true)
})

const withCognates = () => {
  const base = fakeVocab(), make = (n: number) => ({ ...base.word(`v${n}`)!, id: `k-${n}`, lemma: `cog${n}`, cognate: true, readOnly: true as const })
  return { ...base, cognates: (d: number) => Array.from({ length: 7 }, (_, i) => make(d * 7 + i)), word: (id: string) => id.startsWith('k-') ? make(Number(id.slice(2))) : base.word(id) }
}
test('cognatos: sete por dia depois das palavras, só pelo sentido, sem ocupar as 12 vagas; vencidas cortam o lote', async t => {
  for (const [due, lot] of [[40, 7], [41, 3], [80, 3], [81, 0]] as const) {
    const r = rig({ vocab: withCognates() })
    t.after(() => r.dispose())
    await day(r.app, r.clock)
    tomorrow(r.clock)
    overdue(r, due)
    begin(r.app)
    const { queue } = wordsState(r), k = queue.filter(x => x.id.startsWith('k-'))
    assert.deepEqual([k.length, k.every(x => x.step === 'meaning'), queue.slice(0, queue.length - lot).some(x => x.id.startsWith('k-'))], [lot, true, false], `${due} vencidas`)
  }
})

test('cognatos vencidos ficam depois das palavras e não tiram vaga delas', async t => {
  const r = rig({ vocab: withCognates() })
  t.after(() => r.dispose())
  await day(r.app, r.clock)
  tomorrow(r.clock)
  overdue(r, 45, 'k-')
  begin(r.app)
  const ids = wordsState(r).queue.map(x => x.id), at = ids.findIndex(x => x.startsWith('k-'))
  assert.equal(new Set(ids.slice(0, at)).size, 12)
  assert.deepEqual([ids.slice(at).every(x => x.startsWith('k-')), ids.length - at], [true, 48], '45 vencidos e 3 novos')
})

test('família aparece só no retorno, sem a palavra que ainda vai ser perguntada', async t => {
  const base = fakeVocab(), family = [{ form: 'derived', meaningPt: 'derivada' }, { form: base.word('v3')!.lemma, meaningPt: 'sentido 3' }]
  const word = (id: string) => id === 'v0' ? { ...base.word(id)!, family } : base.word(id)
  const r = rig({ vocab: { ...base, word, words: d => base.words(d).map(w => word(w.id)!) } })
  t.after(() => r.dispose())
  let v = await play(r.app, r.clock, begin(r.app), { until: x => isWords(x) && wordOf(x).wordId === 'v0' && wordOf(x).step === 'meaning', onView: x => assert.doesNotMatch(JSON.stringify(x), /derivada/) })
  assert.doesNotMatch(JSON.stringify(v), /derivada/)
  v = must(answer(r, v, wordKey(r.app, wordOf(v))))
  assert.deepEqual(wordOf(v).feedback?.family, [family[0]])
})

test('leitura extra: até 30 min no que sobra dos 110; nos treinos 1 a 14 sugere 15 sem travar; o dia já está completo', async t => {
  for (const [ordinal, trained, suggested, limit] of [[13, 80, 15, 30], [15, 70, 30, 30], [15, 80, 30, 30], [15, 90, 20, 20], [15, 95, 15, 15]] as const) {
    const r = open(t), { db } = r.app.ctx
    reach(r, ordinal)
    assert.equal((await day(r.app, r.clock)).screen.type, 'summary')
    const label = `treino ${ordinal}, ${trained} min`
    db.prepare('UPDATE activity_segments SET activeMs=activeMs+? WHERE rowid=(SELECT rowid FROM activity_segments ORDER BY activeMs DESC LIMIT 1)').run(trained * MIN - count(r, 'SELECT SUM(activeMs) n FROM activity_segments'))
    const before = all(r, 'SELECT * FROM sessions')
    assert.deepEqual(today(r).extraReading, { minutes: suggested, kind: 'daily', status: 'available' }, label)
    const x = must(r.app.engine.startReading())
    assert.deepEqual([x.budgetMs, today(r).extraReading?.minutes], [limit * MIN, suggested], label)
    beats(r, x.readingId, 35 * MIN)
    assert.equal(count(r, 'SELECT SUM(activeMs) n FROM readings'), limit * MIN, label)
    must(r.app.engine.endReading({ readingId: x.readingId }))
    assert.deepEqual([today(r).extraReading?.status, must(r.app.engine.readingChoices())], ['done', []], label)
    assert.deepEqual(all(r, 'SELECT * FROM sessions'), before, 'ler não muda o treino')
  }
})

test('escrita da palavra: a pista do começo aparece na pergunta e some no retorno', async t => {
  const base = fakeVocab(), hinted = (w: ReturnType<typeof base.word>) => w && { ...w, recallPt: `${w.recallPt} (começa com “w”)` }
  const r = rig({ vocab: { ...base, word: id => hinted(base.word(id)), words: d => base.words(d).map(w => hinted(w)!) } })
  t.after(() => r.dispose())
  await day(r.app, r.clock)
  tomorrow(r.clock, 5)
  let v = await play(r.app, r.clock, begin(r.app), { until: x => isWords(x) && wordOf(x).step === 'recall' })
  const asked = wordOf(v).sentencePt!
  assert.match(asked, / \(começa com “w”\)$/)
  v = must(answer(r, v, wordKey(r.app, wordOf(v))))
  assert.equal(wordOf(v).sentencePt, asked.replace(' (começa com “w”)', ''))
})
