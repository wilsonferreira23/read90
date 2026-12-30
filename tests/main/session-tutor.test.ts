// Professor ligado ao app, corte semanal de novidade e projeções que faltavam cobrir.
import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import type { AiResult, Item, Modality, TutorPlan, TutorProvider } from '../../src/domain/types.ts'
import type { SessionView } from '../../src/shared/api.ts'
import { noveltyCut } from '../../src/main/session/novelty.ts'
import type { Store } from '../../src/main/session/store.ts'
import { type Rig, rig } from '../fixtures/app.ts'
import { seenBefore } from '../fixtures/history.ts'
import { scenePractice } from '../fixtures/provider.ts'
import { begin, cmd, day, itemIn, must, play, right, submit, tomorrow, wrong } from '../fixtures/student.ts'
import { fakeVocab } from '../fixtures/vocab.ts'

const DAY = 86_400_000
const open = (t: TestContext, o?: Parameters<typeof rig>[0]): Rig => { const r = rig(o); t.after(() => r.dispose()); return r }
const all = (r: Rig, sql: string, ...p: (string | number)[]) => r.app.ctx.db.prepare(sql).all(...p).map(x => ({ ...x }))
const today = (r: Rig) => must(r.app.engine.getToday())
const meta = { durationMs: 1, requestedModel: 'claude-sonnet-5-6', requestedEffort: 'medium', effectiveModel: null, requestId: null }
const advice = (skillId: string, modality: Modality) => ({ skillId, modality, errorCode: null, hypothesisPt: 'Confunde a forma.', strategyPt: 'Contar o dia sem modelo.', themePt: 'Feira do bairro', reasonPt: 'Errou duas vezes.' })

test('professor: analisa depois do treino, tenta de novo no dia seguinte, e o recado e os ajustes chegam às telas', async t => {
  const r = open(t, { ai: true })
  let calls = 0
  const plan: TutorPlan = { notes: 'Boa leitura.', priorities: [], messagePt: 'Hoje você leu bem. Amanhã vamos escrever mais.', weeklyPt: null }
  Object.assign(r.provider, { reviewStudent: async (): Promise<AiResult<TutorPlan>> => ++calls === 1
    ? { ok: false, code: 'offline', retryAfterMs: null, uncertain: false, detail: '', meta: null } : { ok: true, value: plan, meta } } satisfies Pick<TutorProvider, 'reviewStudent'>)
  assert.equal(r.app.tutor.configure({ enabled: true, consent: true }), true)
  await day(r.app, r.clock)
  await play(r.app, r.clock, must(r.app.engine.getSession({ sessionId: String(all(r, 'SELECT id FROM sessions')[0]!.id) })))
  assert.equal(calls, 1)
  assert.equal(today(r).tutorMessage, null)
  tomorrow(r.clock)
  r.events.length = 0
  await play(r.app, r.clock, begin(r.app), { until: () => calls === 2 && today(r).tutorMessage !== null })
  assert.equal(today(r).tutorMessage, plan.messagePt)
  assert.ok(r.events.some(e => e.type === 'today-changed'))
  assert.ok(r.app.progress.getProgress().tutor)
  r.app.tutor.configure({ enabled: false })
  assert.equal(today(r).tutorMessage, null)
})

