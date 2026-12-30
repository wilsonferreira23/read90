import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'
import type { AssessmentItem, Assistance, CatalogItem, Item, Modality, Outcome, Verdict } from '../../src/domain/types.ts'
import { createProgress } from '../../src/main/data/progress.ts'
import { catalogItem, DAY, T0, template, World } from './world.ts'

let w: World
beforeEach(() => { w = new World() })
afterEach(() => { w.dispose() })
const iso = (ms: number) => new Date(ms).toISOString()
const view = () => createProgress(w.ctx(), w.adaptive).getProgress()
const evidence = (id: string) => createProgress(w.ctx(), w.adaptive).getEvidence(id)!

type Put = {
  content: CatalogItem | AssessmentItem; slot?: string; outcome?: Outcome; score?: number | null; status?: string; at?: number; ms?: number; guided?: boolean; text?: string; assistance?: Assistance
  verdict?: Partial<Verdict>; source?: string; readingMs?: number; reopened?: boolean; kind?: string; pasted?: boolean
}
let n = 0
/** Mesmas colunas que o motor de sessão grava (docs/pedidos/3.md). */
function put(sessionId: string, o: Put): string {
  const id = 'q' + ++n, item: Item = o.content.item, outcome = o.outcome ?? 'pass', at = o.at ?? (w.now += 60_000)
  const status = o.status ?? (outcome === 'pending' ? 'pending' : outcome === 'invalid' ? 'invalid' : 'judged')
  const score = status !== 'judged' ? null : o.score !== undefined ? o.score : outcome === 'pass' ? 100 : 0
  w.insert('presentations', {
    id, sessionId, seq: n, itemId: item.id, itemVersion: '1', content: JSON.stringify(o.content), contentHash: 'h', origin: 'local', slot: o.slot ?? 'focus', skillId: item.skillId, modality: item.modality, familyId: item.familyId,
    difficulty: item.difficulty, usage: item.usage, guided: Number(!!o.guided), state: 'DONE', readingMs: o.readingMs ?? null, reopened: Number(!!o.reopened), activeMs: o.ms ?? 60_000, presentedAt: iso(at - 30_000),
  })
  w.insert('attempts', { id: 'a' + id, presentationId: id, attemptNo: 1, submissionId: id, text: o.text ?? 'minha resposta', kind: o.kind ?? 'answer', assistanceAtSubmit: o.assistance ?? (outcome === 'assisted' ? 'H1' : 'H0'), pasted: Number(!!o.pasted), spentMs: o.ms ?? 60_000, submittedAt: iso(at), payloadHash: 'h' })
  const verdict: Verdict = { version: '1', itemId: item.id, attemptId: 'a' + id, status: 'judged', targetObserved: outcome === 'pass', meaningPreserved: true, factResults: [], criticalError: null, levels: null, issues: [], feedbackPt: 'Parecer.', suggestionEn: 'SOLUCAO', ...o.verdict }
  w.insert('grades', { id: 'g' + id, attemptId: 'a' + id, revision: 1, status, source: o.source ?? 'local', score, pass: score === null ? null : Number(outcome === 'pass'), rubricVersion: 'r', result: JSON.stringify(verdict), createdAt: iso(at) })
  w.insert('evidence', { id: 'e' + id, gradeId: 'g' + id, programId: 'prog', presentationId: id, skillId: item.skillId, modality: item.modality, familyId: item.familyId, outcome, firstTry: 1, independent: 1, guided: Number(!!o.guided), targetObserved: Number(outcome === 'pass'), valid: 1, revision: 1, occurredAt: iso(at) })
  return id
}
const exam = (id: string, modality: Modality, part: AssessmentItem['part'], caseId: string | null = null): AssessmentItem => {
  const { item } = catalogItem(id, { modality })
  return { item: { ...item, usage: 'assessment' }, band: 1, part, caseId, caseTitle: caseId && 'Agenda', seconds: 100, source: null }
}
function assessment(ordinal: number, status: string): string {
  const s = w.start(ordinal)
  w.insert('assessments', { id: 'x' + ordinal, programId: 'prog', sessionId: s, ordinal, formId: 'P' + ordinal, protocolVersion: '1', status, questionOrder: '[]', createdAt: iso(w.now) })
  return s
}

