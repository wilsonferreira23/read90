// Exame do banco de uma jornada: refaz as contas a partir das respostas e compara com o que o app gravou.
import { createHash } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import casos from '../../material/casos-reservados.json' with { type: 'json' }
import fontes from '../../material/fontes-externas.json' with { type: 'json' }
import provas from '../../material/provas-reservadas.json' with { type: 'json' }
import { tasks } from '../../src/content/tasks.ts'
import { CASE_DAYS, DAILY_CAP, EXAM_DAYS, TASK_DAYS } from '../../src/domain/budget.ts'
import { daysBetween, localDate } from '../../src/domain/calendar.ts'
import { aboutSkill } from '../../src/domain/evidence.ts'
import { newCard, ratingFor, replay, review } from '../../src/domain/scheduler.ts'
import type { Assistance, Modality, Outcome, VocabStore } from '../../src/domain/types.ts'
import type { App } from '../../src/main/ports.ts'
import { createGrades } from '../../src/main/session/grades.ts'
import { createStore, type Presentation } from '../../src/main/session/store.ts'
import type { SessionView } from '../../src/shared/api.ts'
import type { World } from './journeys.ts'

export type Check = { name: string; ok: boolean; measured: string; problems: string[] }
type Row = Record<string, string | number | null>
export const rows = (app: App, sql: string, ...p: (string | number)[]): Row[] => app.ctx.db.prepare(sql).all(...p) as Row[]
const MIN = 60_000

// ---------- Vazamento ----------
const plain = (s: string) => s.normalize('NFKC').replace(/[’‘]/g, "'").toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim()
/** Lido direto do material de autoria, sem passar pelo código que deveria proteger a reserva. */
export const reservedStrings: string[] = [
  ...provas.flatMap(f => f.items.flatMap(i => [i.modality === 'READ' ? i.public.source : null, i.private.exampleEn])),
  ...casos.flatMap(c => [c.readPublic.passage, c.private.sampleAnswer]),
  ...fontes.filter(f => f.usage === 'holdout').flatMap(f => [f.passage, f.private.sampleAnswer]),
  ...Object.values(tasks).flat().flatMap(t => [t.passage, t.sample]),
].filter((s): s is string => !!s)
const reservedSentences = new Set(reservedStrings.flatMap(s => [s, ...s.split(/(?<=[.!?])\s+/)]).map(plain).filter(s => s.split(' ').length >= 4))
const reservedFamilies = new Set([...provas.flatMap(f => f.items.flatMap(i => [i.id, i.familyId])), ...casos.map(c => c.id), ...fontes.filter(f => f.usage === 'holdout').map(f => f.id), ...Object.values(tasks).flat().map(t => t.id)])

const SECRET = /"(private|acceptedAnswers|examples|facts|criticalFacts|familyId|rubric|exampleEn|sampleAnswer)":/
export function checkView(v: SessionView, vocab: VocabStore): string[] {
  const out: string[] = []
  if (v.screen.type === 'words' && v.screen.word.step === 'recall' && !v.screen.word.feedback) {
    const { word: x } = v.screen
    if (x.lemma || plain(x.sentenceEn).split(' ').includes(plain(vocab.word(x.wordId)!.recallForm))) out.push(`resposta da palavra na tela: ${x.sentenceEn}`)
  }
  if (SECRET.test(JSON.stringify(v))) out.push(`dado privado na tela ${v.screen.type}`)
  if (v.screen.type === 'feedback' && v.screen.item.assessment) out.push('resultado mostrado durante a avaliação')
  if (v.screen.type === 'item' && v.screen.item.assessment && (v.screen.item.hints.length || v.screen.item.hintsLeft || v.screen.item.model)) out.push('pista na avaliação')
  return out
}

/** Primeira frase reservada, ou variação próxima dela, entre os textos. */
export const saysReserved = (texts: string[]) => texts.flatMap(t => [t, ...t.split(/(?<=[.!?])\s+/)]).find(t => reservedSentences.has(plain(t)))

function strings(x: unknown): string[] {
  return typeof x === 'string' ? [x] : x && typeof x === 'object' ? Object.values(x).flatMap(strings) : []
}

