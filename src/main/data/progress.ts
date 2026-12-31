// Evolução (§§10 e 11). Tudo é recalculado do histórico; nada aqui grava.
import type { Assistance, EvidenceDetail, Feedback, Fraction, ProgressView, Rate } from '../../shared/api.ts'
import { addDays, daysBetween, localDate } from '../../domain/calendar.ts'
import { looksPortuguese } from '../../domain/grading.ts'
import { delayedYield, errorRate, median, ownLength, readingIsValid, speedMedian, summarize, weeklyMeasures } from '../../domain/metrics.ts'
import type { SpeedObservation, YieldPair } from '../../domain/metrics.ts'
import type { AssessmentItem, CatalogItem, Item, ItemKind, Modality, Outcome, Verdict, VocabStore } from '../../domain/types.ts'
import type { Adaptive, Ctx, Explained, Progress } from '../ports.ts'
import { createStore, DAY, MIN, omissionNote, verdictOf } from '../session/store.ts'
import type { Grade } from '../session/store.ts'
import { restingWords } from '../session/words.ts'

const MODALITIES: Modality[] = ['READ', 'WRITE']
/** Posição do reteste nas listas por ordinal: 30 dias depois do dia 90. Não é um dia do programa. */
export const FOLLOWUP_ORDINAL = 120
const STATE: Record<string, string> = { unseen: 'Visto', practice: 'Em prática', independent: 'Faz sozinho', retained: 'Retido', review: 'Em revisão' }

type Row = {
  sessionId: string; ordinal: number | null; kind: string; presentationId: string; seq: number; content: string; slot: string; skillId: string; modality: Modality
  familyId: string; difficulty: number; usage: string; guided: number; assistance: Assistance; state: string; readingMs: number | null; reopened: number; ms: number; presentedAt: string
  examStatus: string | null
  attemptId: string | null; text: string | null; attemptKind: string | null; pasted: number; assistanceAtSubmit: Assistance; spentMs: number; submittedAt: string | null
  gradeStatus: Grade['status'] | null; score: number | null; pass: number | null; result: string | null; source: string | null; aboutSkill: number | null
}
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length
const round1 = (x: number) => Math.round(x * 10) / 10
const short = (s: string) => { const t = s.trim().replace(/\s+/g, ' '); return t.length > 140 ? t.slice(0, 139) + '…' : t }

/** Blocos prontos (c-) e cognatos (k-) usam os mesmos cartões, mas não são palavras aprendidas do zero. */
const WORD = "substr(wordId,1,2) NOT IN ('k-','c-')"
export const introducedWords = (db: Ctx['db'], programId: string) =>
  (db.prepare(`SELECT COUNT(*) n FROM vocab_cards WHERE programId=? AND ${WORD}`).get(programId) as { n: number }).n
/** Cognatos reconhecidos pelo português: sentido certo em duas datas locais. */
export function recognizedCognates(db: Ctx['db'], programId: string, timezone: string): number {
  const right = db.prepare("SELECT MIN(at) first, MAX(at) last FROM vocab_events WHERE programId=? AND correct=1 AND wordId LIKE 'k-%' GROUP BY wordId").all(programId) as { first: string; last: string }[]
  return right.filter(r => localDate(Date.parse(r.first), timezone) !== localDate(Date.parse(r.last), timezone)).length
}

/**
 * Duas respostas certas, a última pelo menos sete dias depois da primeira: escrita, ou escolha do sentido nas cognatas, nas gramaticais (g-) e nos falsos cognatos (f-).
 * Só a cognata começa pela pergunta de sentido; as outras são apresentadas antes, e isso não muda se saírem da fila e voltarem.
 */
export function consolidatedWords(db: Ctx['db'], programId: string, timezone: string): number {
  const right = db.prepare(`SELECT MIN(e.at) first, MAX(e.at) last FROM vocab_events e WHERE e.programId=? AND e.correct=1 AND ${WORD}
    AND e.step=CASE WHEN substr(e.wordId,1,2) IN ('g-','f-') THEN 'meaning' ELSE CASE (SELECT f.step FROM vocab_events f WHERE f.programId=e.programId AND f.wordId=e.wordId ORDER BY f.at, f.rowid LIMIT 1) WHEN 'meaning' THEN 'meaning' ELSE 'recall' END END
    GROUP BY e.wordId`).all(programId) as { first: string; last: string }[]
  const day = (at: string) => localDate(Date.parse(at), timezone)
  return right.filter(r => daysBetween(day(r.first), day(r.last)) >= 7).length
}

/** Na ordem em que aparecem: ordenar pelo acerto pareceria um ranking. */
const FORMAT: Record<ItemKind, string> = {
  read_fact: 'Achar uma informação no texto', read_meaning: 'Dizer o sentido do texto', read_infer: 'Concluir a partir do texto', cloze: 'Completar a frase', reconstruct: 'Montar a frase',
  transform: 'Transformar a frase', correct: 'Corrigir a frase', translate: 'Passar para o inglês', compose: 'Escrever um texto', summarize: 'Resumir', transfer: 'Usar em situação nova',
}
const FORMAT_MIN = 20

/**
 * Acerto sem ajuda na primeira volta a uma habilidade, sete dias civis ou mais depois do último treino dela, por formato desse treino.
 * O formato é o do exercício treinado, não o da revisão. Cada formato respondido naquele dia recebe um caso; por isso a mesma revisão pode contar em mais de um.
 * Se houve contato antes dos sete dias, não há caso: o acerto poderia vir desse contato. Comparação A/B, exemplo guiado e pergunta que não mede a habilidade contam só como contato; prova não entra.
 * Limite: formatos usados no mesmo dia dividem o resultado, e a dificuldade e a habilidade variam entre eles. Descreve, não indica causa.
 */
