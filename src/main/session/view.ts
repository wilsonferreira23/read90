// Única projeção que sai do processo principal. Campos escolhidos um a um: nada privado passa por espalhamento.
import type { Explanation, Feedback, PublicItem, SessionView } from '../../shared/api.ts'
import { breakPoints, isExam } from '../../domain/budget.ts'
import { situation, spokenParts } from '../../content/spoken.ts'
import { type Case, changedSentence, concepts, dayScenes, explain, explainParts } from '../../content/explain/index.ts'
import { levelFor, type Past } from '../../domain/explain.ts'
import { looksPortuguese } from '../../domain/grading.ts'
import { diff } from '../../domain/words-diff.ts'
import type { CatalogItem, Item } from '../../domain/types.ts'
import { rewriteOf } from './message.ts'
import type { Picker } from './pick.ts'
import type { Summaries } from './summary.ts'
import type { Games } from './games.ts'
import type { Words } from './words.ts'
import { type Attempt, catalogOf, DAY, examOf, type Grade, isLadder, itemOf, MIN, omissionNote, type Presentation, sealed, type Session, type Store, verdictOf } from './store.ts'

export const MAX_TRIES = 3
/** Sem o exemplo: a frase inteira e, se ainda houver erro, só o pedaço errado. Mais que isso tirou tempo das frases novas na simulação (docs/METODO.md). */
const MAX_REWRITES = 2
/** Segundos. */
export const LONG_WRITING = 400
/** Sem correção por enquanto, a pessoa confere a própria mensagem. */
const SELF_CHECK = ['Cada parte do pedido está na mensagem?', 'Toda frase diz quem faz e tem verbo?', 'Os verbos estão no tempo certo: ontem, hoje ou amanhã?']

/** Pistas H1–H3 disponíveis no item; H4 é a resposta-modelo. */
export const hintsOf = (item: Item) => item.private.hints.slice(0, 3)

/** `fits`: outra passada cabe até o teto do treino, no tempo da pessoa. */
export function nextStep(p: Presentation, attempts: Attempt[], g: Grade, fits = true): Feedback['next'] {
  const last = attempts.at(-1)!
  // A mensagem do dia é reescrita uma vez, mesmo quando passou. Com H4 nela, a reescrita vem depois, por message.ts.
  if (p.slot === 'rewrite') return 'advance'
  if (p.slot === 'message' && last.kind === 'answer') return attempts.length === 1 && p.assistance !== 'H4' && (g.status === 'judged' || g.status === 'disputed') ? 'retry' : 'advance'
  if (p.usage === 'assessment' || g.status !== 'judged' && g.status !== 'disputed' || g.pass) return 'advance'
  if (last.kind === 'reconstruct') return fits && attempts.filter(a => a.kind === 'reconstruct').length < MAX_REWRITES ? 'reconstruct' : 'advance'
  if (!fits || last.assistanceAtSubmit === 'H4') return 'advance'
  // Redação longa não se refaz inteira: o erro volta em frase curta, no reparo.
  if (p.modality === 'WRITE' && catalogOf(p).seconds >= LONG_WRITING) return 'advance'
  const tries = attempts.filter(a => a.kind !== 'reconstruct').length
  const { item, ladder } = catalogOf(p), free = !!ladder && item.kind === 'compose'
  // Degrau aberto: uma nova tentativa e segue, sem três redações iguais.
  if (last.kind !== 'unknown' && tries < (free ? 2 : MAX_TRIES) && p.assistance !== 'H4') return 'retry'
  // O degrau seguinte já pede a mesma frase, maior.
  if (free || p.slot === 'ladder' && ladder!.rung < 3) return 'advance'
  return p.modality === 'WRITE' ? 'reconstruct' : 'advance'
}