// ---------- Estado comparável ----------
/** Tudo que decide progresso, revisão e adaptação, sem IDs sorteados nem horário de processamento. */
const STATE: Record<string, string> = {
  notas: 'SELECT attemptId, status, score, pass, result FROM grades WHERE current=1 ORDER BY attemptId',
  evidências: 'SELECT presentationId, skillId, modality, outcome, firstTry, independent, targetObserved, communicationPass, valid, occurredAt FROM evidence WHERE current=1 ORDER BY presentationId, occurredAt, outcome',
  revisões: 'SELECT presentationId, skillId, modality, rating, originalAt FROM review_events WHERE current=1 ORDER BY presentationId, skillId',
  cartões: 'SELECT skillId, modality, state, dueAt FROM cards ORDER BY skillId, modality',
  investigações: 'SELECT skillId, modality, errorClass, count, recognized, controlled, newContext, decision FROM diagnostic_probes ORDER BY skillId, modality, errorClass',
  conhecimento: 'SELECT presentationId, outcome, preRecall, bktPrior, bktAfter, bktEligible, memoryEligible, reason FROM diagnostic_observations WHERE current=1 ORDER BY presentationId',
  comparações: 'SELECT assignmentId, horizon, presentationId, result, contaminationReason FROM method_outcomes ORDER BY assignmentId, horizon',
  política: `SELECT modality, protocolId, toState, untilOrdinal FROM method_decisions d WHERE rowid=(SELECT max(rowid) FROM method_decisions e WHERE e.modality=d.modality AND e.protocolId=d.protocolId) ORDER BY modality, protocolId`,
  palavras: 'SELECT wordId, introducedAt, state, dueAt FROM vocab_cards ORDER BY wordId',
  provas: 'SELECT formId, status FROM assessments ORDER BY formId',
  sessões: 'SELECT id, status, activeMs, stopReason, json_remove(state, \'$.pauseReason\') state FROM sessions ORDER BY id',
  resumos: 'SELECT sessionId, facts, pendingCount FROM summaries ORDER BY sessionId',
}
const snapshot = (app: App): Record<string, string[]> => ({
  ...Object.fromEntries(Object.entries(STATE).map(([k, sql]) => [k, rows(app, sql).map(r => JSON.stringify(r))])),
  // O ID da decisão é sorteado; o conteúdo dela está em `política`.
  evolução: [JSON.stringify(app.progress.getProgress(), (k, v: unknown) => k === 'decisionId' ? undefined : v)],
})
function firstDiff(a: string, b: string): string {
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  return `“${a.slice(Math.max(0, i - 90), i + 60)}” ≠ “${b.slice(Math.max(0, i - 90), i + 60)}”`
}
export function sameState(a: App, b: App): string[] {
  const x = snapshot(a), y = snapshot(b)
  return Object.keys(x).flatMap(k => {
    const bad = x[k]!.findIndex((r, i) => r !== y[k]![i])
    return bad < 0 && x[k]!.length === y[k]!.length ? [] : [`${k}: ${firstDiff(x[k]![bad] ?? '', y[k]![bad] ?? '')}`]
  })
}
export const fingerprint = (app: App) => createHash('sha256').update(JSON.stringify([
  snapshot(app), rows(app, 'SELECT sessionId, seq, itemId, contentHash, slot FROM presentations ORDER BY sessionId, seq'),
])).digest('hex').slice(0, 16)