export function laterByFormat(db: Ctx['db'], programId: string, timezone: string): ProgressView['formats'] {
  const rows = db.prepare(`SELECT p.skillId||'|'||p.modality target, json_extract(p.content,'$.item.kind') kind, p.presentedAt at,
      CASE WHEN p.guided=1 OR e.guided=1 OR p.assignmentId IS NOT NULL OR e.outcome='invalid' OR e.aboutSkill=0 THEN NULL ELSE e.outcome END outcome
    FROM presentations p JOIN sessions s ON s.id=p.sessionId LEFT JOIN evidence e ON e.presentationId=p.id AND e.current=1 AND e.firstTry=1
    WHERE s.programId=? AND p.usage='practice' ORDER BY p.presentedAt, p.seq`).all(programId) as { target: string; kind: ItemKind; at: string; outcome: Outcome | null }[]
  const later = new Map<ItemKind, { hit: number; n: number }>()
  const last = new Map<string, { day: string; kinds: Set<ItemKind> }>()
  for (const r of rows) {
    const day = localDate(Date.parse(r.at), timezone)
    let training = last.get(r.target)
    if (training?.day !== day) {
      if (training && r.outcome && r.outcome !== 'pending' && daysBetween(training.day, day) >= 7) for (const kind of training.kinds) {
        const x = later.get(kind) ?? { hit: 0, n: 0 }
        later.set(kind, { hit: x.hit + Number(r.outcome === 'pass'), n: x.n + 1 })
      }
      last.set(r.target, training = { day, kinds: new Set() })
    }
    if (r.outcome) training.kinds.add(r.kind)
  }
  return (Object.keys(FORMAT) as ItemKind[]).flatMap(kind => { const x = later.get(kind); return x && x.n >= FORMAT_MIN ? [{ label: FORMAT[kind], later: x }] : [] })
}