test('AC61 AC23 perfil vazio: nenhuma estatística inventada', () => {
  const p = view()
  assert.deepEqual([p.completed, p.calendarDays, p.activeMinutes, p.assessments, p.cases, p.weekly, p.report, p.days, p.skills], [0, 0, 0, [], [], null, null, [], []])
  assert.deepEqual(p.formats, [])
  for (const m of p.practice) for (const r of [m.autonomy, m.h0, m.help, m.transfer, m.retention]) assert.deepEqual([r.hit, r.n, !!r.note], [0, 0, true])
  assert.equal(p.practice[0]!.retention.note, 'Aguardando revisão')
  assert(p.speed.every(s => s.median === null && s.n === 0) && p.yields.every(y => y.perHour === null && y.note === 'Amostra insuficiente'))
  assert.deepEqual(p.followup, { available: false, availableOn: null, status: 'none' })
})

test('AC23 dez oportunidades: 60% de autonomia e 75% sem ajuda; leitura e escrita separadas; prova fora', () => {
  const s = w.start(2)
  const outcomes: Outcome[] = [...Array<Outcome>(6).fill('pass'), 'miss', 'miss', 'assisted', 'assisted', 'pending', 'invalid']
  outcomes.forEach((outcome, i) => put(s, { content: catalogItem('i' + i), outcome }))
  put(s, { content: catalogItem('demo'), outcome: 'assisted', guided: true })
  put(s, { content: catalogItem('r', { modality: 'READ' }) })
  const [read, write] = view().practice
  assert.deepEqual([write!.autonomy.hit, write!.autonomy.n, write!.h0.hit, write!.h0.n, write!.help.hit], [6, 10, 6, 8, 2])
  assert.deepEqual([read!.autonomy.hit, read!.autonomy.n, read!.autonomy.note], [1, 1, 'Amostra pequena'])
  assert.deepEqual(view().pending, { waiting: 1, disputed: 0, inconclusive: 0 })
  w.finish(2)
  const p = view()
  assert.deepEqual([p.completed, p.calendarDays], [1, 1])
})

test('AC20 AC23 retenção exige sete dias sem contato com o alvo', () => {
  const s = w.start(2)
  put(s, { content: catalogItem('a'), at: T0 + 2 * DAY })
  put(s, { content: catalogItem('b'), at: T0 + 5 * DAY })
  put(s, { content: catalogItem('c'), at: T0 + 12 * DAY + 60_000 })
  const { retention, transfer } = view().practice[1]!
  assert.deepEqual([retention.hit, retention.n], [1, 1])
  assert.deepEqual([transfer.hit, transfer.n], [2, 2])
})

test('AC21 AC23 prova em coleta não aparece nem revela julgamento; média só com as seis notas', () => {
  const s = assessment(7, 'open')
  for (let i = 0; i < 6; i++) put(s, { content: exam('w' + i, 'WRITE', 'core'), slot: 'core', outcome: i < 3 ? 'pass' : 'miss' })
  assert.deepEqual(view().assessments, [])
  for (const e of evidence(s).entries) assert.deepEqual([e.verdict, e.score, e.explanation, e.canDispute, e.answer], ['pending', null, null, false, 'minha resposta'])
  w.db.exec("UPDATE assessments SET status='collected'")
  assert.deepEqual(view().assessments.find(a => a.modality === 'WRITE'), { ordinal: 7, date: iso(w.now).slice(0, 10), modality: 'WRITE', score: 50, scores: [100, 100, 100, 0, 0, 0], judged: 6, total: 6, waiting: false })
  assert.equal(evidence(s).entries[0]!.verdict, 'pass')
  w.db.exec("UPDATE grades SET status='pending', score=NULL WHERE id=(SELECT MIN(id) FROM grades)")
  const a = view().assessments.find(x => x.modality === 'WRITE')!
  assert.deepEqual([a.score, a.judged, a.total, a.waiting], [null, 5, 6, true])
  assert.doesNotMatch(JSON.stringify([view(), evidence(s)]), /SOLUCAO/)
})