test('prioridade do professor só desempata: decide entre reparos iguais e não passa à frente do foco', async t => {
  const order = async (advised: string | null) => {
    const r = open(t)
    for (let i = 0; i < 4; i++) { await day(r.app, r.clock); tomorrow(r.clock) }
    r.app.tutor.priorities = () => advised ? [advice(advised, 'READ')] : []
    let v = await play(r.app, r.clock, begin(r.app), { until: x => x.blockLabel === 'Leitura' && x.screen.type === 'feedback' && x.screen.item.timedReading === false && all(r, "SELECT 1 FROM presentations WHERE sessionId=? AND slot='focus'", x.sessionId).length === 1 })
    const { db } = r.app.ctx
    const state = JSON.parse(String(all(r, 'SELECT state FROM sessions WHERE id=?', v.sessionId)[0]!.state)) as { repairs: unknown[] }
    state.repairs = ['possessive.owner', 'noun.article'].map(skillId => ({ skillId, modality: 'READ', familyId: '', seq: -99, activeMs: -1e9 }))
    db.prepare('UPDATE sessions SET state=? WHERE id=?').run(JSON.stringify(state), v.sessionId)
    v = await play(r.app, r.clock, v)
    return all(r, "SELECT skillId FROM presentations WHERE sessionId=? AND slot='repair' AND modality='READ' ORDER BY seq", v.sessionId).map(x => String(x.skillId))
  }
  const base = await order(null)
  assert.equal(base.length, 2)
  assert.deepEqual(await order(base[1]!), base.toReversed())
  assert.deepEqual(await order('past.perfect'), base, 'alvo fora da fila não entra')
})

// ---------- Corte semanal ----------
type Try = { skillId: string; modality: Modality; familyId: string; outcome: string; aboutSkill: number; guided: number; usage: string; ordinal: number | null; at: string }
/** Coorte da semana `w`: n alvos com falha e, oito dias depois, `passed` recuperados entre `seen` retestados. */
const cohort = (w: number, passed: number, n = 10, seen = n, modality: Modality = 'WRITE'): Try[] => Array.from({ length: n }, (_, i): Try[] => {
  const base = { skillId: `s${w}-${i}`, modality, aboutSkill: 1, guided: 0, usage: 'practice', ordinal: w * 7 + 1 }, at = (d: number) => new Date(Date.UTC(2026, 0, 1 + w * 7 + d)).toISOString()
  return [{ ...base, familyId: 'a', outcome: 'miss', at: at(0) }, ...(i < seen ? [{ ...base, familyId: 'b', outcome: i < passed ? 'pass' : 'miss', at: at(8) }] : [])]
}).flat()
const cut = (tries: Try[], date = '2026-12-01') => noveltyCut({ now: () => Date.parse(date), firstTries: () => tries.toSorted((a, b) => a.at < b.at ? -1 : 1) } as unknown as Store, 'p')

test('§11.1 duas coortes maduras abaixo da metade cortam dois alvos novos; coorte boa devolve um por vez', () => {
  assert.equal(cut([]), 0)
  assert.equal(cut(cohort(0, 4)), 0, 'uma só não basta')
  assert.equal(cut([...cohort(0, 4), ...cohort(1, 4)]), 2)
  assert.equal(cut([...cohort(0, 4), ...cohort(1, 5)]), 0, 'metade não é menos da metade')
  assert.equal(cut([...cohort(0, 4), ...cohort(1, 4, 9)]), 0, 'menos de dez pares')
  assert.equal(cut([...cohort(0, 4), ...cohort(1, 4, 13, 10)]), 0, 'cobertura abaixo de 80%')
  assert.equal(cut([...cohort(0, 4), ...cohort(1, 4, 10, 10, 'READ')]), 0, 'modalidades não se somam')
  assert.equal(cut([...cohort(0, 4), ...cohort(1, 4)], '2026-01-21T00:00:00Z'), 0, 'a segunda ainda não fechou')
  assert.equal(cut([...cohort(0, 4), ...cohort(1, 4)], '2026-01-22T00:00:00Z'), 2, 'fecha no 14º dia')
  assert.equal(cut([...cohort(0, 4), ...cohort(1, 4), ...cohort(2, 8)]), 1)
  assert.equal(cut([...cohort(0, 4), ...cohort(1, 4), ...cohort(2, 8), ...cohort(3, 8)]), 0)
})