export function createProgress(
  ctx: Ctx, adaptive: Pick<Adaptive, 'summary'>, tutor?: { progress(programId: string): ProgressView['tutor'] }, vocab?: Pick<VocabStore, 'readingById'>,
): Progress {
  const st = createStore(ctx)

  /** Primeira verificação de um par cuja segunda ainda pode vir: mostrar a correção agora ajudaria na outra. */
  const heldProbes = (programId: string) => new Map(st.all<{ id: string; key: string }>(
    `SELECT p.id, p.skillId||'|'||p.modality key FROM presentations p JOIN method_assignments a ON a.id=p.assignmentId JOIN method_assignments b ON b.pairId=a.pairId AND b.id<>a.id
     WHERE a.programId=? AND p.slot='probe' AND b.contamination IS NULL AND b.windowEnd>=?
       AND NOT EXISTS (SELECT 1 FROM method_outcomes o WHERE o.assignmentId=b.id AND o.horizon='main')`, programId, new Date(ctx.clock.now()).toISOString()).map(r => [r.id, r.key]))

  /** Uma linha por apresentação, com a primeira tentativa e a nota vigente dela. */
  const rowsOf = (programId: string) => st.all<Row>(
    `SELECT s.id sessionId, s.ordinal, s.kind, p.id presentationId, p.seq, p.content, p.slot, p.skillId, p.modality, p.familyId, p.difficulty, p.usage, p.guided, p.assistance, p.state,
       p.readingMs, p.reopened, p.activeMs ms, p.presentedAt, x.status examStatus, a.id attemptId, a.text, a.kind attemptKind, COALESCE(a.pasted,0) pasted,
       COALESCE(a.assistanceAtSubmit,'H0') assistanceAtSubmit, COALESCE(a.spentMs,0) spentMs, a.submittedAt, (SELECT e.aboutSkill FROM evidence e WHERE e.gradeId=g.id) aboutSkill, g.status gradeStatus, g.score, g.pass, g.result, g.source
     FROM presentations p JOIN sessions s ON s.id=p.sessionId LEFT JOIN assessments x ON x.sessionId=s.id
     LEFT JOIN attempts a ON a.presentationId=p.id AND a.attemptNo=1 LEFT JOIN grades g ON g.attemptId=a.id AND g.current=1
     WHERE s.programId=? ORDER BY p.presentedAt, s.startedAt, p.seq`, programId)

  function practice(programId: string, rows: Row[], held: Map<string, string>): ProgressView['practice'] {
    const tries = st.firstTries(programId).filter(e => e.usage === 'practice' && !e.guided && !held.has(e.presentationId))
    const status = st.skillStatus(programId)
    const exposures = rows.filter(r => r.usage === 'practice').map(r => ({ key: `${r.skillId}|${r.modality}`, at: Date.parse(r.presentedAt), family: r.familyId, id: r.presentationId }))
    const byKey = Map.groupBy(exposures, e => e.key)
    return MODALITIES.map(modality => {
      const own = tries.filter(e => e.modality === modality)
      const judged = own.filter(e => e.outcome !== 'pending' && e.outcome !== 'invalid')
      const s = summarize(own.map(e => e.outcome))
      const h0 = judged.filter(e => e.outcome !== 'assisted').length
      const before = (e: { presentationId: string; skillId: string }) => {
        const list = byKey.get(`${e.skillId}|${modality}`) ?? []
        return list.slice(0, list.findIndex(x => x.id === e.presentationId))
      }
      const at = new Map(exposures.map(x => [x.id, x.at]))
      const transfer = judged.filter(e => { const b = before(e); return e.aboutSkill && b.length > 0 && b.every(x => x.family !== e.familyId) })
      // Atraso real: nenhum contato com o alvo nos sete dias anteriores.
      const retention = judged.filter(e => { const last = before(e).at(-1); return !!e.aboutSkill && !!last && at.get(e.presentationId)! - last.at >= 7 * DAY })
      const wins = (xs: { outcome: Outcome }[]) => xs.filter(x => x.outcome === 'pass').length
      const rate = (label: string, hit: number, n: number, empty: string): Rate => ({ label, hit, n, note: n === 0 ? empty : n < 5 ? 'Amostra pequena' : null })
      return {
        modality,
        autonomy: rate('Autonomia no treino', s.successes, s.n, 'Sem oportunidades ainda'),
        h0: rate('Acertos nas tentativas sem ajuda', s.successes, h0, 'Sem tentativas ainda'),
        help: rate('Uso de ajuda', s.n - h0, s.n, 'Sem oportunidades ainda'),
        transfer: rate('Em situações novas', wins(transfer), transfer.length, 'Sem situações novas ainda'),
        retention: rate('Depois de sete dias ou mais', wins(retention), retention.length, 'Aguardando revisão'),
        independentUnits: status.filter(x => x.modality === modality && ![...held.values()].includes(`${x.skillId}|${modality}`) && (x.state === 'independent' || x.state === 'retained')).length,
      }
    })
  }

  const exam = (r: Row) => JSON.parse(r.content) as AssessmentItem
  /** Prova só aparece depois de entregue por inteiro. */
  const delivered = (r: Row) => r.usage === 'assessment' && r.examStatus !== null && r.examStatus !== 'open' && r.state !== 'INVALID'
  const scoreOf = (r: Row) => r.gradeStatus === 'judged' ? r.score : null
  const ordinalOf = (r: Row) => r.ordinal ?? FOLLOWUP_ORDINAL
  const mean = (xs: (number | null)[]) => xs.length && xs.every(x => x !== null) ? xs.reduce<number>((a, b) => a + b!, 0) / xs.length : null

  function assessments(rows: Row[], tz: string): ProgressView['assessments'] {
    const core = Map.groupBy(rows.filter(r => delivered(r) && r.slot === 'core'), r => r.sessionId)
    return [...core.values()].flatMap(list => MODALITIES.map(modality => {
      const own = list.filter(r => r.modality === modality)
      const scores = own.map(scoreOf), full = scores.length >= 6
      return {
        ordinal: ordinalOf(list[0]!), date: localDate(Date.parse(list.at(-1)!.submittedAt ?? list.at(-1)!.presentedAt), tz), modality,
        score: full ? mean(scores) : null, scores, judged: scores.filter(s => s !== null).length, total: Math.max(6, scores.length),
        waiting: full && scores.includes(null) && own.every(r => scoreOf(r) !== null || r.gradeStatus === 'pending' || r.gradeStatus === 'disputed'),
      }
    }))
  }

  function criticalDetail(r: Row): string | null {
    if (r.gradeStatus !== 'judged' || !r.result) return null
    const v = JSON.parse(r.result) as Verdict
    if (v.criticalError) return v.criticalError
    const lost = exam(r).item.private.facts.find(f => f.critical && v.factResults.some(x => x.id === f.id && x.result === 'contradicted'))
    return lost ? `Detalhe perdido: ${lost.meaningPt}` : null
  }
  /** Nota alta com o pedido incompleto não pode parecer aprovação. */
  function omission(r: Row): string | null {
    return r.gradeStatus === 'judged' && r.pass === 0 && r.result ? omissionNote(exam(r).item, JSON.parse(r.result) as Verdict) : null
  }

  function cases(rows: Row[]): ProgressView['cases'] {
    const parts = rows.filter(r => delivered(r) && (r.slot === 'case-read' || r.slot === 'case-write'))
    return [...Map.groupBy(parts, r => `${r.sessionId}|${exam(r).caseId}`).values()].map(list => {
      const read = list.find(r => r.slot === 'case-read'), write = list.find(r => r.slot === 'case-write')
      const a = read ? scoreOf(read) : null, b = write ? scoreOf(write) : null
      const critical = list.map(criticalDetail).find(x => x !== null) ?? null
      const alone = [read, write].every(r => r?.pass === 1 && r.assistanceAtSubmit === 'H0' && !r.pasted)
      const verdict = a === null || b === null ? 'Sem evidência' : critical ? 'Ainda em prática' : alone ? 'Fez sozinho'
        : read!.pass === 1 || write!.pass === 1 || (a >= 50 && b >= 50) ? 'Parcial' : 'Ainda em prática'
      const { caseId, caseTitle } = exam(list[0]!)
      return { ordinal: ordinalOf(list[0]!), caseId: caseId ?? '', title: caseTitle ?? '', read: a, write: b, verdict, criticalDetail: critical ?? list.map(omission).find(x => x !== null) ?? null }
    })
  }

  /** Parcela própria da prova. Trocada por problema técnico, vale só a última forma. */
  function tasks(rows: Row[]): ProgressView['tasks'] {
    const forms = Map.groupBy(rows.filter(r => r.examStatus !== 'open' && r.usage === 'assessment' && r.slot.startsWith('task-')), r => r.sessionId)
    const passed = new Set<number>()
    const list = [...forms.values()].map(all => {
      const { caseId, caseTitle, task } = exam(all.at(-1)!)
      const own = all.filter(r => delivered(r) && exam(r).caseId === caseId)
      const reads = own.filter(r => r.slot === 'task-read'), write = own.find(r => r.slot === 'task-write')
      const judged = reads.filter(r => r.gradeStatus === 'judged'), hit = judged.filter(r => r.pass === 1).length
      const v = write?.gradeStatus === 'judged' ? JSON.parse(write.result!) as Verdict : null
      const critical = write ? exam(write).item.private.facts.filter(f => f.critical) : []
      const got = (id: string) => v?.factResults.find(f => f.id === id)?.result
      // Nota local não traz fatos: aprovada ou zerada, vale para todos.
      const met = critical.filter(f => v?.factResults.length ? got(f.id) === 'met' : write?.pass === 1)
      const pending = own.some(r => r.gradeStatus === 'pending' || r.gradeStatus === 'disputed')
      const lost = reads.length < 3 || !write || own.some(r => r.gradeStatus === 'inconclusive' || r.gradeStatus === 'invalid')
      const pasted = own.some(r => r.pasted), assistance = own.map(r => r.assistanceAtSubmit).sort().at(-1) ?? 'H0'
      const missing = critical.filter(f => !met.includes(f)).map(f => f.meaningPt[0]!.toLowerCase() + f.meaningPt.slice(1))
      const reasons = lost ? ['Uma parte teve problema e ficou sem nota.'] : pending ? ['Falta correção.'] : [
        ...(pasted ? ['Houve texto colado.'] : []), ...(assistance !== 'H0' ? ['Houve ajuda.'] : []), ...(hit < 3 ? [`Leitura: ${hit} de 3 respostas certas.`] : []),
        ...(write.pass === 1 ? [] : [`Escrita: ${criticalDetail(write) ?? (missing.length ? `faltou ${missing.join('; ')}` : 'o pedido ainda não foi cumprido')}.`]),
      ]
      const [min, max] = task!.words
      if (write?.pass === 1) passed.add(ordinalOf(write))
      return {
        ordinal: ordinalOf(all[0]!), title: caseTitle ?? '', version: task!.version, read: { hit, n: judged.length }, write: write ? scoreOf(write) : null, facts: { hit: met.length, n: v ? critical.length : 0 },
        organization: v?.levels?.clarity ?? null, words: words(write?.text ?? ''), range: [min, max] as [number, number], extended: ownLength(write?.text ?? '', write ? exam(write).item.public.passageEn! : '') >= min,
        minutes: Math.round(own.reduce((n, r) => n + r.ms, 0) / MIN), assistance, pending, autonomy: lost || pending ? null : !reasons.length,
        verdict: lost ? 'Sem conclusão' as const : pending ? 'Aguardando correção' as const : reasons.length ? 'Ainda em prática' as const : 'Fez sozinho' as const, reason: reasons.join(' ') || null, comparison: null as string | null,
      }
    })
    const last = list.find(t => t.ordinal === FOLLOWUP_ORDINAL), base = list.find(t => t.ordinal === 90)
    const line = (t: (typeof list)[number]) => `leitura ${t.read.hit} de 3 e pedido ${passed.has(t.ordinal) ? 'cumprido' : 'não cumprido'}`
    if (last) last.comparison = !base || base.version !== last.version ? 'O dia 90 não teve esta tarefa. Sem base para comparar.'
      : base.autonomy === null || last.autonomy === null ? 'Ainda falta resultado para comparar com o dia 90.' : `Dia 90: ${line(base)}. Reteste: ${line(last)}.`
    return list
  }

  function skills(programId: string, rows: Row[], held: Map<string, string>): ProgressView['skills'] {
    const label = new Map(ctx.content.skills.map(s => [s.id, s.label]))
    const example = new Map<string, string>()
    for (const r of rows) if (r.usage === 'practice' && r.aboutSkill && r.pass === 1 && r.gradeStatus === 'judged' && !r.guided && r.assistanceAtSubmit === 'H0' && !r.pasted && r.text) example.set(`${r.skillId}|${r.modality}`, short(r.text))
    // O estado do alvo já reflete a correção guardada; ele volta à lista quando ela puder aparecer.
    const hidden = new Set(held.values())
    const all = st.skillStatus(programId).filter(s => s.state !== 'unseen' && label.has(s.skillId) && !hidden.has(`${s.skillId}|${s.modality}`)).sort((a, b) => b.lastAt - a.lastAt)
    const view = (group: 'alone' | 'help' | 'next') => (s: (typeof all)[number]) => ({
      group, skillId: s.skillId, label: label.get(s.skillId)!, modality: s.modality, state: STATE[s.state]!, example: example.get(`${s.skillId}|${s.modality}`) ?? null,
      dueAt: s.dueAt === null ? null : new Date(s.dueAt).toISOString(),
    })
    const alone = (s: (typeof all)[number]) => s.state === 'independent' || s.state === 'retained'
    return [
      ...all.filter(alone).map(view('alone')), ...all.filter(s => !alone(s)).map(view('help')),
      ...all.filter(s => s.dueAt !== null).sort((a, b) => a.dueAt! - b.dueAt!).slice(0, 6).map(view('next')),
    ]
  }

  function speed(rows: Row[]): ProgressView['speed'] {
    const observations: SpeedObservation[] = []
    const groups = Map.groupBy(rows.filter(r => r.slot === 'timed-read'), r => `${r.sessionId}|${(JSON.parse(r.content) as CatalogItem).passageGroup}`)
    for (const list of groups.values()) {
      const c = JSON.parse(list[0]!.content) as CatalogItem
      const critical = list.filter(r => (JSON.parse(r.content) as CatalogItem).item.private.facts.some(f => f.critical))
      const ok = (r: Row) => r.gradeStatus === 'judged' && r.pass === 1
      observations.push({
        at: Date.parse(list[0]!.presentedAt), modality: 'READ', words: words(c.item.public.passageEn ?? ''), activeMs: list.find(r => r.readingMs !== null)?.readingMs ?? 0,
        band: list[0]!.difficulty, genre: c.context,
        valid: readingIsValid({
          reopened: list.some(r => r.reopened), assisted: list.some(r => r.assistanceAtSubmit !== 'H0' || r.pasted), correct: list.filter(ok).length,
          criticalCorrect: critical.length > 0 && critical.every(ok),
        }),
      })
    }
    for (const r of rows.filter(x => x.slot === 'timed-write' && x.text)) observations.push({
      at: Date.parse(r.presentedAt), modality: 'WRITE', words: words(r.text!), activeMs: r.spentMs, band: r.difficulty, genre: (JSON.parse(r.content) as CatalogItem).context,
      valid: r.gradeStatus === 'judged' && r.pass === 1 && r.assistanceAtSubmit === 'H0' && !r.pasted && !r.guided,
    })
    return MODALITIES.map(modality => {
      const { median, n } = speedMedian(observations, modality)
      return {
        modality, median: median === null ? null : round1(median), unit: modality === 'READ' ? 'palavras por minuto' : 'segundos até a primeira entrega', n,
        note: median === null ? 'Faltam medições comparáveis: são necessárias três.' : 'Só textos parecidos, sem ajuda e com compreensão confirmada. Não vale nota.',
      }
    })
  }

  /** A medição de toda semana, só com o que o treino já registra. */
  function measures(rows: Row[]): ProgressView['measures'] {
    const own = rows.filter(r => r.kind === 'day' && r.state !== 'INVALID')
    const judged = own.filter(r => r.gradeStatus === 'judged')
    // Um texto conta uma vez, na primeira vez em que aparece.
    const texts = [...Map.groupBy(own.filter(r => r.slot === 'timed-read'), r => (JSON.parse(r.content) as CatalogItem).passageGroup).values()]
    return weeklyMeasures({
      reads: texts.filter(list => !list.some(r => r.reopened)).map(list => ({
        ordinal: list[0]!.ordinal!, words: words((JSON.parse(list[0]!.content) as CatalogItem).item.public.passageEn ?? ''), ms: list.find(r => r.readingMs !== null)?.readingMs ?? 0,
      })),
      answers: judged.filter(r => r.slot === 'long' && !r.guided && !r.pasted && r.assistanceAtSubmit === 'H0').map(r => ({ ordinal: r.ordinal!, pass: r.pass === 1 })),
      // Nota local em mensagem é “não sei” ou texto em português: o corretor não leu, e zero ajustes seria falso.
      drafts: judged.filter(r => r.slot === 'message' && r.source !== 'local').map(r => ({ ordinal: r.ordinal!, words: words(r.text!), issues: (JSON.parse(r.result!) as Verdict).issues.length })),
    })
  }

  /** Texto livre do aluno, escrito sozinho em inglês na primeira tentativa. Um por apresentação, com a nota vigente. */
  function errors(rows: Row[], held: Map<string, string>): ProgressView['errors'] {
    const own = rows.filter(r => r.modality === 'WRITE' && r.kind === 'day' && r.state !== 'INVALID' && (r.usage === 'practice' ? !held.has(r.presentationId) : delivered(r)) && r.attemptKind === 'answer' && r.slot !== 'rewrite'
      && !r.guided && !r.pasted && r.assistanceAtSubmit === 'H0' && !!r.text?.trim() && looksPortuguese(r.text) !== 'pt' && (JSON.parse(r.content) as { item: Item }).item.private.rubric === 'writing')
    const kindOf = (r: Row) => r.usage === 'assessment' ? 'exam' : r.slot === 'check' ? 'check' : 'free'
    return (['free', 'check', 'exam'] as const).map(kind => {
      const texts = own.filter(r => kindOf(r) === kind).map(r => {
        const v = r.gradeStatus === 'judged' ? JSON.parse(r.result!) as Verdict : null
        const critical = new Set((JSON.parse(r.content) as { item: Item }).item.private.facts.filter(f => f.critical).map(f => f.id))
        return {
          week: Math.floor((r.ordinal! - 1) / 7), words: words(r.text!), judged: !!v, pass: r.pass === 1, omitted: !!v?.factResults.some(f => f.result === 'missing' && critical.has(f.id)),
          errors: v?.languageErrors?.coverage === 'complete' ? v.languageErrors.items.length : null,
        }
      })
      const judged = texts.filter(t => t.judged)
      return {
        kind, weeks: Array.from({ length: Math.max(0, ...texts.map(t => t.week + 1)) }, (_, i) => errorRate(texts.filter(t => t.week === i))), total: errorRate(texts),
        done: { hit: judged.filter(t => t.pass).length, n: judged.length }, omissions: judged.filter(t => t.omitted).length, length: median(judged.map(t => t.words)),
      }
    })
  }

  /** §11.1: coortes semanais já fechadas, um alvo por habilidade em cada coorte. */
  function yields(programId: string, rows: Row[], held: Map<string, string>): ProgressView['yields'] {
    const now = ctx.clock.now()
    const ordinal = new Map(rows.map(r => [r.presentationId, r.ordinal]))
    const tries = st.firstTries(programId).filter(e => e.usage === 'practice' && e.aboutSkill && !e.guided && e.outcome !== 'invalid' && !held.has(e.presentationId))
    return MODALITIES.map(modality => {
      const own = tries.filter(e => e.modality === modality)
      const entries: { skillId: string; week: number; at: number; family: string; outcome: Outcome }[] = []
      for (const e of own) {
        const day = ordinal.get(e.presentationId)
        if (day == null || (e.outcome !== 'miss' && e.outcome !== 'assisted')) continue
        const week = Math.floor((day - 1) / 7)
        if (!entries.some(x => x.week === week && x.skillId === e.skillId)) entries.push({ skillId: e.skillId, week, at: Date.parse(e.at), family: e.familyId, outcome: e.outcome })
      }
      const closes = new Map<number, number>()
      for (const e of entries) closes.set(e.week, Math.max(closes.get(e.week) ?? 0, e.at + 14 * DAY))
      const pairs = entries.filter(e => closes.get(e.week)! <= now).map((e): YieldPair => {
        const test = own.find(x => x.skillId === e.skillId && x.familyId !== e.family && Date.parse(x.at) - e.at >= 7 * DAY && Date.parse(x.at) - e.at <= 14 * DAY)
        const following = entries.find(x => x.skillId === e.skillId && x.at > e.at)?.at ?? Infinity
        const end = test ? Date.parse(test.at) : e.at + 14 * DAY
        // Cada apresentação conta em uma só coorte: a mais recente que já estava aberta.
        const ms = rows.filter(r => r.usage === 'practice' && r.skillId === e.skillId && r.modality === modality)
          .filter(r => { const at = Date.parse(r.submittedAt ?? r.presentedAt); return at >= e.at && at <= end && at < following }).reduce((n, r) => n + r.ms, 0)
        return { id: `${e.week}|${e.skillId}`, initial: e.outcome, after: test?.outcome ?? null, days: test ? (Date.parse(test.at) - e.at) / DAY : 0, sameFamily: false, minutes: ms / MIN }
      })
      const y = delayedYield(pairs)
      return {
        modality, passed: y.passed, observed: y.observed, eligible: y.eligible, minutes: round1(pairs.reduce((n, p) => n + p.minutes, 0)), perHour: y.perHour === null ? null : round1(y.perHour),
        note: y.perHour === null ? 'Amostra insuficiente' : 'Alvos recuperados sem ajuda de 7 a 14 dias depois. Não mede causa.',
      }
    })
  }

  function report(list: ProgressView['assessments'], cs: ProgressView['cases'], sk: ProgressView['skills'], rows: Row[]): ProgressView['report'] {
    const days = [...new Set(list.map(a => a.ordinal))].sort((a, b) => a - b).filter(o => o !== FOLLOWUP_ORDINAL)
    const first = days[0], last = days.at(-1)
    if (first === undefined || last === undefined || first === last) return null
    const name = { READ: 'Leitura', WRITE: 'Escrita' }
    const lines: string[] = MODALITIES.map(m => {
      const [a, b] = [first, last].map(o => list.find(x => x.ordinal === o && x.modality === m)!)
      return a!.score === null || b!.score === null ? `${name[m]}: ainda falta correção para comparar as médias.`
        : `${name[m]}: média ${Math.round(a!.score)} no dia ${first} e ${Math.round(b!.score)} no dia ${last}, em seis questões cada.`
    })
    const alone = (o: number) => cs.filter(c => c.ordinal === o && c.verdict === 'Fez sozinho').length
    const has = (o: number) => cs.some(c => c.ordinal === o)
    if (has(first) && has(last)) lines.push(`Situações práticas resolvidas sem ajuda: ${alone(first)} de ${cs.filter(c => c.ordinal === first).length} no dia ${first} e ${alone(last)} de ${cs.filter(c => c.ordinal === last).length} no dia ${last}.`)
    for (const o of [first, last]) {
      const text = rows.findLast(r => delivered(r) && r.ordinal === o && r.modality === 'WRITE' && (r.slot === 'core' || r.slot === 'case-write') && !!r.text?.trim())?.text
      if (text) lines.push(`Você escreveu no dia ${o}: “${short(text)}”`)
    }
    const solved = sk.filter(s => s.group === 'alone' && s.modality === 'WRITE').slice(0, 3).map(s => s.label)
    if (solved.length) lines.push(`Já faz sozinho na escrita: ${solved.join('; ')}.`)
    const missing = sk.filter(s => s.group === 'help').slice(0, 3).map(s => s.label)
    if (missing.length) lines.push(`Ainda precisa de prática: ${[...new Set(missing)].join('; ')}.`)
    return { firstOrdinal: first, lastOrdinal: last, lines }
  }

  function vocabulary(programId: string, tz: string): ProgressView['vocabulary'] {
    const cards = st.all<{ wordId: string; due: number }>('SELECT wordId, dueAt<=? due FROM vocab_cards WHERE programId=?', new Date(ctx.clock.now()).toISOString(), programId)
    const resting = restingWords(ctx.db, programId, localDate(ctx.clock.now(), tz))
    const readings = st.all<{ textId: string; kind: string; ordinal: number; localDate: string; status: string; activeMs: number; hits: number | null; total: number | null }>('SELECT * FROM readings WHERE programId=? ORDER BY ordinal', programId)
    return {
      introduced: introducedWords(ctx.db, programId), cognates: recognizedCognates(ctx.db, programId, tz), consolidated: consolidatedWords(ctx.db, programId, tz), due: cards.filter(c => c.due && !resting.has(c.wordId)).length,
      readingMinutes: Math.round(readings.reduce((n, r) => n + r.activeMs, 0) / MIN), textsRead: readings.filter(r => r.status === 'done').length,
      checks: readings.filter(r => r.kind === 'check' && r.status === 'done' && r.hits !== null).map(r => ({
        ordinal: r.ordinal, date: r.localDate, words: words(vocab?.readingById(r.textId)?.paragraphs.join(' ') ?? ''), result: { hit: r.hits!, n: r.total ?? 0 },
      })),
    }
  }

  /** Medição semanal (docs/ESCADA.md): cinco frases que nunca aparecem no treino e um texto. */
  function checks(programId: string, tz: string): ProgressView['checks'] {
    const rows = st.all<{ sessionId: string; ordinal: number; at: string; content: string; text: string; status: string; pass: number | null; score: number | null; result: string }>(
      `SELECT p.sessionId, s.ordinal, p.presentedAt at, p.content, a.text, g.status, g.pass, g.score, g.result FROM presentations p JOIN sessions s ON s.id=p.sessionId
       JOIN attempts a ON a.presentationId=p.id AND a.attemptNo=1 JOIN grades g ON g.attemptId=a.id AND g.current=1
       WHERE s.programId=? AND p.slot='check' AND p.state<>'INVALID' ORDER BY p.presentedAt, p.seq`, programId)
    return [...Map.groupBy(rows, r => r.sessionId).values()].reverse().map(group => {
      const all = group.map(r => ({ ...r, item: (JSON.parse(r.content) as CatalogItem).item, ok: r.status === 'judged' ? r.pass === 1 : null }))
      const lines = all.filter(r => r.item.kind !== 'compose'), text = all.find(r => r.item.kind === 'compose')
      return {
        date: localDate(Date.parse(all[0]!.at), tz), ordinal: all[0]!.ordinal, pending: all.filter(r => r.status === 'pending' || r.status === 'disputed').length,
        right: lines.filter(r => r.ok).length, total: lines.length, longest: Math.max(0, ...lines.filter(r => r.ok).map(r => words(r.text))), textWords: words(text?.text ?? ''), textScore: text?.score ?? null, textPass: text?.ok ?? null,
        answers: all.map(r => ({ pt: r.item.public.stimulus ?? r.item.public.instructionPt, answer: r.text, example: (JSON.parse(r.result) as { suggestionEn: string | null }).suggestionEn ?? r.item.private.examples[0]!, pass: r.ok })),
      }
    })
  }

  function getProgress(): ProgressView {
    const programId = st.program()?.id ?? ''
    const tz = st.profile()?.timezone ?? 'America/Sao_Paulo'
    const today = localDate(ctx.clock.now(), tz)
    const rows = rowsOf(programId)
    const sessions = st.all<{ id: string; kind: string; ordinal: number | null; status: string; activeMs: number; stopReason: string | null; startLocalDate: string; localCompletionDate: string | null }>(
      'SELECT id, kind, ordinal, status, activeMs, stopReason, startLocalDate, localCompletionDate FROM sessions WHERE programId=? ORDER BY startedAt', programId)
    const done = sessions.filter(s => s.kind === 'day' && s.status === 'COMPLETED').sort((a, b) => a.ordinal! - b.ordinal!)
    const start = sessions.find(s => s.kind === 'day')?.startLocalDate
    const finished = done.find(s => s.ordinal === 90)?.localCompletionDate ?? null
    const followup = sessions.find(s => s.kind === 'followup')
    const availableOn = finished ? addDays(finished, 30) : null
    const status = !followup ? 'none' as const : followup.status === 'COMPLETED' ? 'done' as const : 'open' as const
    const count = Object.fromEntries(st.all<{ status: string; n: number }>(
      `SELECT g.status, COUNT(*) n FROM grades g JOIN attempts a ON a.id=g.attemptId JOIN presentations p ON p.id=a.presentationId JOIN sessions s ON s.id=p.sessionId
       WHERE s.programId=? AND g.current=1 AND p.state<>'INVALID' GROUP BY g.status`, programId).map(r => [r.status, r.n]))
    const weekly = st.get<{ facts: string }>('SELECT facts FROM weekly_pairs WHERE programId=? ORDER BY ordinal DESC LIMIT 1', programId)
    const marks = assessments(rows, tz), cs = cases(rows), held = heldProbes(programId), sk = skills(programId, rows, held)
    return {
      measures: measures(rows), errors: errors(rows, held),
      completed: done.length, calendarDays: start ? Math.max(1, daysBetween(start, finished ?? today) + 1) : 0,
      activeMinutes: Math.round(sessions.reduce((n, s) => n + s.activeMs, 0) / MIN), reducedSessions: done.filter(s => s.stopReason === 'reduced').length,
      pending: { waiting: count.pending ?? 0, disputed: count.disputed ?? 0, inconclusive: count.inconclusive ?? 0 },
      assessments: marks, practice: practice(programId, rows, held), skills: sk, cases: cs, tasks: tasks(rows), checks: checks(programId, tz), weekly: weekly ? JSON.parse(weekly.facts) as ProgressView['weekly'] : null,
      speed: speed(rows), yields: yields(programId, rows, held),
      days: done.map(s => ({ ordinal: s.ordinal!, date: s.localCompletionDate!, activeMinutes: Math.round(s.activeMs / MIN), reason: s.stopReason ?? '', sessionId: s.id })),
      adaptive: adaptive.summary(programId),
      followup: { available: availableOn !== null && status !== 'done' && (status === 'open' || today >= availableOn), availableOn, status },
      report: report(marks, cs, sk, rows), vocabulary: vocabulary(programId, tz), formats: laterByFormat(ctx.db, programId, tz), tutor: tutor?.progress(programId) ?? { weeks: [], targets: [] },
    }
  }

  function getEvidence(sessionId: string): EvidenceDetail | null {
    const s = st.session(sessionId)
    if (!s) return null
    const rows = st.all<{
      presentationId: string; content: string; modality: Modality; usage: string; state: string; attemptId: string; text: string; assistance: Assistance
      gradeStatus: Grade['status'] | null; score: number | null; pass: number | null; result: string | null
    }>(`SELECT p.id presentationId, p.content, p.modality, p.usage, p.state, a.id attemptId, a.text, a.assistanceAtSubmit assistance, g.status gradeStatus, g.score, g.pass, g.result
        FROM attempts a JOIN presentations p ON p.id=a.presentationId LEFT JOIN grades g ON g.attemptId=a.id AND g.current=1 WHERE p.sessionId=? ORDER BY p.seq, a.attemptNo`, sessionId)
    const exam = st.get<{ status: string }>('SELECT status FROM assessments WHERE sessionId=?', sessionId)
    const probes = heldProbes(s.programId)
    const collected = exam ? exam.status !== 'open' : s.status === 'COMPLETED'
    return {
      ordinal: s.ordinal ?? (s.kind === 'followup' ? FOLLOWUP_ORDINAL : 0), date: s.localCompletionDate ?? s.startLocalDate,
      entries: rows.map(r => {
        const { item, explanationPt } = JSON.parse(r.content) as { item: Item; explanationPt?: string }
        const assessment = r.usage === 'assessment'
        // Prova em coleta ou verificação guardada: só a resposta do aluno, sem julgamento.
        const hidden = (assessment && !collected) || probes.has(r.presentationId)
        const judged = !hidden && r.gradeStatus === 'judged'
        const verdict: Feedback['verdict'] = hidden || !r.gradeStatus || r.gradeStatus === 'pending' || r.gradeStatus === 'disputed' ? 'pending' : !judged ? 'inconclusive' : r.pass ? 'pass' : r.score! >= 50 ? 'partial' : 'miss'
        // A explicação do item pode conter a solução: só com o treino encerrado.
        const told = judged ? verdictOf({ result: r.result! } as Grade) : null, lost = told && !r.pass ? omissionNote(item, told) : null
        const explanation = told ? [lost, told.feedbackPt].filter(Boolean).join(' ') || (s.status === 'COMPLETED' ? explanationPt : null) || null : null
        return {
          presentationId: r.presentationId, attemptId: r.attemptId, prompt: [item.public.instructionPt, item.public.stimulus].filter(Boolean).join('\n'), passage: item.public.passageEn,
          answer: r.text, verdict, score: judged ? r.score : null, assistance: r.assistance, explanation, modality: r.modality, assessment, canDispute: judged, disputed: !hidden && r.gradeStatus === 'disputed',
        }
      }),
    }
  }

  function getExplained(): Explained[] {
    const program = st.program()
    if (!program) return []
    const held = heldProbes(program.id)
    type Row = { conceptId: string; version: string; kind: string; level: number; presentationId: string; exposureMs: number; replays: number; another: number; asked: number; interrupted: number; shownAt: string; familyId: string; outcome: string | null }
    const rows = st.all<Row>(`SELECT x.*, p.familyId, v.outcome FROM explanations x JOIN presentations p ON p.id=x.presentationId JOIN sessions s ON s.id=p.sessionId
      LEFT JOIN evidence v ON v.presentationId=p.id AND v.current=1 AND v.firstTry=1 WHERE s.programId=? ORDER BY x.shownAt, p.seq`, program.id).filter(r => !held.has(r.presentationId))
    const sum = (list: Row[], f: (r: Row) => number) => list.reduce((n, r) => n + f(r), 0)
    return [...Map.groupBy(rows, r => `${r.conceptId} ${r.version} ${r.kind}`).values()].map(list => {
      const seen = list.filter(r => r.exposureMs > 0), answered = (r: Row) => r.outcome === 'pass' || r.outcome === 'miss' || r.outcome === 'assisted'
      const after = (fits: (then: Row, first: Row) => boolean): Fraction => {
        const found = seen.flatMap(r => rows.find(n => n.conceptId === r.conceptId && n.shownAt > r.shownAt && answered(n) && fits(n, r)) ?? [])
        return { hit: found.filter(r => r.outcome === 'pass').length, n: found.length }
      }
      const { conceptId: concept, version, kind } = list[0]!
      return { concept, version, kind, shown: seen.length, seconds: Math.round(sum(seen, r => r.exposureMs) / 1000), replays: sum(seen, r => r.replays), more: sum(seen, r => r.another), asked: sum(seen, r => r.asked), cut: sum(seen, r => r.interrupted),
        next: after(() => true), other: after((n, r) => n.familyId !== r.familyId), week: after((n, r) => Date.parse(n.shownAt) - Date.parse(r.shownAt) >= 7 * DAY) }
    }).filter(e => e.shown)
  }

  return { getProgress, getEvidence, getExplained }
}