test('AC22 casos: vereditos do §10 e detalhe crítico', () => {
  const s = assessment(30, 'graded')
  const pair = (id: string, read: Partial<Put>, write: Partial<Put>) => {
    put(s, { content: exam(id + 'r', 'READ', 'case-read', id), slot: 'case-read', ...read })
    put(s, { content: exam(id + 'w', 'WRITE', 'case-write', id), slot: 'case-write', ...write })
  }
  pair('C1', {}, {})
  pair('C2', {}, { outcome: 'miss', score: 20 })
  pair('C3', { outcome: 'miss', score: 50 }, { outcome: 'miss', score: 60 })
  pair('C4', { outcome: 'miss', score: 50 }, { outcome: 'miss', score: 40 })
  pair('C5', {}, { outcome: 'pending' })
  pair('C6', {}, { outcome: 'miss', score: 80, verdict: { criticalError: 'Trocou o horário' } })
  pair('C7', { outcome: 'miss', score: 0, verdict: { factResults: [{ id: 'f1', result: 'contradicted' }] } }, {})
  assert.deepEqual(view().cases.map(c => [c.caseId, c.verdict, c.criticalDetail]), [
    ['C1', 'Fez sozinho', null], ['C2', 'Parcial', null], ['C3', 'Parcial', null], ['C4', 'Ainda em prática', null], ['C5', 'Sem evidência', null],
    ['C6', 'Ainda em prática', 'Trocou o horário'], ['C7', 'Ainda em prática', 'Detalhe perdido: fato'],
  ])
})

test('AC60 velocidade no histórico: detalhe crítico errado e entrega com ajuda não entram', () => {
  const read = (day: number, criticalOk: boolean) => {
    const s = w.start(day)
    for (let i = 0; i < 4; i++) {
      const c = catalogItem(`t${day}-${i}`, { modality: 'READ' })
      c.passageGroup = 'g' + day
      c.item.public.passageEn = 'word '.repeat(100)
      c.item.private.facts[0]!.critical = i === 0
      put(s, { content: c, slot: 'timed-read', outcome: i === 0 && !criticalOk ? 'miss' : 'pass', ...(i === 0 ? { readingMs: 60_000 * (day - 1) } : {}) })
    }
    put(s, { content: catalogItem('tw' + day), slot: 'timed-write', outcome: day === 3 ? 'assisted' : 'pass', ms: 30_000, text: 'I will be late today' })
    w.finish(day)
  }
  read(2, true); read(3, false); read(5, true)
  assert.deepEqual(view().speed.map(s => [s.median, s.n]), [[null, 2], [null, 2]])
  read(6, true)
  assert.deepEqual(view().speed.map(s => [s.median, s.n]), [[25, 3], [30, 3]])
})

test('AC37 rendimento: coorte madura, dez pares e 80% de cobertura; tempo de todos os elegíveis', () => {
  const s = w.start(2)
  for (let i = 0; i < 12; i++) put(s, { content: catalogItem('m' + i, { skillId: 'k' + i }), outcome: 'miss', at: T0 + 2 * DAY + i * 1000, ms: 180_000 })
  w.finish(2)
  const s2 = w.start(9)
  for (let i = 0; i < 9; i++) put(s2, { content: catalogItem('n' + i, { skillId: 'k' + i }), at: T0 + 10 * DAY + i * 1000, ms: 180_000 })
  w.now = T0 + 11 * DAY
  assert.equal(view().yields[1]!.eligible, 0, 'coorte ainda aberta')
  w.now = T0 + 17 * DAY
  assert.deepEqual([view().yields[1]!.observed, view().yields[1]!.perHour], [9, null])
  put(s2, { content: catalogItem('n9', { skillId: 'k9' }), at: T0 + 11 * DAY, ms: 180_000 })
  const y = view().yields[1]!
  // 12 falhas + 10 testes de 3 min = 66 min; dez recuperações.
  assert.deepEqual([y.passed, y.observed, y.eligible, y.minutes, y.perHour], [10, 10, 12, 66, 9.1])
  assert.equal(view().yields[0]!.eligible, 0)
})