test('§11.1 o corte chega ao plano, fica registrado e a vaga testa pré-requisito', async t => {
  const r = open(t)
  for (let i = 0; i < 8; i++) { await day(r.app, r.clock); tomorrow(r.clock) }
  const before = JSON.parse(String(all(r, 'SELECT limits FROM plans WHERE ordinal=8')[0]!.limits)) as { newTargets: number }
  const { content } = r.app.ctx
  tomorrow(r.clock, 30)
  const now = r.clock.now(), skills = content.skills.filter(k => k.day > 40 && content.curriculum.some(d => d.skillId === k.id)).slice(0, 20)
  for (const [i, k] of skills.entries()) for (const [n, late] of [30, 22].entries()) {
    seenBefore(r, content.review(k.id, 'WRITE', 's', n)!, now - late * DAY, { outcome: 'miss', sessionId: String(all(r, 'SELECT id FROM sessions WHERE ordinal=?', i < 10 ? 1 : 8)[0]!.id) })
  }
  // Sem vencimento, o pré-requisito não aparece no bloco de revisão: só a vaga da semana reduzida o traz.
  const focus = content.curriculum[8]!.skillId, { prerequisites } = content.skills.find(k => k.id === focus)!
  r.app.ctx.db.prepare('UPDATE cards SET dueAt=? WHERE skillId IN (SELECT value FROM json_each(?))').run(new Date(now + 30 * DAY).toISOString(), JSON.stringify(prerequisites))
  await day(r.app, r.clock)
  const limits = JSON.parse(String(all(r, 'SELECT limits FROM plans WHERE ordinal=9')[0]!.limits)) as { newTargets: number; noveltyCut: number }
  assert.equal(limits.noveltyCut, 2)
  assert.ok(limits.newTargets < before.newTargets, JSON.stringify([before, limits]))
  assert.equal(all(r, "SELECT 1 FROM change_log WHERE type='novelty-cut'").length, 1)
  const tested = all(r, "SELECT p.skillId FROM presentations p JOIN sessions s ON s.id=p.sessionId WHERE s.ordinal=9 AND p.selectionReason LIKE 'pré-requisito%'")
  assert.ok(tested.length > 0 && tested.every(x => prerequisites.includes(String(x.skillId))), JSON.stringify([prerequisites, tested]))
})

// ---------- Projeções ----------
test('item com menos de três pistas conta só as que tem; depois delas resta o exemplo', async t => {
  const r = open(t)
  let v = await play(r.app, r.clock, begin(r.app), { until: x => x.screen.type === 'item' && !x.screen.item.assessment && x.screen.item.options.length > 2 })
  assert.ok(v.screen.type === 'item')
  const id = v.screen.item.presentationId, { db } = r.app.ctx
  const content = JSON.parse(String(all(r, 'SELECT content FROM presentations WHERE id=?', id)[0]!.content)) as { item: Item }
  content.item.private.hints = ['Primeira pista.']
  db.prepare('UPDATE presentations SET content=? WHERE id=?').run(JSON.stringify(content), id)
  const item = () => { assert.ok(v.screen.type === 'item' || v.screen.type === 'feedback', v.screen.type); return v.screen.item }
  v = must(r.app.engine.getSession({ sessionId: v.sessionId }))
  assert.equal(item().hintsLeft, 1)
  v = must(submit(r.app, v, { text: item().options.find(o => o !== right(r.app, item()))! }))
  assert.deepEqual([item().hints, item().hintsLeft], [['Primeira pista.'], 1], 'o erro já mostra a pista; resta o exemplo')
  v = must(r.app.engine.requestHint({ ...cmd(v), presentationId: id, grade: 4 }))
  assert.deepEqual([item().assistance, item().hints.length, item().hintsLeft], ['H4', 1, 0])
})