export function createViews(st: Store, picker: Picker, summaries: Summaries, words: Words, games: Games) {
  const { content } = st.ctx

  /** Resposta escrita que passou com ajustes, fora de prova e de mensagem (que já têm a própria reescrita). */
  function canFix(s: Session, p: Presentation, aid: string): boolean {
    const g = st.grade(aid)
    return !!g?.pass && p.modality === 'WRITE' && p.usage !== 'assessment' && p.slot !== 'message' && p.slot !== 'rewrite' && p.assistance !== 'H4'
      && catalogOf(p).seconds < LONG_WRITING && st.attempts(p.id).length < MAX_TRIES && pointsOf(aid).length > 0 && picker.againFits(s, p)
  }

  /** A resposta anterior com só a parte errada aberta; null quando é melhor reescrever tudo. */
  function fixOf(p: Presentation, last: Attempt | undefined): PublicItem['fix'] {
    if (!last || p.state !== 'OPEN' || last.kind !== (st.session(p.sessionId)!.state.reconstructing ? 'reconstruct' : 'answer') || last.kind === 'answer' && !isLadder(p.slot)) return null
    const g = st.grade(last.id)!, v = verdictOf(g)
    // Resposta aberta só se compara com a correção dela mesma, nunca com o modelo.
    if (itemOf(p).private.rubric === 'writing' && !v.suggestionEn) return null
    const d = diff(last.text, v.suggestionEn ? [v.suggestionEn] : itemOf(p).private.examples)
    if (!d.edits.length || d.edits.length > 4 || d.share < 0.5) return null
    return { note: v.issues[0]?.advicePt || v.feedbackPt || 'Conserte só as partes marcadas.', pieces: d.pieces }
  }

  function item(s: Session, p: Presentation): PublicItem {
    const it = itemOf(p)
    const exam = p.usage === 'assessment'
    const cat = exam ? null : catalogOf(p)
    const attempts = st.attempts(p.id)
    const exposing = s.state.exposing && s.state.pid === p.id
    const step = isLadder(p.slot) ? cat!.ladder! : null, grew = step?.before?.replace(/[.?!]$/, '')
    const timed = cat?.role === 'timed-read'
    const read = timed && s.state.reading?.group === cat!.passageGroup
    const hidden = read && p.reopened === 0
    const hints = hintsOf(it)
    const alone = p.slot === 'long-again'
    // Na hora de responder o exemplo já saiu da tela: sobra só o pedido.
    const askPt = exposing ? it.public.instructionPt : it.public.instructionPt.replace(/^Leia o exemplo\. .*? em inglês esta outra ideia\./, 'Escreva em inglês.')
    let position = exam ? null : picker.textPosition(p)
    const open = Number(p.state === 'OPEN')
    const before = rewriteOf(p) ?? (p.slot === 'message' && attempts[0]?.kind === 'answer' && attempts.length + open === 2 ? attempts[0].id : null)
    if (exam) {
      const { part, caseId, item: { id } } = examOf(p), isTask = part.startsWith('task-')
      // Núcleo, situações e tarefa contam em separado; na tarefa, só a forma em uso.
      const part12 = picker.examItems(s).filter(x => isTask ? x.caseId === caseId : !x.part.startsWith('task-') && (x.part === 'core') === (part === 'core'))
      const ids = part12.map(x => x.item.id).filter(x => x === id || !invalidated(s).has(x))
      position = { index: ids.indexOf(id) + 1, total: ids.length }
    }
    return {
      presentationId: p.id, seq: p.seq, kind: it.kind, modality: p.modality, mode: exposing ? 'exposure' : 'answer', assessment: exam || p.slot === 'check', check: p.slot === 'check',
      ladder: step && {
        fresh: grew && it.public.stimulus!.startsWith(grew) ? it.public.stimulus!.slice(grew.length) : null, gloss: step.support === 0 ? [] : step.gloss,
      },
      fix: fixOf(p, attempts.at(-1)),
      skillLabel: exam ? (p.modality === 'READ' ? 'Leitura' : 'Escrita') : content.skills.find(k => k.id === p.skillId)?.label ?? (p.modality === 'READ' ? 'Leitura' : 'Escrita'),
      instructionPt: s.state.reconstructing && s.state.pid === p.id ? `Agora sem o exemplo: ${askPt}` : askPt,
      passageEn: hidden ? null : it.public.passageEn, stimulus: it.public.stimulus,
      stimulusLocale: it.kind === 'translate' || looksPortuguese(it.public.stimulus ?? '') === 'pt' ? 'pt-BR' : 'en-US', responseLocale: it.public.responseLocale, options: [...it.public.options],
      reread: alone ? 'alone' : p.slot === 'reread' ? 'listen' : null,
      model: exposing && cat?.model ? { en: cat.model.en, note: cat.role === 'demo' ? [] : spokenParts(cat.model.notePt), scenes: cat.role === 'demo' ? dayScenes(it.day) : [] } : null,
      situation: exam || exposing || before || it.public.responseLocale !== 'en-US' || it.public.passageEn || it.public.stimulus || it.public.options.length ? null : situation(it.public.instructionPt, w => content.gloss(w, it)),
      source: exam ? sourceOf(examOf(p).source) : sourceOf(cat!.source), timedReading: timed, passageHidden: hidden, position,
      assistance: p.assistance, hints: exam ? [] : hints.slice(0, p.hintsShown), hintsLeft: exam || exposing || (alone && !attempts.length) ? 0 : Math.max(0, hints.length - p.hintsShown) + Number(attempts.length > 0 && p.assistance !== 'H4'),
      attemptNo: attempts.length + open + Number(p.slot === 'rewrite'), focus: before ? pointsOf(before) : null, draft: p.draft, draftRevision: p.draftRevision,
    }
  }
  const sourceOf = (x: CatalogItem['source']) => x ? { label: x.label, url: x.url } : null
  const invalidated = (s: Session) => new Set(st.all<{ itemId: string }>("SELECT itemId FROM presentations WHERE sessionId=? AND state='INVALID'", s.id).map(r => r.itemId))

  /** Até dois ajustes da tentativa; o trecho só aparece se for literal. */
  function pointsOf(aid: string): Feedback['points'] {
    const { text, presentationId } = st.get<Attempt>('SELECT * FROM attempts WHERE id=?', aid)!, g = st.grade(aid)!, v = verdictOf(g)
    const plain = (s: string) => s.replace(/\s+/g, ' ')
    const lost = g.pass === 0 ? omissionNote(itemOf(st.presentation(presentationId)!), v) : null
    // A parte que faltou vem antes dos ajustes de língua; ajuste sem trecho falaria da mesma falta.
    if (lost) return [{ quote: null, advicePt: lost }, ...v.issues.filter(i => i.quote && plain(text).includes(plain(i.quote))).slice(0, 1).map(({ quote, advicePt }) => ({ quote, advicePt }))]
    const points = v.issues.slice(0, 2).map(i => ({ quote: i.quote && plain(text).includes(plain(i.quote)) ? i.quote : null, advicePt: i.advicePt }))
    return points.length || g.pass || !v.feedbackPt ? points : [{ quote: null, advicePt: v.feedbackPt }]
  }

  /** Práticas anteriores do conceito. Antes de haver registro dele, vale o histórico da habilidade do dia que o ensina. */
  function pastOf(p: Presentation, concept: string): Past[] {
    const { programId } = st.session(p.sessionId)!, days = (at: string) => (st.ctx.clock.now() - Date.parse(at)) / DAY
    type Row = { level: 0 | 1 | 2 | 3 | null; lost: number; at: string; familyId: string; outcome: string | null; hesitated: number | null; communicationPass: number | null }
    const past = (rows: Row[]) => rows.map((r): Past => ({
      pass: r.outcome === null || r.outcome === 'pending' || r.outcome === 'invalid' ? null : r.outcome === 'pass' || r.communicationPass === 1,
      alone: r.outcome === 'pass' && !r.hesitated, familyId: r.familyId, level: r.level, lost: !!r.lost, daysAgo: days(r.at),
    }))
    const tried = 'LEFT JOIN evidence v ON v.presentationId=p.id AND v.current=1 AND v.firstTry=1 LEFT JOIN attempts a ON a.presentationId=p.id AND a.attemptNo=1'
    const own = st.all<Row>(`SELECT x.level, x.another OR x.asked lost, x.shownAt at, p.familyId, v.outcome, a.hesitated, v.communicationPass FROM explanations x JOIN presentations p ON p.id=x.presentationId
      JOIN sessions q ON q.id=p.sessionId ${tried} WHERE x.conceptId=? AND q.programId=? AND p.id<>? ORDER BY x.shownAt DESC LIMIT 12`, concept, programId, p.id)
    if (own.length) return past(own.reverse())
    const day = concepts.find(c => c.id === concept)?.days[0]
    return day ? past(st.all<Row>(`SELECT NULL level, 0 lost, v.occurredAt at, p.familyId, v.outcome, a.hesitated, v.communicationPass FROM presentations p
      JOIN sessions q ON q.id=p.sessionId ${tried} WHERE v.programId=? AND v.skillId=? AND v.modality='WRITE' AND p.id<>? ORDER BY v.occurredAt DESC LIMIT 12`, programId, content.skills[day - 1]!.id, p.id).reverse()) : []
  }

  /** Até três respostas erradas anteriores na mesma ideia, para o professor partir da dificuldade da pessoa. */
  const mistakes = (p: Presentation, concept: string): string[] => st.all<{ text: string }>(`SELECT DISTINCT a.text FROM explanations x JOIN presentations p ON p.id=x.presentationId JOIN sessions q ON q.id=p.sessionId
    JOIN attempts a ON a.presentationId=p.id AND a.kind='answer' JOIN grades g ON g.attemptId=a.id AND g.current=1 AND g.pass=0
    WHERE x.conceptId=? AND q.programId=? AND p.id<>? AND p.usage='practice' ORDER BY a.submittedAt DESC LIMIT 3`, concept, st.session(p.sessionId)!.programId, p.id).map(r => r.text.slice(0, 200))

  /** A frase que explica o resultado: a da pessoa virando a certa, ou a lacuna sendo preenchida. */
  function explanation(p: Presentation, a: Attempt, pass: boolean, suggestion: string | null, quote: string | null): Explanation | null {
    const it = itemOf(p), { stimulus, options } = it.public, examples = it.private.examples, blank = !!stimulus?.includes('___')
    if (sealed(p) || p.modality === 'READ') return null
    const level = (concept: string | null) => concept ? levelFor(pastOf(p, concept), { pass, alone: p.assistance === 'H0' && !a.hesitated && a.attemptNo === 1 }) : 1
    const base = { day: it.day }
    let k: Case | null = null
    if (blank) {
      const right = examples[0]!, wrong = options.filter(o => o !== right)
      k = { ...base, from: stimulus, right: stimulus!.replace('___', right), said: wrong.find(o => o === a.text), rivals: pass ? wrong : [...wrong.filter(o => o === a.text), ...wrong.filter(o => o !== a.text)] }
    } else {
      const near = examples.toSorted((x, y) => diff(a.text, [y]).share - diff(a.text, [x]).share)[0]
      const fixed = pass ? suggestion : suggestion ?? near ?? null
      if (a.kind === 'unknown') k = near ? { ...base, from: it.kind === 'correct' ? stimulus : null, right: examples[0]! } : null
      else if (fixed && (!pass || quote)) { const c = changedSentence(a.text, fixed, quote); k = c && (c.from || it.private.rubric === 'directed') ? { ...base, ...c } : null }
      else if (pass && it.private.rubric === 'directed') k = { ...base, sound: it.kind === 'transform', from: it.kind === 'correct' || it.kind === 'transform' ? stimulus : null, right: near && !diff(a.text, [near]).edits.length ? near : a.text }
    }
    // Sem frase da pessoa para corrigir, a resposta se monta pelas partes do pedido.
    const parts = !pass && it.private.rubric === 'writing' && (a.kind === 'unknown' || !k) ? explainParts({ ...base, id: it.id, right: examples[0]!, asks: it.private.facts.map(f => f.meaningPt) }, level) : null
    return parts ?? (k && explain(k, level))
  }

  function feedback(s: Session, p: Presentation, aid: string): Feedback {
    const it = itemOf(p), cat = catalogOf(p)
    const attempts = st.attempts(p.id)
    const a = attempts.find(x => x.id === aid)!
    const g = st.grade(aid)!
    const v = verdictOf(g)
    const next = nextStep(p, attempts, g, picker.againFits(s, p))
    const base = { presentationId: p.id, attemptId: aid, answer: a.text, next, canDispute: g.status === 'judged' && a.kind !== 'unknown' && a.kind !== 'group-unknown', canFix: canFix(s, p, aid), explain: null, evidence: null }
    if (g.status === 'pending') return { ...base, verdict: 'pending', title: 'Resposta salva. A correção fica para depois.', points: p.slot === 'message' ? SELF_CHECK.map(advicePt => ({ quote: null, advicePt })) : [], suggestionEn: isLadder(p.slot) ? it.private.examples[0]! : null,
      explanationPt: p.modality === 'READ' && p.assistance === 'H4' ? `Resposta possível: ${it.private.examples[0]} ${cat.explanationPt}`.trim() : null }
    if (g.status === 'inconclusive' || g.status === 'invalid') {
      return { ...base, verdict: 'inconclusive', title: 'Não foi possível avaliar esta resposta com segurança.', points: [], suggestionEn: null, explanationPt: 'Ela não conta como erro nem como acerto.' }
    }
    const pass = !!g.pass
    const rewrite = p.slot === 'message' && next === 'retry'
    // O tempo da data pode acabar com a correção na tela: sem outra tentativa, o modelo aparece.
    const revealed = !rewrite && (pass || p.assistance === 'H4' || next === 'advance')
    const missedTarget = pass && v.targetObserved === false
    // Só depois de decidido: a resposta correta não aparece enquanto ainda cabe outra tentativa.
    const model = !revealed || p.modality === 'READ' ? null : pass ? v.suggestionEn : v.suggestionEn ?? it.private.examples[0] ?? null
    // Passar não apaga o que o Claude escreveu: o ajuste aparece mesmo com nota suficiente.
    const points = pointsOf(aid)
    // A frase de sentido já traz a própria explicação; a do dia não fala dela.
    const shown = revealed && a.kind !== 'group-unknown' ? explanation(p, a, pass, v.suggestionEn, points.find(x => x.quote)?.quote ?? null) : null
    const sense = !!content.skills.find(k => k.id === p.skillId)?.sense, scene = sense && !shown?.before ? null : shown
    const evidence = p.modality === 'READ' && revealed && it.public.passageEn && !item(s, p).passageHidden ? /^O texto diz: “(.+)”$/s.exec(cat.explanationPt)?.[1] ?? null : null
    const seen = evidence && it.public.passageEn!.split(/\n+/).some(x => x.includes(evidence)) ? evidence : null
    return {
      ...base, verdict: pass ? 'pass' : (g.score ?? 0) >= 50 || (v.meaningPreserved === true && a.kind !== 'unknown') ? 'partial' : 'miss',
      title: pass && rewrite ? (points.length ? 'Dá para entender. Reescreva com estes ajustes.' : 'Certo. Reescreva e tente melhorar uma frase.') : missedTarget ? 'Você se fez entender. A forma pedida fica para outra frase.' : pass ? (!points.length ? 'Certo.' : p.modality === 'READ' ? 'Certo. Só repare nisto.' : points.length > 1 ? 'Faltam dois ajustes.' : 'Falta só um ajuste.') : a.kind === 'unknown' ? 'Tudo bem. Veja um exemplo.' : omissionNote(it, v) ? 'Falta completar o pedido.' : (g.score ?? 0) >= 50 || v.meaningPreserved ? 'Quase lá.' : 'Ainda não.',
      points, suggestionEn: model && model.trim() !== a.text.trim() ? model : null,
      explain: scene, evidence: seen,
      explanationPt: !revealed || scene ? null : (!pass && p.modality === 'READ' ? `Resposta: ${it.private.examples[0]} ${seen ? '' : cat.explanationPt}`.trim() : (pass && !points.length && v.feedbackPt) || (seen ? '' : cat.explanationPt)) || null,
    }
  }

  function screen(s: Session): SessionView['screen'] {
    const x = s.state
    if (s.status === 'COMPLETED') return { type: 'summary', summary: summaries.read(s.id)! }
    const remainingMinutes = Math.max(0, Math.ceil((s.budgetMs - s.activeMs) / MIN))
    if (s.status === 'BREAK') return { type: 'break', minutes: x.breakMinutes, startedAt: x.breakAt!, kind: s.breaksTaken >= breakPoints(s.track).length ? 'calm' : 'move' }
    if (s.status !== 'ACTIVE') return { type: 'paused', reason: s.status === 'CLOSING' ? 'Falta gravar o encerramento de hoje. Tente de novo.' : x.blockedDate !== null && !st.clockBack(s) ? 'Treino pausado. Sua resposta está salva.' : x.pauseReason, remainingMinutes }
    if (x.idle) return { type: 'idle-check' }
    if (x.screen === 'fatigue') return { type: 'fatigue-check' }
    if (x.screen === 'group') { const o = groupOffer(s)!; return { type: 'group-unknown', band: o.band, count: o.ids.length } }
    if (x.screen === 'words') return { type: 'words', ...words.view(s) }
    if (x.screen === 'game') return { type: 'game', game: games.view(s) }
    const p = x.pid ? st.presentation(x.pid) : undefined
    if (!p) return { type: 'paused', reason: 'Falta carregar a próxima atividade. Tente retomar.', remainingMinutes }
    if (x.screen === 'waiting') return { type: 'waiting', item: item(s, p) }
    if (x.screen === 'feedback') return { type: 'feedback', item: item(s, p), feedback: feedback(s, p, x.aid!) }
    return { type: 'item', item: item(s, p) }
  }

  /** Questões restantes da faixa da próxima questão do núcleo. */
  function groupOffer(s: Session): { band: number; ids: string[] } | null {
    const next = picker.examLeft(s)[0]
    if (!next || next.part !== 'core') return null
    return { band: next.band, ids: picker.examLeft(s).filter(i => i.part === 'core' && i.band === next.band).map(i => i.item.id) }
  }

  function blockLabel(s: Session): string {
    if (s.state.screen === 'words') return 'Palavras'
    if (s.state.screen === 'game') return 'Jogo'
    const open = s.state.pid ? st.presentation(s.state.pid) : undefined
    if (open && (isLadder(open.slot) || open.slot === 'check')) {
      const at = picker.textPosition(open)
      return `${open.slot === 'check' ? 'Medição da semana' : 'Escada'}${at ? `, ${at.index} de ${at.total}` : ''}`
    }
    if (s.state.phase === 'exam') {
      const p = s.state.pid ? st.presentation(s.state.pid) : undefined
      return !p || p.slot === 'core' ? (s.ordinal === 1 ? 'Diagnóstico' : 'Avaliação') : p.slot.startsWith('task-') ? 'Ler e responder' : 'Situação prática'
    }
    if (isExam(s.track)) return 'Treino'
    const kind = picker.blocks(s)[s.state.block]?.kind
    return kind === 'review' ? 'Revisão' : kind === 'write' ? 'Escrita' : 'Leitura'
  }

  return {
    canFix,
    mistakes,
    groupOffer,
    session: (s: Session): SessionView => ({
      sessionId: s.id, revision: s.revision, ordinal: s.ordinal ?? 0, track: s.track, status: s.status, blockLabel: blockLabel(s), activeMs: s.activeMs, budgetMs: s.budgetMs, screen: screen(s),
    }),
  }
}
export type Views = ReturnType<typeof createViews>