test('AC22 reteste liberado 30 dias após o dia 90, sem dia 91; relatório compara os marcos', () => {
  const s1 = assessment(1, 'graded')
  for (const m of ['READ', 'WRITE'] as const) for (let i = 0; i < 6; i++) put(s1, { content: exam(`1${m}${i}`, m, 'core'), slot: 'core', outcome: i < 2 ? 'pass' : 'miss', text: 'I like coffee' })
  w.finish(1)
  const s90 = assessment(90, 'graded')
  for (const m of ['READ', 'WRITE'] as const) for (let i = 0; i < 6; i++) put(s90, { content: exam(`9${m}${i}`, m, 'core'), slot: 'core', text: 'I moved the call to noon' })
  w.finish(90)
  const done = T0 + 90 * DAY
  w.now = done + 29 * DAY
  assert.equal(view().followup.available, false)
  w.now = done + 30 * DAY
  const p = view()
  assert.deepEqual(p.followup, { available: true, availableOn: iso(done + 30 * DAY).slice(0, 10), status: 'none' })
  assert.equal(p.calendarDays, 90)
  assert.deepEqual([p.report!.firstOrdinal, p.report!.lastOrdinal], [1, 90])
  assert(p.report!.lines.includes('Escrita: média 33 no dia 1 e 100 no dia 90, em seis questões cada.'))
  assert(p.report!.lines.includes('Você escreveu no dia 90: “I moved the call to noon”'))
  assert(p.assessments.every(a => a.ordinal <= 90))
})

test('palavras e leitura extra: perfil vazio mostra zeros reais, sem professor', () => {
  const p = view()
  assert.deepEqual(p.vocabulary, { introduced: 0, cognates: 0, consolidated: 0, due: 0, readingMinutes: 0, textsRead: 0, checks: [] })
  assert.deepEqual(p.tutor, { weeks: [], targets: [] })
})

test('palavra consolidada: duas escritas certas, ou dois sentidos na cognata, com sete dias entre a primeira e a última', () => {
  const s = w.start(20)
  const word = (id: string, due: number, events: [day: number, step: string, correct: number | null][]) => {
    w.insert('vocab_cards', { programId: 'prog', wordId: id, introducedAt: iso(T0), state: '{}', dueAt: iso(due), schedulerVersion: 'v' })
    events.forEach(([day, step, correct], i) => w.insert('vocab_events', { id: id + i, commandId: id + i, programId: 'prog', sessionId: s, wordId: id, step, answer: 'x', correct, at: iso(T0 + day * DAY) }))
  }
  word('sete', w.now, [[1, 'recall', 1], [8, 'recall', 1]])
  word('seis', w.now + 1, [[1, 'recall', 1], [7, 'recall', 1]])
  word('errou', w.now + DAY, [[1, 'recall', 1], [9, 'recall', 0]])
  word('so-sentido', w.now + DAY, [[1, 'present', null], [1, 'meaning', 1], [9, 'meaning', 1]])
  word('cognata', w.now + DAY, [[1, 'meaning', 1], [8, 'meaning', 1]])
  word('cognata-seis', w.now + DAY, [[1, 'meaning', 1], [7, 'meaning', 1]])
  word('cognata-voltou', w.now + DAY, [[1, 'meaning', 1], [15, 'present', null], [15, 'meaning', 1]])
  const v = view().vocabulary
  assert.deepEqual([v.introduced, v.consolidated, v.due], [7, 3, 1])
  // Errada em quatro dias distintos: vencida, mas em descanso por 14 dias a partir do quarto erro.
  const today = Math.floor((w.now - T0) / DAY)
  const errors = (last: number): [number, string, number | null][] => [[last - 5, 'present', null], ...[3, 2, 1, 0].map((n): [number, string, number] => [last - n, 'meaning', 0])]
  word('descansa', w.now, errors(today - 13))
  word('voltou', w.now, errors(today - 14))
  assert.deepEqual([view().vocabulary.introduced, view().vocabulary.due], [9, 2])
  // Cognato e bloco pronto têm cartão, mas não são palavras aprendidas; o falso cognato é.
  word('k-duas-datas', w.now + DAY, [[1, 'meaning', 1], [2, 'meaning', 1]])
  word('k-uma-data', w.now + DAY, [[1, 'meaning', 1], [1, 'meaning', 1]])
  word('c-bloco', w.now + DAY, [[1, 'recall', 1], [9, 'recall', 1]])
  word('f-pretend', w.now + DAY, [[1, 'present', null], [1, 'meaning', 1], [8, 'meaning', 1]])
  const after = view().vocabulary
  assert.deepEqual([after.introduced, after.consolidated, after.cognates], [10, v.consolidated + 1, 1])
})