test('stimulusLocale segue o idioma do enunciado', async t => {
  const r = open(t)
  const seen: { text: string; locale: string; kind: string }[] = []
  for (let i = 0; i < 3; i++) {
    await day(r.app, r.clock, { onView: v => { if (v.screen.type === 'item' && v.screen.item.stimulus) seen.push({ text: v.screen.item.stimulus, locale: v.screen.item.stimulusLocale, kind: v.screen.item.kind }) } })
    tomorrow(r.clock)
  }
  assert.deepEqual([...new Set(seen.map(x => x.locale))].sort(), ['en-US', 'pt-BR'])
  assert.ok(seen.filter(x => x.kind === 'translate').every(x => x.locale === 'pt-BR'))
  assert.deepEqual(seen.filter(x => /[ãõç]|\b(você|não|uma|está)\b/i.test(x.text) && x.locale !== 'pt-BR'), [])
  assert.deepEqual(seen.filter(x => /\b(the|is|are|she|he|they)\b/.test(x.text) && !/[ãõçáéí]/.test(x.text) && x.locale !== 'en-US'), [])
})

test('mudança no estado da IA emite as configurações atuais', async t => {
  const r = open(t, { ai: true })
  r.events.length = 0
  await r.app.ai.test(false)
  const sent = r.events.filter(e => e.type === 'settings')
  assert.ok(sent.length > 0)
  assert.deepEqual(sent.at(-1)!.type === 'settings' && sent.at(-1)!.view.ai, r.app.ai.settings())
})

test('AC21 AC49 varredura de vazamento: itens gerados, correção, resumo, palavras e leitura', async t => {
  const vocab = fakeVocab(), r = open(t, { ai: true, vocab })
  r.provider.practice = scenePractice()
  const kinds = new Set<string>()
  const scan = (v: SessionView) => {
    const s = v.screen, text = JSON.stringify(v)
    kinds.add(s.type)
    assert.doesNotMatch(text, /familyId|assignment"|"private"|rubric|exhaustive|preRecall|selectionReason|criticalErrors|distractors|recallForm|microTarget/)
    if (s.type === 'words' && !s.word.feedback) {
      const w = vocab.word(s.word.wordId)!
      if (s.word.step === 'recall') assert.ok(!text.includes(w.recallForm) && !text.includes(w.lemma))
      if (s.word.step === 'meaning') assert.ok(!text.includes(w.sentencePt) && s.word.meaningPt === null)
    }
    if (s.type !== 'item' && s.type !== 'feedback' && s.type !== 'waiting') return
    const it = itemIn(r.app, s.item.presentationId)
    if (all(r, "SELECT 1 FROM presentations WHERE id=? AND origin='ai'", s.item.presentationId).length) kinds.add(`gerado:${s.type}`)
    // O que já está no enunciado público ou foi revelado pela correção não é vazamento.
    const shown = JSON.stringify(it.public)
    const hidden = [it.private.target, ...it.private.hints.slice(s.item.hints.length), ...(s.type === 'feedback' ? [] : [...it.private.examples, ...it.private.facts.map(f => f.meaningPt)])]
    if (s.item.mode === 'exposure') return
    for (const x of hidden) {
      const raw = JSON.stringify(x).slice(1, -1)
      if (x.length > 12 && !shown.includes(raw) && s.item.attemptNo <= 1 && !(s.type === 'feedback' && s.feedback.suggestionEn)) assert.ok(!text.includes(raw), `${s.type}: ${x}`)
    }
  }
  const answer = (i: Parameters<typeof right>[1]) => ({ text: i.modality === 'WRITE' && !i.options.length && i.attemptNo === 1 && !i.assessment ? wrong(r.app, i) : right(r.app, i) })
  for (let i = 0; i < 3; i++) {
    await day(r.app, r.clock, { onView: scan, answer })
    const reading = must(r.app.engine.startReading())
    assert.doesNotMatch(JSON.stringify([reading, must(r.app.engine.endReading({ readingId: reading.readingId })), today(r)]), /"answer"|critical|"private"|familyId/)
    tomorrow(r.clock)
  }
  for (const k of ['item', 'feedback', 'summary', 'words', 'gerado:item', 'gerado:feedback']) assert.ok(kinds.has(k), k)
})