// ---------- Invariantes ----------
export async function audit(w: World, days: number): Promise<Check[]> {
  const { app } = w
  const q = (sql: string, ...p: (string | number)[]) => rows(app, sql, ...p)
  const checks: Check[] = []
  const check = (name: string, measured: string, problems: string[]) => {
    const all = [...problems, ...(w.problems[name] ?? [])]
    delete w.problems[name]
    checks.push({ name, ok: !all.length, measured, problems: all.slice(0, 5) })
  }

  const day = q("SELECT * FROM sessions WHERE kind='day' ORDER BY ordinal")
  const ordinals = day.map(s => Number(s.ordinal))
  const first = q("SELECT status FROM programs WHERE status<>'ARCHIVED'")[0]!
  check('ordinais', `${new Set(ordinals).size} ordinais únicos, do ${ordinals[0]} ao ${ordinals.at(-1)}`, [
    ...Array.from({ length: days }, (_, i) => i + 1).filter(n => ordinals.filter(o => o === n).length !== 1).map(n => `ordinal ${n} aparece ${ordinals.filter(o => o === n).length} vezes`),
    ...(ordinals.length === days ? [] : [`${ordinals.length} sessões para ${days} treinos`]),
    ...day.filter(s => s.status !== 'COMPLETED').map(s => `treino ${s.ordinal} em ${s.status}`),
    ...(days === 90 && first.status !== 'FINISHED' ? ['programa não encerrado'] : []),
  ])
  if (days === 90) check('fim do programa', 'sem dia 91 em quatro datas seguintes; relatório acessível', [])

  // Provas e casos, contados no que foi apresentado e respondido.
  const exam = q(`SELECT s.ordinal, p.slot, p.modality, p.itemId, p.id, p.familyId, json_extract(p.content,'$.caseId') caseId, (SELECT count(*) FROM attempts a WHERE a.presentationId=p.id) tries
    FROM presentations p JOIN sessions s ON s.id=p.sessionId WHERE p.usage='assessment' AND s.kind='day' AND p.state<>'INVALID'`)
  const due = EXAM_DAYS.filter(d => d <= days)
  const of = (d: number, slot: string) => exam.filter(p => p.ordinal === d && p.slot === slot)
  check('provas', `${due.length} núcleos de 12 (6 de leitura e 6 de escrita)`, [
    ...due.flatMap(d => {
      const core = of(d, 'core')
      const reads = core.filter(p => p.modality === 'READ').length
      return core.length === 12 && reads === 6 && core.every(p => p.tries === 1) ? [] : [`dia ${d}: ${core.length} questões, ${reads} de leitura`]
    }),
    ...exam.filter(p => !due.includes(Number(p.ordinal))).map(p => `questão de prova no dia ${p.ordinal}`),
    ...(new Set(exam.map(p => p.itemId)).size === exam.length ? [] : ['questão de prova repetida']),
  ])
  const cases = CASE_DAYS.filter(d => d <= days)
  check('casos', `${cases.length * 4} casos nos dias ${cases.join(', ')}`, [
    ...due.flatMap(d => {
      const want = cases.includes(d) ? 4 : 0
      const read = of(d, 'case-read'), write = of(d, 'case-write')
      return read.length === want && write.length === want && new Set(read.map(p => p.caseId)).size === want && read.every(r => write.some(x => x.caseId === r.caseId)) ? [] : [`dia ${d}: ${read.length} leituras e ${write.length} escritas de caso`]
    }),
    ...(days === 90 && (of(90, 'external-read').length !== 1 || of(90, 'external-write').length !== 1) ? ['dia 90 sem o texto externo reservado'] : []),
  ])

  check('tarefa integrada', `${TASK_DAYS.filter(d => d <= days).length} tarefas nos dias ${TASK_DAYS.filter(d => d <= days).join(', ')}, fora do núcleo e dos casos`, due.flatMap(d => {
    const want = TASK_DAYS.includes(d) ? [3, 1] : [0, 0], got = [of(d, 'task-read').length, of(d, 'task-write').length]
    return String(got) === String(want) ? [] : [`dia ${d}: ${got.join(' leituras e ')} escritas`]
  }))

  // Datas e tempo.
  const perDate = q('SELECT localDate, sum(activeMs) ms FROM (SELECT localDate, activeMs FROM activity_segments UNION ALL SELECT localDate, activeMs FROM readings) GROUP BY localDate')
  const peak = Math.max(...perDate.map(r => Number(r.ms)))
  const minutes = q('SELECT s.id, s.kind, s.ordinal, s.activeMs, s.breakMs, (SELECT coalesce(sum(g.activeMs),0) FROM activity_segments g WHERE g.sessionId=s.id) seg FROM sessions s')
  check('teto por data', `maior data com ${Math.round(peak / MIN)} min ativos em ${perDate.length} datas`, [
    ...perDate.filter(r => Number(r.ms) > DAILY_CAP * MIN).map(r => `${r.localDate}: ${Number(r.ms) / MIN} min`),
    ...minutes.filter(s => s.activeMs !== s.seg).map(s => `treino ${s.ordinal ?? s.kind}: saldo ${s.activeMs} e segmentos ${s.seg}`),
    ...minutes.filter(s => Number(s.breakMs) > 10 * MIN).map(s => `treino ${s.ordinal}: ${Number(s.breakMs) / MIN} min de pausa`),
  ])
  const dates = day.map(s => String(s.localCompletionDate))
  const visits = q("SELECT startLocalDate d, status, activeMs FROM sessions WHERE kind='maintenance'")
  check('uma conclusão por data', `${new Set(dates).size} datas para ${dates.length} treinos`, [
    ...dates.flatMap((d, i) => i && d <= dates[i - 1]! ? [`treino ${ordinals[i]} concluído em ${d}, depois de ${dates[i - 1]}`] : []),
    ...visits.filter(v => dates.includes(String(v.d))).map(v => `manutenção e treino em ${v.d}`),
  ])
  check('manutenção', `${visits.length} revisões curtas, sem ordinal`, visits.filter(v => v.status !== 'COMPLETED').map(v => `revisão de ${v.d} em ${v.status}`))
  check('retomada', `${Object.entries(w.counts).filter(([k]) => /interrupção|reabertura/.test(k)).reduce((n, [, v]) => n + v, 0)} interrupções; mesma sessão, questão e rascunho`, [])

  // Estado.
  const attempts = q('SELECT count(*) n FROM attempts')[0]!.n
  check('invariantes de estado', `${attempts} respostas, uma nota e uma evidência vigentes para cada`, [
    ...q('PRAGMA integrity_check').filter(r => r.integrity_check !== 'ok').map(r => String(r.integrity_check)),
    ...q('PRAGMA foreign_key_check').map(r => `referência quebrada em ${r.table}`),
    ...q(`SELECT p.id, p.state FROM presentations p JOIN sessions s ON s.id=p.sessionId WHERE s.status='COMPLETED' AND p.state NOT IN ('DONE','INVALID')
      AND NOT (p.state='PENDING' AND EXISTS (SELECT 1 FROM attempts a JOIN grades g ON g.attemptId=a.id AND g.current=1 WHERE a.presentationId=p.id AND g.status IN ('pending','disputed')))`).map(r => `questão ${r.id} ficou ${r.state} em treino concluído`),
    ...q('SELECT a.id FROM attempts a WHERE (SELECT count(*) FROM grades g WHERE g.attemptId=a.id AND g.current=1)<>1').map(r => `resposta ${r.id} sem nota vigente única`),
    ...q('SELECT a.id FROM attempts a WHERE (SELECT count(*) FROM evidence e JOIN grades g ON g.id=e.gradeId WHERE g.attemptId=a.id AND e.current=1 AND g.current=1)<>1').map(r => `resposta ${r.id} sem evidência vigente única`),
    ...q('SELECT p.id FROM presentations p WHERE (SELECT count(*) FROM evidence e WHERE e.presentationId=p.id AND e.current=1 AND e.firstTry=1)>1').map(r => `questão ${r.id} com dois primeiros resultados`),
    ...q('SELECT sessionId FROM presentations GROUP BY sessionId HAVING max(seq)<>count(*) OR min(seq)<>1').map(r => `sequência furada em ${r.sessionId}`),
    ...q("SELECT id FROM activity_segments WHERE endedAt IS NULL AND sessionId IN (SELECT id FROM sessions WHERE status='COMPLETED')").map(r => `período aberto ${r.id}`),
    ...q("SELECT ordinal FROM sessions WHERE kind='day' AND status='COMPLETED' AND id NOT IN (SELECT sessionId FROM summaries)").map(r => `treino ${r.ordinal} sem resumo`),
  ])
  check('erros internos', 'nenhuma falha registrada pelo app', [])
  const covered = q(`SELECT s.ordinal, s.track, s.stopReason, s.activeMs, s.budgetMs,
      (SELECT count(*) FROM attempts a JOIN presentations p ON p.id=a.presentationId WHERE p.sessionId=s.id AND p.modality='READ') r,
      (SELECT count(*) FROM attempts a JOIN presentations p ON p.id=a.presentationId WHERE p.sessionId=s.id AND p.modality='WRITE' AND (p.usage='assessment' OR a.kind='answer')) w
    FROM sessions s WHERE kind='day' AND status='COMPLETED'`)
  check('fila até a cobertura', `${q("SELECT count(*) n FROM presentations WHERE usage='practice'")[0]!.n} atividades de treino, nenhuma fila vazia`, [
    ...q("SELECT reason FROM change_log WHERE type='content-missing'").map(r => String(r.reason)),
    ...covered.filter(s => !s.r || !s.w).map(s => `treino ${s.ordinal} concluído com ${s.r} leituras e ${s.w} escritas`),
  ])

  check('revisões vencidas', `${q("SELECT count(*) n FROM presentations WHERE slot='review'")[0]!.n} revisões; nenhum treino regular ignorou cartões vencidos`, [])

  // Reserva.
  const practice = q("SELECT p.itemId, p.familyId, p.content, p.origin, p.slot, s.ordinal FROM presentations p JOIN sessions s ON s.id=p.sessionId WHERE p.usage='practice'")
  const examIds = new Set(exam.flatMap(p => [String(p.itemId), String(p.familyId)]))
  const leaks = practice.flatMap(p => {
    const { item } = JSON.parse(String(p.content)) as { item: { public: unknown; private: { examples: string[]; hints: string[] } } }
    const texts = [...strings(item.public), ...item.private.examples, ...item.private.hints]
    const where = `treino ${p.ordinal ?? 'manutenção'}, ${p.itemId}`
    if ([p.itemId, p.familyId].some(id => examIds.has(String(id)) || reservedFamilies.has(String(id)))) return [`família reservada: ${where}`]
    const hit = saysReserved(texts) ?? texts.find(t => app.ctx.content.nearReserved(t))
    return hit ? [`texto reservado “${hit.slice(0, 80)}”: ${where}`] : []
  })
  check('reserva das provas', `${practice.length} atividades comparadas com ${reservedSentences.size} frases reservadas`, leaks)
  check('vazamento em tela', `${w.counts.telas ?? 0} telas sem gabarito, pista ou resultado de prova`, [])

  // Domínio.
  type Try = { id: string; skillId: string; modality: Modality; familyId: string; usage: string; slot: string; guided: number; kind: string; assistanceAtSubmit: Assistance; pasted: number; hesitated: number; at: string; status: string; pass: number | null; result: string; content: string; outcome: Outcome; timezone: string; aboutSkill: number }
  const tries = q(`SELECT p.id, p.skillId, p.modality, p.familyId, p.usage, p.slot, p.guided, a.kind, a.assistanceAtSubmit, a.pasted, a.hesitated, a.submittedAt at, g.status, g.pass, g.result, p.content, e.outcome, e.aboutSkill, s.timezone
    FROM attempts a JOIN presentations p ON p.id=a.presentationId JOIN sessions s ON s.id=p.sessionId JOIN grades g ON g.attemptId=a.id AND g.current=1 JOIN evidence e ON e.gradeId=g.id AND e.current=1
    WHERE a.attemptNo=1 AND a.kind<>'reconstruct' ORDER BY a.submittedAt, p.id`) as unknown as Try[]
  const alone = (t: Try) => t.kind === 'answer' && t.assistanceAtSubmit === 'H0' && !t.pasted && !t.guided
  const honest = (t: Try) => alone(t) && t.status === 'judged' && t.pass === 1
  const program = String(q("SELECT id FROM programs WHERE status<>'ARCHIVED'")[0]!.id)
  const store = createStore(app.ctx)
  // Refeito da classificação da pergunta e do parecer, sem olhar o que ficou gravado.
  const about = (t: Try) => aboutSkill(store.evidenceOf(t as unknown as Presentation), t.outcome, t.status === 'judged' ? (JSON.parse(t.result) as { targetObserved: boolean | null }).targetObserved : null)
  check('evidência da habilidade', `${tries.filter(about).length} de ${tries.length} respostas medem a habilidade`, tries.filter(t => about(t) !== !!t.aboutSkill).map(t => `${t.id}: gravado ${t.aboutSkill}`))
  const strong = store.skillStatus(program).filter(s => s.state === 'independent' || s.state === 'retained')
  check('sem domínio artificial', `${strong.length} alvos com autonomia, todos com dois acertos próprios em famílias e datas diferentes`, [
    ...tries.filter(t => (t.outcome === 'pass') !== honest(t)).map(t => `${t.id}: ${t.outcome} com ${t.assistanceAtSubmit}, ${t.status}, ${t.kind}`),
    ...strong.flatMap(s => {
      const wins = tries.filter(t => t.skillId === s.skillId && t.modality === s.modality && honest(t) && about(t))
      const built = (t: Try) => !(JSON.parse(t.content) as { item: { public: { options: string[] } } }).item.public.options.length
      const gap = s.state === 'retained' ? 7 : 1
      return wins.some(a => wins.some(b => a.familyId !== b.familyId && (built(a) || built(b)) && Date.parse(b.at) - Date.parse(a.at) >= gap * 86_400_000)) ? [] : [`${s.skillId} ${s.modality} em ${s.state} sem base`]
    }),
  ])
  const eligible = new Map(q('SELECT skillId, modality, count(*) n FROM diagnostic_observations WHERE current=1 AND bktEligible=1 GROUP BY skillId, modality').map(r => [`${r.skillId}|${r.modality}`, Number(r.n)]))
  const early = q(`SELECT 'par' what, ordinal FROM method_pairs WHERE ordinal<8 UNION ALL SELECT 'decisão', ordinal FROM method_decisions WHERE ordinal<8
    UNION ALL SELECT 'atividade', s.ordinal FROM presentations p JOIN sessions s ON s.id=p.sessionId WHERE s.ordinal<8 AND p.assignmentId IS NOT NULL`)
  check('partida a frio', `${q('SELECT count(*) n FROM method_pairs')[0]!.n} pares de comparação, nenhum antes do treino 8`, [
    ...early.map(r => `${r.what} no treino ${r.ordinal}`),
    ...store.skillStatus(program).filter(s => (eligible.get(`${s.skillId}|${s.modality}`) ?? 0) < 4 && app.adaptive.knowledgeSignal(program, s.skillId, s.modality) !== 'unknown').map(s => `${s.skillId} ${s.modality} com sinal e menos de quatro evidências`),
  ])
  check('camada adaptativa', `${q('SELECT count(*) n FROM method_decisions')[0]!.n} decisões, zero falhas isoladas`, q("SELECT reason, detail FROM change_log WHERE type='adaptive-error'").map(r => `${r.reason} ${r.detail}`))

  // Todo alvo aparece na prática em dois treinos ou mais, em pergunta que depende dele, em leitura e em escrita. O do dia 89 só tem um treino; o do dia 90 é a prova final.
  const asked = new Map(q(`SELECT p.skillId||'|'||p.modality k, COUNT(DISTINCT s.ordinal) n FROM presentations p JOIN sessions s ON s.id=p.sessionId WHERE s.kind='day' AND p.usage='practice' AND COALESCE(json_extract(p.content,'$.evidence'),'specific')='specific' GROUP BY 1`).map(r => [String(r.k), Number(r.n)]))
  // Só o curso inteiro dá tempo de devolver os alvos atrasados: a segunda vez espera uma semana.
  const goals = w.app.ctx.content.skills.filter(k => days === 90 && k.day < 89).flatMap(k => ['READ', 'WRITE'].map(m => `${k.id}|${m}`))
  check('alvos pedidos', `${goals.filter(k => (asked.get(k) ?? 0) > 1).length} de ${goals.length} em dois treinos ou mais`, goals.filter(k => (asked.get(k) ?? 0) < 2).map(k => `${k}: ${asked.get(k) ?? 0}`))

  // Palavras, leitura extra e professor.
  const said = q('SELECT v.wordId, v.sessionId, v.step, v.correct, v.rating, v.at, s.ordinal, s.timezone FROM vocab_events v JOIN sessions s ON s.id=v.sessionId ORDER BY v.at, v.rowid')
  const byWord = Map.groupBy(said, e => String(e.wordId))
  const fresh = Map.groupBy([...byWord.values()].map(l => l[0]!), e => String(e.sessionId))
  const wordCards = q('SELECT wordId, state, dueAt FROM vocab_cards')
  // Cognato e bloco pronto têm cartão, mas ficam fora da contagem de palavras.
  const learned = (id: unknown) => !/^[kc]-/.test(String(id))
  const settled = [...byWord.values()].filter(l => {
    if (!learned(l[0]!.wordId)) return false
    const { cognate, readOnly } = w.vocab.word(String(l[0]!.wordId))!, step = cognate || readOnly ? 'meaning' : 'recall'
    const ok = l.filter(e => e.step === step && e.correct === 1).map(e => localDate(Date.parse(String(e.at)), String(e.timezone)))
    return ok.length > 1 && daysBetween(ok[0]!, ok.at(-1)!) >= 7
  }).length
  // Refeito só das respostas: vencimento pelo FSRS e descanso de 14 dias depois de erros em 4 dias distintos.
  const tracks = new Map<string, { state: string | null; due: number; wrong: Set<string>; out: string | null }>(), wordFaults: string[] = []
  let rests = 0
  for (const list of Map.groupBy(said, e => String(e.sessionId)).values()) {
    const { ordinal, timezone } = list[0]!, zone = String(timezone)
    // A fila nasce quando a primeira palavra aparece, 7 s antes da resposta a ela.
    const opened = Date.parse(String(list[0]!.at)) - 7000, date = localDate(opened, zone)
    const late = [...tracks].filter(([, x]) => x.due <= opened && (!x.out || daysBetween(x.out, date) >= 14)).map(([id]) => id)
    // Cognato vencido não tira vaga de palavra; o limite dos cognatos conta todos (docs/VOCABULARIO.md).
    const due = late.length, plain = late.filter(id => !id.startsWith('k-') && !w.vocab.word(id)?.early).length
    const added = [...new Set(list.map(e => String(e.wordId)).filter(id => !tracks.has(id)))], cognates = added.filter(id => id.startsWith('k-')).length
    const cap = (n: number, all: number, half: number) => ordinal === null || n > 80 ? 0 : n > 40 ? half : all
    // Mais uma antecipada, que nem ocupa vaga nem conta como vencida (docs/VOCABULARIO.md).
    const usual = cap(plain, 12, 6), most = usual && usual + 1, mostCognates = cap(due, 7, 3)
    if (added.length - cognates > most || cognates > mostCognates) wordFaults.push(`treino ${ordinal ?? 'manutenção'}: ${added.length - cognates} palavras e ${cognates} cognatos novos com ${plain} palavras e ${due - plain} cognatos vencidos`)
    for (const e of list) {
      const id = String(e.wordId), at = Date.parse(String(e.at)), day = localDate(at, zone)
      const old = tracks.get(id)
      if (old?.out && (e.step !== 'present' || daysBetween(old.out, day) < 14)) wordFaults.push(`${id} voltou por ${e.step} ${daysBetween(old.out, day)} dias depois de sair`)
      const x = old && e.step !== 'present' ? old : { state: old?.state ?? null, due: 0, wrong: new Set<string>(), out: null }
      const card = e.rating ? review(x.state, e.rating as 'Good' | 'Again', at) : newCard(at)
      Object.assign(x, { state: card.state, due: card.dueAt })
      if (e.correct === 0 && x.wrong.add(day).size === 4) { x.out ??= day; rests++ }
      tracks.set(id, x)
    }
  }
  const spent = q("SELECT kind, ordinal, json_extract(state,'$.words.spentMs') ms FROM sessions WHERE json_extract(state,'$.words.spentMs') IS NOT NULL")
  const shown = app.progress.getProgress().vocabulary
  check('palavras', `${shown.introduced} apresentadas e ${settled} consolidadas; ${days - fresh.size} treinos sem palavra nova; ${rests} saídas por 14 dias; até ${Math.round(Math.max(0, ...spent.map(x => Number(x.ms))) / 6000) / 10} min; agenda refeita a partir das respostas`, [
    ...wordFaults,
    // A palavra que estava na tela termina: até 10 s além do limite.
    ...spent.filter(x => Number(x.ms) > (x.kind === 'day' ? 18 : 6) * MIN + 10_000).map(x => `${x.kind} ${x.ordinal ?? ''}: ${Number(x.ms) / MIN} min de palavras`),
    ...(shown.introduced === wordCards.filter(c => learned(c.wordId)).length && wordCards.length === byWord.size && shown.consolidated === settled ? [] : [`Evolução mostra ${shown.introduced} e ${shown.consolidated}`]),
    ...wordCards.filter(c => { const x = tracks.get(String(c.wordId)); return x?.state !== c.state || new Date(x!.due).toISOString() !== c.dueAt }).map(c => `cartão ${c.wordId} difere`),
    ...q(`SELECT DISTINCT s.ordinal FROM vocab_events v JOIN sessions s ON s.id=v.sessionId JOIN presentations p ON p.sessionId=s.id JOIN attempts a ON a.presentationId=p.id
      WHERE s.kind='day' AND p.usage='assessment' AND a.submittedAt>v.at`).map(r => `palavra antes do fim da prova no dia ${r.ordinal}`),
  ])
  const read = q("SELECT r.*, (SELECT count(*) FROM sessions s WHERE s.kind='day' AND s.ordinal=r.ordinal AND s.localCompletionDate=r.localDate) after FROM readings r ORDER BY r.ordinal")
  const lent = Array.from({ length: 90 }, (_, i) => i + 1).flatMap(d => [...w.vocab.words(d).flatMap(x => [x.sentenceEn, x.recallEn]), ...w.vocab.reading(d)?.paragraphs ?? []])
  const borrowed = saysReserved(lent)
  const measured = read.filter(r => r.kind === 'check')
  check('leitura extra', `${read.length} leituras depois do treino, ${measured.length} medições nos dias ${measured.map(r => r.ordinal).join(', ')}`, [
    ...read.filter(r => Number(r.activeMs) > (r.kind === 'check' ? 15 : 30) * MIN || Number(r.activeMs) > Number(r.budgetMs)).map(r => `dia ${r.ordinal}: ${Number(r.activeMs) / MIN} min`),
    ...(borrowed ? [`frase reservada das provas em palavra ou leitura: ${borrowed}`] : []),
    ...w.offers.filter(o => !o.minutes && w.vocab.reading(o.day)?.kind === 'check').map(o => `medição do dia ${o.day} não coube depois de ${o.session} min de treino ${o.track}`),
    ...read.filter(r => r.after !== 1).map(r => `leitura do dia ${r.ordinal} sem treino concluído na data`),
    ...measured.flatMap(r => {
      const key = w.vocab.readingById(String(r.textId))!.questions
      const given = JSON.parse(String(r.answers)) as { id: string; option: number | null }[]
      const hits = key.filter(k => given.find(g => g.id === k.id)?.option === k.answer).length
      const line = shown.checks.find(c => c.ordinal === r.ordinal)
      return hits === r.hits && line?.result.hit === hits && line.result.n === key.length ? [] : [`medição do dia ${r.ordinal}: placar ${r.hits}, refeito ${hits}, na Evolução ${line?.result.hit}`]
    }),
  ])
  const reviews = q("SELECT r.ordinal, r.status, r.priorities, r.rejected, j.status job FROM tutor_reviews r LEFT JOIN jobs j ON j.type='tutor' AND j.inputRef=r.sessionId")
  if (reviews.length || w.counts['análises do professor']) check('professor', `${reviews.filter(r => r.status === 'ready').length} análises prontas; habilidade inventada recusada; nenhum nome ou texto de prova enviado`, [
    ...reviews.filter(r => String(r.priorities).includes('habilidade.inventada')).map(r => `prioridade inventada aceita no treino ${r.ordinal}`),
    ...reviews.filter(r => r.status === 'ready' && !String(r.rejected).includes('habilidade.inventada')).map(r => `recusa não registrada no treino ${r.ordinal}`),
    // Análise suspensa pela conta é substituída pela do treino seguinte: o trabalho dela precisa estar encerrado.
    ...reviews.filter(r => r.job === 'queued' || r.job === 'running').map(r => `análise do treino ${r.ordinal} parada`),
  ])

  // Recalcular do zero.
  const events = tries.flatMap(t => {
    // Reescrever a mensagem com a correção à vista é prática assistida, sem primeira tentativa.
    if (t.usage === 'assessment' || t.pasted || t.guided || t.slot === 'rewrite') return []
    const target = t.status === 'judged' ? (JSON.parse(t.result) as { targetObserved: boolean | null }).targetObserved : null
    const prior = tries.filter(x => x.skillId === t.skillId && x.modality === t.modality && honest(x) && about(x) && x.at < t.at).length
    const rating = ratingFor({
      outcome: t.status === 'pending' ? 'pending' : t.status !== 'judged' ? 'invalid' : t.pass ? 'pass' : 'miss',
      assisted: t.assistanceAtSubmit !== 'H0', hesitated: !!t.hesitated, easy: false, transfer: t.slot === 'transfer' || t.slot === 'message-later', priorIndependent: prior, targetObserved: target, aboutSkill: about(t),
    })
    return rating ? [{ ...t, rating }] : []
  })
  const saved = new Map(q('SELECT presentationId, rating FROM review_events WHERE current=1').map(r => [String(r.presentationId), String(r.rating)]))
  const cards = new Map<string, typeof events>()
  for (const e of events) { const k = `${e.skillId}|${e.modality}`; cards.set(k, [...(cards.get(k) ?? []), e]) }
  const stored = q('SELECT skillId, modality, state, dueAt FROM cards')
  const recalculated: string[] = [
    ...events.filter(e => saved.get(e.id) !== e.rating).map(e => `revisão ${e.id}: gravada ${saved.get(e.id)}, refeita ${e.rating}`),
    ...(saved.size === events.length ? [] : [`${saved.size} revisões gravadas, ${events.length} refeitas`]),
    ...(stored.length === cards.size ? [] : [`${stored.length} cartões gravados, ${cards.size} refeitos`]),
    ...stored.flatMap(c => {
      const again = replay((cards.get(`${c.skillId}|${c.modality}`) ?? []).map(e => ({ id: e.id, rating: e.rating, at: Date.parse(e.at), day: localDate(Date.parse(e.at), e.timezone) })))
      return again && again.state === c.state && new Date(again.dueAt).toISOString() === c.dueAt ? [] : [`cartão ${c.skillId} ${c.modality} difere`]
    }),
  ]
  // Numa cópia sem as tabelas derivadas, a Evolução e as hipóteses de erro precisam renascer iguais.
  mkdirSync(w.dir, { recursive: true })
  const copy = join(w.dir, 'recalculo.sqlite')
  app.ctx.db.exec(`VACUUM INTO '${copy.replaceAll("'", "''")}'`)
  const twin = w.open(copy)
  try {
    const { db } = twin.ctx
    const st = createStore(twin.ctx), grades = createGrades(st, twin.adaptive)
    db.exec('DELETE FROM diagnostic_probes')
    for (const s of rows(twin, 'SELECT DISTINCT skillId FROM evidence')) grades.refreshProbes(program, String(s.skillId))
    recalculated.push(...sameState(app, twin))
  } finally { twin.close() }
  check('progresso recalculável', `${events.length} revisões e ${stored.length} cartões refeitos a partir das respostas`, recalculated)

  if (w.counts['entregas de pareceres']) check('ordem invertida', `${w.counts['pareceres tardios']} pareceres em ${w.counts['entregas de pareceres']} entregas, mesma situação final na ordem inversa`, [])
  if (w.provider.calls.length === 0) check('sem conexão', 'zero chamadas ao provedor', [])
  for (const name of Object.keys(w.problems)) check(name, '', [])
  w.count('dias de calendário', daysBetween(dates[0]!, w.date) + 1)
  for (const [k, sql] of [['respostas', 'SELECT count(*) n FROM attempts'], ['atividades geradas usadas', "SELECT count(*) n FROM presentations WHERE origin='ai'"], ['pendentes no fim', "SELECT count(*) n FROM grades WHERE current=1 AND status='pending'"], ['decisões de política', 'SELECT count(*) n FROM method_decisions']] as const) w.counts[k] = Number(q(sql)[0]!.n)
  return checks
}