test('leitura extra: tempo somado, só textos terminados e medição com o placar gravado', () => {
  const read = (id: string, day: number, kind: string, status: string, ms: number, hits: number | null) => w.insert('readings', {
    id, programId: 'prog', textId: id, kind, ordinal: day, localDate: iso(T0 + day * DAY).slice(0, 10), status, budgetMs: 900_000, activeMs: ms, hits, total: hits === null ? null : 6, startedAt: iso(T0 + day * DAY),
  })
  read('c32', 32, 'check', 'done', 240_000, 4)
  read('c2', 2, 'check', 'done', 300_000, 2)
  read('d3', 3, 'daily', 'done', 120_000, null)
  read('c62', 62, 'check', 'questions', 60_000, null)
  const text = (id: string) => ({ id, day: 2, kind: 'check' as const, title: '', paragraphs: ['One two three.', 'Four five.'], source: null, questions: [] })
  const v = createProgress(w.ctx(), w.adaptive, undefined, { readingById: text }).getProgress().vocabulary
  assert.deepEqual([v.textsRead, v.readingMinutes], [3, 12])
  assert.deepEqual(v.checks.map(c => [c.ordinal, c.words, c.result.hit, c.result.n]), [[2, 5, 2, 6], [32, 5, 4, 6]])
})

test('professor: a Evolução repassa o que ele informou sobre a jornada atual', () => {
  const told = { weeks: [{ firstOrdinal: 1, lastOrdinal: 7, date: '2026-01-07', textPt: 'Semana.' }], targets: [] }
  const seen: string[] = []
  assert.deepEqual(createProgress(w.ctx(), w.adaptive, { progress: id => { seen.push(id); return told } }).getProgress().tutor, told)
  assert.deepEqual(seen, ['prog'])
})

test('AC66 a correção da primeira verificação do par só aparece depois da segunda', () => {
  w.methodPairs = (d, m) => m === 'WRITE' && d === 8 ? [template('alvo', m, 'f1')] : []
  w.serve(w.start(8), ['WRITE'], () => 'pass')
  w.finish(8)
  const s = w.start(16)
  const before = view()
  const probe = () => { const x = w.adaptive.next({ sessionId: s, modality: 'WRITE', leftSeconds: 3000 })!; assert.equal(x.kind, 'probe'); return w.show(s, x) }
  const first = probe()
  w.answer(first, 'miss')
  const same = (p: ReturnType<typeof view>) => ({ ...p.practice[1]!, skills: p.skills.filter(x => x.skillId !== 'past.negative') })
  assert.deepEqual(same(view()).autonomy, same(before).autonomy, 'nem as contagens denunciam')
  assert.equal(view().skills.some(x => x.skillId === 'past.negative' && x.modality === 'WRITE'), false)
  const held = evidence(s).entries.find(e => e.presentationId === first)!
  assert.deepEqual([held.verdict, held.score, held.explanation, held.canDispute, held.disputed], ['pending', null, null, false, false])
  const now = w.now
  w.now += 15 * DAY
  assert.equal(evidence(s).entries.find(e => e.presentationId === first)!.verdict, 'miss', 'sem segunda possível, a correção não fica presa')
  w.now = now
  w.answer(probe(), 'pass')
  assert.equal(evidence(s).entries.find(e => e.presentationId === first)!.verdict, 'miss')
  assert.equal(view().practice[1]!.autonomy.n, before.practice[1]!.autonomy.n + 2)
})

test('formatos: a primeira volta 7 dias ou mais depois conta para os formatos do último treino', () => {
  const s = w.start(2), day0 = w.now
  const go = (skillId: string, day: number, kind: Item['kind'], o: Partial<Put> = {}) => {
    const c = catalogItem('f' + ++n, { skillId })
    return put(s, { content: { ...c, item: { ...c.item, kind } }, at: day0 + day * DAY + n * 1000, ...o })
  }
  // 19 habilidades: tradução e lacuna no dia 0; volta no dia 7 com 12 acertos, 5 erros e 2 com ajuda.
  for (let i = 0; i < 19; i++) {
    go('k' + i, 0, 'translate'); go('k' + i, 0, 'cloze')
    go('k' + i, 7, 'correct', { outcome: i < 12 ? 'pass' : i < 17 ? 'miss' : 'assisted' })
    go('k' + i, 7, 'correct') // segunda do mesmo dia: não é a primeira volta
  }
  // Nada disto é caso: volta em 6 dias (e o contato zera a contagem), correção pendente, resposta anulada, exemplo guiado e prova.
  go('seis', 0, 'translate'); go('seis', 6, 'translate'); go('seis', 8, 'translate')
  go('pendente', 0, 'translate'); const late = go('pendente', 7, 'compose', { outcome: 'pending' })
  go('nula', 0, 'translate'); go('nula', 7, 'compose', { outcome: 'invalid' })
  go('guiada', 0, 'translate', { guided: true }); go('guiada', 7, 'compose')
  const { item } = catalogItem('prova', { skillId: 'prova' })
  for (const day of [0, 7]) put(s, { content: { ...exam('prova' + day, 'WRITE', 'core'), item: { ...item, id: 'prova' + day, usage: 'assessment' } }, slot: 'core', at: day0 + day * DAY })
  // Item do A/B na volta: é contato, não caso.
  w.insert('method_assignments', {
    id: 'as1', programId: 'prog', sessionId: s, origin: 'favored', modality: 'WRITE', arm: 'B', shownOrder: 1, microTargetId: 'm', skillId: 'ab', familyId: 'f', intent: '', estimatedSeconds: 60, content: '{}', draw: 0, probability: 1,
  })
  go('ab', 0, 'translate'); const probe = go('ab', 7, 'translate')
  w.db.prepare("UPDATE presentations SET assignmentId='as1' WHERE id=?").run(probe)
  assert.deepEqual(view().formats, [], '19 casos ainda não bastam')

  // O vigésimo caso sai quando a correção pendente chega.
  w.db.prepare("UPDATE evidence SET outcome='pass' WHERE presentationId=?").run(late)
  assert.deepEqual(view().formats, [{ label: 'Passar para o inglês', later: { hit: 13, n: 20 } }])
  // Lacuna tem 19; a volta por "corrigir" conta para o formato treinado, não para o da revisão.
  go('k19', 0, 'cloze'); go('k19', 10, 'correct', { outcome: 'miss' })
  assert.deepEqual(view().formats, [{ label: 'Completar a frase', later: { hit: 12, n: 20 } }, { label: 'Passar para o inglês', later: { hit: 13, n: 20 } }])
})

// ---------- P4: erros identificados por 100 palavras ----------
const free = (id: string): CatalogItem => { const c = catalogItem(id); return { ...c, item: { ...c.item, kind: 'compose', private: { ...c.item.private, rubric: 'writing' } } } }
const english = (n: number) => 'word '.repeat(n).trim()
const noted = (n: number, coverage: 'complete' | 'partial' | 'unavailable' = 'complete'): Partial<Verdict> => ({
  languageErrors: { coverage, items: Array.from({ length: n }, (_, i) => ({ category: 'verb' as const, quote: 'word', occurrence: i + 1 })) },
  issues: Array.from({ length: Math.min(n, 2) }, () => ({ code: 'VERB', quote: 'word', advicePt: 'Confira o verbo.' })),
})
const message = (s: string, id: string, n: number, errors: number, o: Partial<Put> = {}) => put(s, { content: free(id), slot: 'message', text: english(n), verdict: noted(errors), source: 'ai', ...o })
const errorsOf = (kind = 'free') => view().errors.find(e => e.kind === kind)!

test('P4 dez erros em cem palavras valem 10, qualquer que seja o tamanho do texto', () => {
  for (const [day, words, errors] of [[2, 20, 2], [9, 50, 5], [16, 100, 10]] as const) { message(w.start(day), 't' + day, words, errors); w.finish(day) }
  assert.deepEqual(errorsOf().weeks.map(x => x.rate), [10, 10, 10])
  // A série antiga cai só porque a tela mostra no máximo dois conselhos: não pode concluir nada.
  const old = view().measures.find(m => m.key === 'write')!
  assert.deepEqual([old.values, old.stalled], [[10, 4, 2], false])
})

test('P4 a semana soma ocorrências e palavras, não a média das taxas', () => {
  const s = w.start(2)
  message(s, 'a', 20, 2); message(s, 'b', 100, 4)
  assert.deepEqual(errorsOf().weeks, [{ rate: 5, words: 120, annotated: 2, texts: 2 }])
})

test('P4 só entra texto próprio, em inglês, sem ajuda e com anotação completa; o resto aparece na cobertura ou fica fora', () => {
  const s = w.start(2)
  message(s, 'ok', 50, 3)
  // Elegíveis sem anotação completa: baixam a cobertura e nunca viram zero.
  message(s, 'parcial', 40, 1, { verdict: noted(1, 'partial') })
  message(s, 'antigo', 40, 0, { verdict: {} })
  const late = message(s, 'pendente', 50, 2, { outcome: 'pending' })
  message(s, 'falhou', 40, 0, { status: 'inconclusive', outcome: 'invalid', verdict: noted(0, 'unavailable') })
  // Fora: vazio, "não sei", português, ajuda, colagem, guiada e reescrita.
  message(s, 'vazio', 0, 0)
  message(s, 'nao-sei', 0, 0, { kind: 'unknown', outcome: 'miss' })
  message(s, 'portugues', 0, 0, { text: 'Eu não consegui chegar porque o ônibus atrasou muito' })
  message(s, 'ajuda', 40, 0, { assistance: 'H1' }); message(s, 'colou', 40, 0, { pasted: true }); message(s, 'guiada', 40, 0, { guided: true })
  message(s, 'reescrita', 40, 0, { kind: 'reconstruct' })
  assert.deepEqual(errorsOf().total, { rate: 6, words: 50, annotated: 1, texts: 5 })
  // A correção chega: entra uma vez, com o mesmo total de textos.
  w.db.prepare("UPDATE grades SET status='judged', score=100, pass=1 WHERE attemptId=?").run('a' + late)
  assert.deepEqual(errorsOf().total, { rate: 5, words: 100, annotated: 2, texts: 5 })
  // Contestada, sai do cálculo até a nova decisão, que substitui a primeira.
  w.db.prepare("UPDATE grades SET status='disputed' WHERE attemptId=?").run('a' + late)
  assert.deepEqual(errorsOf().total, { rate: 6, words: 50, annotated: 1, texts: 5 })
})

test('P4 sem amostra não há taxa; mensagens, medições e provas não se misturam; exercício dirigido fica fora', () => {
  assert.deepEqual(errorsOf().total, { rate: null, words: 0, annotated: 0, texts: 0 })
  const s = w.start(2)
  message(s, 'm', 100, 4)
  put(s, { content: free('c'), slot: 'check', text: english(50), verdict: noted(5) })
  put(s, { content: catalogItem('dirigido'), slot: 'write', text: english(10), verdict: noted(5) })
  w.finish(2)
  const x = assessment(7, 'open')
  const e = exam('p', 'WRITE', 'core')
  put(x, { content: { ...e, item: { ...e.item, private: { ...e.item.private, rubric: 'writing' } } }, slot: 'core', text: english(20), verdict: noted(4) })
  assert.deepEqual(view().errors.map(k => [k.kind, k.total.rate]), [['free', 4], ['check', 10], ['exam', null]], 'prova em coleta não revela nada')
  w.db.exec("UPDATE assessments SET status='collected'")
  assert.equal(errorsOf('exam').total.rate, 20)
})

test('P4 tarefa completa, omissão crítica e extensão aparecem à parte da taxa', () => {
  const s = w.start(2)
  message(s, 'a', 20, 0); message(s, 'b', 40, 0)
  message(s, 'c', 60, 0, { outcome: 'miss', verdict: { ...noted(0), factResults: [{ id: 'f1', result: 'missing' }] } })
  message(s, 'd', 90, 0, { outcome: 'pending' })
  const { done, omissions, length } = errorsOf()
  assert.deepEqual([done, omissions, length], [{ hit: 2, n: 3 }, 1, 40])
})
