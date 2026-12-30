// Escolha e apresentação da próxima atividade (§8.2). O domínio decide a ordem; aqui ficam quotas, material e persistência.
import { evidenceOf } from '../../content/evidence.ts'
import { budgetFor, DAILY_CAP, isExam } from '../../domain/budget.ts'
import { daysBetween, localDate } from '../../domain/calendar.ts'
import { withWords } from '../../content/needs.ts'
import { RUBRIC_VERSION } from '../../domain/grading.ts'
import type { SkillStatus } from '../../domain/plan.ts'
import { type Candidate, chooseNext, type Slot } from '../../domain/select.ts'
import type { PlanBlock } from '../../shared/api.ts'
import type { AssessmentItem, CatalogItem, Item, ItemKind, Modality, Verdict } from '../../domain/types.ts'
import type { Tutor } from '../../ai/tutor.ts'
import { ladderSupport, type LadderSupport } from '../../domain/ladder.ts'
import type { Adaptive, AiService } from '../ports.ts'
import type { Grades } from './grades.ts'
import { LONG_WRITING } from './view.ts'
import { catalogOf, DAY, examOf, Fail, iso, isLadder, MIN, practiceBlocks, practiceTime, type Presentation, type Session, sha, type Store } from './store.ts'

const RETRY_ITEMS = 3
const RETRY_MS = 5 * MIN
/** Intervalo real para uma revisão já vista voltar quando o alvo não tem mais material novo (§7.2). */
const REUSE_MS = 7 * DAY
/** Fração do tempo em que o treino pode fechar (§4.4). Dali até o orçamento, a escrita segue até a parte dela no plano. */
export const TURN = 0.75
const FREE: ItemKind[] = ['compose', 'transfer']
/** Parte mínima do tempo em escrita livre e em texto corrido, por mês (docs/ESCRITA.md). */
const SHARE: Record<Modality, [number, number, number]> = { WRITE: [0.45, 0.6, 0.7], READ: [0.7, 0.8, 0.85] }
/** Texto corrido, em palavras, por mês. */
const LONG_WORDS = [40, 80, 80]
/** Repetições do mesmo molde, ou reparos do mesmo alvo, em um treino. */
const SAME = 2
/** Reta final: o alvo que ainda deve um treino não pode esperar uma semana, porque ela não vem. */
const CLOSING = 80
/** Dias entre a mensagem e a situação parecida, sem ajuda. */
const SISTER_DAYS = 7
/** Questões soltas da mesma habilidade em um treino: cinco no total. Passou disso, o tempo vai para texto e mensagem. */
const PER_SKILL: Record<Modality, number> = { READ: 1, WRITE: 6 }
const LOOSE = ['focus', 'new', 'review', 'repair', 'transfer']
/** Revisões soltas por treino, as mais perto de serem esquecidas. O resto do tempo de revisão é texto e mensagem. */
const REVIEWS: Record<Modality, number> = { READ: 2, WRITE: 20 }
/** Depois da primeira semana, o texto relido sozinho é contado em inglês, sem ele na tela. */
const RETELL_DAY = 8
/** Releituras por treino. */
const REREADS = 4
/** Responder e ler a correção leva pelo menos isto, por mais curta que seja a pergunta: sem a folga, o fim do treino passa do tempo do dia. */
const LEAST_S = 75
/** Escada de Frases: tempo por treino; menos no dia da medição. */
const LADDER_MS = 10 * MIN, LADDER_CHECK_MS = 5 * MIN
/** Até este treino a escada abre a escrita e substitui as traduções soltas. Depois dele, ela e as voltas vêm atrás da mensagem e da situação parecida, no lugar da segunda redação do dia. */
const EARLY_LADDERS = 18
/** Uma escada inteira, até haver medida da pessoa. */
const CLIMB_MS = 4 * MIN
const CHECK_DAYS = 7
const SAME_PASSAGE = 'mesma passagem'
export const SWAPPED = 'texto trocado pelo aluno'
const OWED = 'alvo de um dia anterior, ainda não pedido em dois treinos'
const wordsIn = (s: string | null) => s?.split(/\s+/).length ?? 0
/** Molde de uma variação gerada; null para o que foi escrito à mão. */
const moldOf = (family: string) => /^g\d+\./.test(family) ? family.split('.').slice(0, 2).join('.') : null

/** O mesmo item sem as opções: a pessoa digita. null se o enunciado depende delas. */
export function typed(c: CatalogItem): CatalogItem | null {
  const { instructionPt, options } = c.item.public
  const ask = instructionPt.replace(/^Escolha a opção que completa a frase com este sentido: (.*)$/s, 'Complete a frase com este sentido: $1 Escreva só o que falta.')
  if (!options.length || /escolh|op[çc](ão|ões)|quais? d(est)?[ae]s/i.test(ask) || (c.item.modality === 'WRITE' && ask === instructionPt)) return null
  // Sem opções, outra resposta também pode servir: o que não bater com o gabarito vai para a correção, não vira erro.
  return { ...c, item: { ...c.item, public: { ...c.item.public, instructionPt: ask, options: [] }, private: { ...c.item.private, exhaustive: false } } }
}

const open = (c: CatalogItem) => !c.item.public.options.length
/** Duas ou três perguntas na primeira leitura, com uma aberta; outra fica guardada para quando o texto volta sem ajuda. */
export function splitText(t: CatalogItem[]): { now: CatalogItem[]; later: CatalogItem | null } {
  if (t.length < 3) return { now: t, later: null }
  const later = t.filter(open).length > 1 ? t.findLast(open)! : t.findLast(c => !open(c))!
  const rest = t.filter(c => c !== later), now = rest.slice(0, t.length > 3 && t[0]!.item.day > 30 ? 3 : 2)
  if (!now.some(open)) now[now.length - 1] = rest.find(open) ?? now.at(-1)!
  return { now, later }
}
const sentencesOf = (s: string) => s.match(/[^.!?\n]+[.!?]*/g)?.map(x => x.trim()).filter(Boolean) ?? []
const wordSet = (s: string) => new Set(s.toLowerCase().match(/[\p{L}\p{N}']+/gu) ?? [])
/** A frase da versão corrigida que corresponde à frase da pessoa; null quando nenhuma se parece com ela. */
function fixedOf(sentence: string, corrected: string): string | null {
  const own = wordSet(sentence), like = (s: string) => { const w = wordSet(s); return [...w].filter(x => own.has(x)).length / Math.max(1, w.size, own.size) }
  const best = sentencesOf(corrected).sort((a, b) => like(b) - like(a))[0]
  return best && like(best) >= 0.4 && best !== sentence ? best : null
}

type Option = Candidate & { cat: CatalogItem; name: string }
type Served = { slot: string; origin: Presentation['origin']; reason: string; assignmentId?: string | null; expose?: boolean; /** pistas já abertas, para tarefa acima do nível */ hints?: number }
export type PickResult = 'served' | 'no-time' | 'no-content'

type Timing = { kind: string; ms: number; seconds: number }
/** “Ainda não sei” antes do tempo previsto é desistência, não velocidade; depois dele, mostra que a pessoa demora. */
export const tellsPace = (t: Timing) => t.kind === 'answer' || t.ms >= t.seconds * 1000
/** Demora em vezes o previsto, de 1 a 3: a mediana, de preferência dos textos longos. */
export function paceOf(done: Timing[]): number {
  const long = done.filter(t => t.seconds >= LONG_WRITING)
  const xs = (long.length > 1 ? long : done).map(t => t.ms / 1000 / t.seconds).sort((a, b) => a - b)
  return xs.length < 2 ? 1 : Math.min(3, Math.max(1, xs[xs.length >> 1]!))
}

export function createPicker(st: Store, grades: Grades, adaptive: Adaptive, ai: AiService, tutor?: Pick<Tutor, 'priorities'>) {
  const { ctx } = st
  const { content } = ctx

  const seedOf = (s: Session) => `${st.get<{ seed: string }>('SELECT seed FROM programs WHERE id=?', s.programId)!.seed}/${s.ordinal ?? s.startLocalDate}`
  /** Material do dia já montado. A semente muda a cada treino, então só o treino atual fica guardado. */
  const built = { seed: '', days: new Map<number, CatalogItem[]>() }
  function practiceOf(day: number, seed: string): CatalogItem[] {
    if (built.seed !== seed) { built.seed = seed; built.days.clear() }
    let xs = built.days.get(day)
    if (!xs) built.days.set(day, xs = content.practice(day, seed))
    return xs
  }
  /** Dia curricular que orienta o treino; manutenção usa o último concluído. */
  const dayOf = (s: Session) => s.ordinal ?? Math.max(1, st.completed(s.programId))
  const focusOf = (s: Session) => content.curriculum[dayOf(s) - 1]!.skillId

  function blocks(s: Session): PlanBlock[] {
    if (s.kind === 'maintenance') {
      const b = budgetFor('maintenance')
      return [{ kind: 'review', title: 'Revisão', minutes: b.review }, { kind: 'read', title: 'Leitura', minutes: b.read }, { kind: 'write', title: 'Escrita', minutes: b.write }]
    }
    return s.planId ? practiceBlocks(JSON.parse(st.get<{ blocks: string }>('SELECT blocks FROM plans WHERE id=?', s.planId)!.blocks) as PlanBlock[], s.track, (s.state.wordsMs ?? 0) / MIN) : []
  }

  // ---------- Prova ----------
  function examItems(s: Session): AssessmentItem[] {
    const row = st.get<{ questionOrder: string }>('SELECT questionOrder FROM assessments WHERE sessionId=?', s.id)
    if (!row) return []
    const key = s.kind === 'followup' ? 'followup' as const : s.ordinal!
    const known = new Map([0, 1].flatMap(n => { const f = content.assessment(key, n); return f ? [...f.core, ...f.extended, ...f.task].map(i => [i.item.id, i] as const) : [] }))
    return (JSON.parse(row.questionOrder) as string[]).map(id => {
      const item = known.get(id)
      if (!item) throw new Fail('CONTENT_MISSING', 'Uma questão desta avaliação não foi encontrada. Seu progresso está salvo.', true)
      return item
    })
  }
  const examServed = (s: Session) => new Set(st.all<{ itemId: string }>("SELECT itemId FROM presentations WHERE sessionId=? AND usage='assessment'", s.id).map(r => r.itemId))
  const examLeft = (s: Session) => { const seen = examServed(s); return examItems(s).filter(i => !seen.has(i.item.id)) }
  const isCore = (i: AssessmentItem) => i.part === 'core'

  /** Troca um item com problema por um equivalente da reserva técnica; no caso integrado, leitura e escrita juntas. */
  function swapExam(s: Session, p: Presentation): void {
    const cur = examOf(p)
    const key = s.kind === 'followup' ? 'followup' as const : s.ordinal!
    if (s.state.swapped.includes(p.itemId) || cur.part === 'case-write' || cur.part === 'external-write' || cur.part === 'task-write') return
    const base = content.assessment(key, 0), spare = content.assessment(key, 1)
    if (!base || !spare) return
    const a = [...base.core, ...base.extended], b = [...spare.core, ...spare.extended]
    const order = JSON.parse(st.get<{ questionOrder: string }>('SELECT questionOrder FROM assessments WHERE sessionId=?', s.id)!.questionOrder) as string[]
    if (cur.part === 'task-read') {
      // Outro texto pede leitura nova: a tarefa inteira recomeça na forma paralela. Ela fecha a prova, então nada vem depois.
      const ids = spare.task.map(i => i.item.id)
      if (order.some(id => ids.includes(id))) return
      order.splice(order.indexOf(p.itemId) + 1, order.length, ...ids)
      s.state.swapped.push(...ids)
      st.run('UPDATE assessments SET questionOrder=? WHERE sessionId=?', JSON.stringify(order), s.id)
      return
    }
    const swap = (from: AssessmentItem, to: AssessmentItem | undefined) => {
      if (!to || to.item.id === from.item.id || to.part !== from.part || order.includes(to.item.id)) return
      const at = order.indexOf(from.item.id)
      if (from.item.id === p.itemId) order.splice(at + 1, 0, to.item.id)
      else order[at] = to.item.id
      s.state.swapped.push(to.item.id)
    }
    const at = a.findIndex(i => i.item.id === p.itemId)
    if (at < 0) return
    swap(a[at]!, b[at])
    const pair = a.findIndex(i => cur.caseId !== null && i.caseId === cur.caseId && i.part === 'case-write')
    if (pair >= 0 && s.state.swapped.includes(b[at]?.item.id ?? '')) swap(a[pair]!, b[pair])
    st.run('UPDATE assessments SET questionOrder=? WHERE sessionId=?', JSON.stringify(order), s.id)
  }

  // ---------- Apresentação ----------
  function insertPresentation(s: Session, served: { item: Item }, o: Served): string {
    const body = withWords(served, id => !!st.get('SELECT 1 FROM vocab_cards WHERE programId=? AND wordId=?', s.programId, id)), { item } = body
    const id = ctx.newId()
    const seq = st.get<{ n: number }>('SELECT COALESCE(MAX(seq),0)+1 n FROM presentations WHERE sessionId=?', s.id)!.n
    const text = JSON.stringify({ ...body, rubricVersion: RUBRIC_VERSION })
    const group = (body as Partial<CatalogItem>).passageGroup
    const hintsShown = Math.min(o.hints ?? 0, item.private.hints.length)
    const guided = ['demo', 'ladder', 'check'].includes(o.slot) || !!o.expose || (body as Partial<CatalogItem>).role === 'guided'
    st.insert('presentations', {
      id, sessionId: s.id, seq, itemId: item.id, itemVersion: item.version, content: text, contentHash: sha(item.public), origin: o.origin, slot: o.slot, skillId: item.skillId, modality: item.modality,
      familyId: item.familyId, difficulty: item.difficulty, usage: item.usage, assistance: hintsShown ? `H${hintsShown}` : group && s.state.assistedGroups.includes(group) ? 'H1' : 'H0', hintsShown, guided: Number(guided), state: 'OPEN',
      assignmentId: o.assignmentId ?? null, preRecall: item.usage === 'practice' ? grades.preRecall(s.programId, item.skillId, item.modality) : null, selectionReason: o.reason, presentedAt: iso(st.now()),
    })
    if (item.usage === 'practice') adaptive.onPresented(id, o.assignmentId ?? null)
    return id
  }

  function present(s: Session, body: { item: Item }, o: Served): void {
    s.state.pid = insertPresentation(s, body, o)
    Object.assign(s.state, { screen: 'item', aid: null, reconstructing: false, exposing: o.slot === 'demo' || !!o.expose })
  }

  // ---------- Treino ----------
  /** Milissegundos até o teto da data. */
  const capLeft = (s: Session) => DAILY_CAP * MIN - st.activeOn(s.programId, st.today(s))
  /** Nova tentativa, reconstrução ou reescrita: só começa se couber até o teto no tempo que a pessoa levou na anterior, com um minuto para a correção. Desistência rápida não mede nada: vale o previsto, no ritmo dela. */
  function againFits(s: Session, p: Presentation): boolean {
    const { kind, spentMs } = st.attempts(p.id).at(-1)!, c = catalogOf(p)
    const expected = kind === 'answer' || kind === 'reconstruct' ? 0 : c.seconds * 1000 * (FREE.includes(c.item.kind) ? writingPace(s) : 1)
    return Math.max(spentMs, expected) + MIN <= capLeft(s)
  }
  function secondsLeft(s: Session): number {
    const cap = capLeft(s)
    const practice = practiceTime(s)
    return Math.floor((s.state.overtime ? cap : Math.min(cap, practice.budget - practice.active)) / 1000)
  }

  function modalityNow(s: Session, all: PlanBlock[]): { mode: Modality | null; review: boolean } {
    if (s.state.overtime) return { mode: s.state.did.READ ? 'WRITE' : 'READ', review: false }
    if (isExam(s.track)) return { mode: s.state.cycle.READ <= s.state.cycle.WRITE ? 'READ' : 'WRITE', review: false }
    const { session } = history(s)
    // Reescrever a mensagem de ontem não gasta o tempo das revisões de hoje.
    if (session.length && session.every(p => p.slot === 'rewrite')) s.state.blockStartMs = s.activeMs
    while (s.state.block < all.length - 1 && s.activeMs - s.state.blockStartMs >= all[s.state.block]!.minutes * MIN) nextBlock(s)
    const kind = all[s.state.block]?.kind
    return { mode: kind === 'write' ? 'WRITE' : kind === 'read' ? 'READ' : null, review: kind === 'review' }
  }
  const nextBlock = (s: Session) => { s.state.block++; s.state.blockStartMs = s.activeMs }

  /** A segunda verificação do par vem logo depois da primeira, mesmo na virada de bloco ou na reserva final. */
  function pickPartner(s: Session): boolean {
    const { held } = s.state
    if (!held || held.partner) return false
    const x = adaptive.next({ sessionId: s.id, modality: st.presentation(held.pid)!.modality, leftSeconds: secondsLeft(s) })
    // Sem a segunda agora, a primeira segue sem correção na tela: ela pode vir em outra data.
    if (x?.kind !== 'probe') { s.state.held = null; return false }
    present(s, x.catalog, { slot: 'probe', origin: x.catalog.source ? 'external' : 'local', reason: 'comparação de formatos', assignmentId: x.assignmentId, expose: x.expose })
    held.partner = s.state.pid
    return true
  }

  // ---------- Escada de Frases e medição semanal (docs/ESCADA.md) ----------
  const laddersOn = (s: Session) => s.kind === 'day' && !isExam(s.track) ? content.ladders?.(dayOf(s)) ?? [] : []
  /** O que vem na sequência de uma escada ou medição começada. */
  function runOf(p: Presentation): CatalogItem[] {
    const { item } = catalogOf(p)
    return p.slot === 'check' ? content.check?.(Number(/^med(\d+)/.exec(item.id)?.[1]), item.day) ?? [] : p.slot === 'ladder' ? content.ladders?.(item.day).find(l => l.family === item.familyId)?.rungs ?? [] : []
  }
  /** Medição da semana primeiro; depois as frases que voltam; depois uma escada nova. Uma por vez, até o tempo da escada no treino. */
  function climb(s: Session, h: History, left: number, late = false): Whole | null {
    if (s.kind !== 'day' || isExam(s.track) || s.state.overtime) return null
    const rows = st.all<{ id: string; slot: string; familyId: string; day: number; at: string; sessionId: string }>(
      `SELECT p.itemId id, p.slot, p.familyId, json_extract(p.content,'$.item.day') day, p.presentedAt at, p.sessionId FROM presentations p JOIN sessions s ON s.id=p.sessionId
       WHERE s.programId=? AND (p.slot='check' OR p.slot LIKE 'ladder%') AND p.state<>'INVALID' ORDER BY p.presentedAt`, s.programId)
    const daysSince = (at: string) => daysBetween(localDate(Date.parse(at), s.timezone), st.today(s)), total = (xs: CatalogItem[]) => xs.reduce((n, c) => n + c.seconds, 0)
    const checks = rows.filter(r => r.slot === 'check')
    if (!checks.length || daysSince(checks.at(-1)!.at) >= CHECK_DAYS) {
      const form = content.check?.(new Set(checks.map(r => r.sessionId)).size + 1, dayOf(s)) ?? []
      if (form.length && total(form) <= left) return { cat: form[0]!, slot: 'check', reason: 'medição da semana, sem ajuda' }
    }
    const used = h.session.filter(p => isLadder(p.slot)).reduce((n, p) => n + p.activeMs, 0), limit = checks.some(r => r.sessionId === s.id) ? LADDER_CHECK_MS : LADDER_MS
    if (used >= limit) return null
    // A mesma habilidade não volta duas vezes no dia em situações irmãs.
    const again = h.session.filter(p => p.slot === 'message-later' || p.slot === 'own-error').map(p => p.skillId)
    for (const r of rows.filter(r => r.slot === 'ladder' && r.day > EARLY_LADDERS === late)) {
      const l = content.ladders?.(r.day).find(x => x.family === r.familyId), days = daysSince(r.at)
      if (!l || l.rungs.at(-1)!.item.id !== r.id || late && again.includes(l.week.item.skillId)) continue
      // A situação irmã da mensagem volta com 7 dias; a da escada, um dia depois dela.
      const soon = late ? 8 : 7
      if (days >= soon && !h.ids.has(l.week.item.id)) return { cat: l.week, slot: 'ladder-week', reason: 'frase da escada, com uma parte trocada', hints: 0 }
      if (days >= 1 && days < soon && !h.ids.has(l.back.item.id)) return { cat: l.back, slot: 'ladder-back', reason: 'frase da escada anterior, inteira e só com o português' }
    }
    const next = laddersOn(s).find(l => !h.ids.has(l.rungs[0]!.item.id))
    if (!next || dayOf(s) > EARLY_LADDERS !== late || total(next.rungs) > left) return null
    if (late) {
      // Quanto a pessoa leva em cada degrau, em vezes o previsto.
      const times = latest(s, 12, id => st.all<{ x: number }>("SELECT activeMs/1000.0/json_extract(content,'$.seconds') x FROM presentations WHERE sessionId=? AND slot='ladder' AND state='DONE' ORDER BY seq DESC", id)).map(r => r.x).sort((a, b) => a - b)
      const support = supportOf(s), pace = times.length < 3 ? 1 : times[times.length >> 1]!
      return used + total(next.rungs) * 1000 * pace > limit ? null : { cat: supported(next.rungs[0]!, support), slot: 'ladder', reason: 'escada de frases', hints: Number(support === 2) }
    }
    // Mediana do degrau nas últimas escadas, vezes três. A primeira do dia entra sempre.
    const pace = latest(s, 12, id => st.all<{ ms: number }>("SELECT activeMs ms FROM presentations WHERE sessionId=? AND slot='ladder' AND state='DONE' ORDER BY seq DESC", id)).map(r => r.ms).sort((a, b) => a - b)
    const cost = pace.length < 3 ? CLIMB_MS : pace[pace.length >> 1]! * 3
    if (h.session.some(p => p.slot === 'ladder') && used + cost > limit) return null
    return { cat: next.rungs[0]!, slot: 'ladder', reason: 'escada de frases' }
  }

  /** Apoio da próxima escada, pelas voltas em situação nova já corrigidas. */
  const supportOf = (s: Session) => ladderSupport(dayOf(s), st.firstTries(s.programId).filter(e => e.slot === 'ladder-week')
    .map(e => ({ family: e.familyId, date: localDate(Date.parse(e.at), s.timezone), outcome: e.outcome === 'pass' && e.targetObserved === 0 ? 'assisted' : e.outcome })))
  /** Sem apoio na tela, o sentido das palavras novas vai para a primeira pista. */
  function supported(c: CatalogItem, support: LadderSupport): CatalogItem {
    const { item } = c, step = c.ladder!, [first, ...rest] = item.private.hints
    const hints = support || !step.gloss.length ? item.private.hints : [`Palavras: ${step.gloss.map(g => `${g.en} = ${g.pt}`).join('; ')}. ${first}`, ...rest]
    return { ...c, item: { ...item, private: { ...item.private, hints } }, ladder: { ...step, support } }
  }
  /** Registro da escada no fim do treino: o que foi oferecido, o que ficou de fora e que voltas ainda não têm janela. */
  function ladderLog(s: Session): { reason: string; detail: object } | null {
    if (!laddersOn(s).length) return null
    const { ids, session } = history(s)
    const today = laddersOn(s).map(l => {
      const seen = session.filter(p => p.slot === 'ladder' && p.familyId === l.family), offered = seen.length, of = l.rungs.length
      return { family: l.family, offered, of, state: !offered ? 'left-out' : offered === of && seen.at(-1)!.state === 'DONE' ? 'done' : 'partial', support: seen[0] ? catalogOf(seen[0]).ladder!.support ?? null : null }
    })
    const waiting = Array.from({ length: dayOf(s) }, (_, i) => content.ladders!(i + 1)).flat().filter(l => ids.has(l.rungs.at(-1)!.item.id) && !ids.has(l.week.item.id)).map(l => l.family)
    return { reason: s.ordinal === 89 && waiting.length ? 'Ainda sem janela de retenção' : 'escada do treino', detail: { today, returns: session.filter(p => p.slot === 'ladder-back' || p.slot === 'ladder-week').map(p => p.itemId), waiting } }
  }

  /** Todas as perguntas do texto corrido desta apresentação; ele pode ser de outro dia. */
  function textOf(p: Presentation): CatalogItem[] {
    const { item } = catalogOf(p), x = p.slot === 'long' ? content.longReads?.(item.day) : null
    return x ? [...x.main, ...x.easy].find(t => t.some(c => c.item.id === item.id)) ?? [] : []
  }
  function textPosition(p: Presentation): { index: number; total: number } | null {
    const run = runOf(p), all = run.length ? run : splitText(textOf(p)).now, at = all.findIndex(c => c.item.id === p.itemId)
    return at < 0 ? null : { index: at + 1, total: all.length }
  }
  /** Texto que ainda não começou a ser respondido pode ser trocado por outro do mesmo nível, até duas vezes por treino. */
  function canSwap(s: Session, p: Presentation): boolean {
    return p.slot === 'long' && p.state === 'OPEN' && textPosition(p)?.index === 1 && !st.attempts(p.id).length
      && st.get<{ n: number }>('SELECT COUNT(*) n FROM presentations WHERE sessionId=? AND invalidReason=?', s.id, SWAPPED)!.n < SAME
  }
  /** Próxima pergunta do texto aberto, seja qual for o bloco: um texto começado vai até o fim. A escada e a medição também. */
  function openText(s: Session): CatalogItem | null {
    const h = history(s), previous = h.session.at(-1), left = secondsLeft(s)
    const run = previous && previous.state !== 'INVALID' ? runOf(previous) : []
    if (run.length) { const next = run[run.findIndex(c => c.item.id === previous!.itemId) + 1]; const support = catalogOf(previous!).ladder?.support; return next && !h.ids.has(next.item.id) && Math.max(LEAST_S, next.seconds) <= left ? support === undefined ? next : supported(next, support) : null }
    return previous && previous.state !== 'INVALID' ? splitText(textOf(previous)).now.find(c => unseen(h, c) && Math.max(LEAST_S, c.seconds) <= left) ?? null : null
  }

  /** A habilidade já teve hoje a parte dela em questões soltas. */
  const spent = (h: History, skill: string, mode: Modality) =>
    h.session.filter(p => p.skillId === skill && p.modality === mode && LOOSE.includes(p.slot) && !FREE.includes(catalogOf(p).item.kind)).length >= PER_SKILL[mode]

  /** Passados os 75%, o que o dia ainda tem de inteiro e cabe no orçamento: primeiro a escrita livre, até a parte dela no plano, depois os textos. */
  function leftover(s: Session): Whole | null {
    const { active, budget } = practiceTime(s)
    if (s.kind !== 'day' || isExam(s.track) || s.state.overtime || active < budget * TURN) return null
    const left = secondsLeft(s), h = history(s), previous = h.session.at(-1)
    const bank = practiceOf(dayOf(s), seedOf(s)).filter(c => unseen(h, c) && !overCap(s, c) && paced(s, c) <= (FREE.includes(c.item.kind) ? Math.min(left, writingLeft(s, h)) : left))
    const group = previous ? catalogOf(previous).passageGroup : null
    const sibling = group ? bank.find(c => c.passageGroup === group) : undefined
    if (sibling) return { cat: sibling, slot: 'focus', reason: SAME_PASSAGE }
    const step = climb(s, h, left)
    if (step) return step
    const reason = 'sobra do tempo previsto, com o material do dia'
    const write = bank.find(c => FREE.includes(c.item.kind) && ['write', 'transfer'].includes(c.role) && c.item.familyId !== previous?.familyId)
    const read = bank.find(c => c.role === 'read')
    return wholeTask(s, h, 'WRITE', Math.min(left, writingLeft(s, h)), bank) ?? (write ? { cat: write, slot: write.role === 'transfer' ? 'transfer' : 'focus', reason } : null)
      ?? wholeTask(s, h, 'READ', left, bank, true) ?? (read && !spent(h, read.item.skillId, 'READ') ? { cat: read, slot: 'focus', reason } : null)
  }

  function pickPractice(s: Session): PickResult {
    const text = openText(s)
    if (text) {
      const { slot } = history(s).session.at(-1)!
      present(s, text, { slot, origin: text.source ? 'external' : 'local', reason: slot === 'long' ? 'mesmo texto' : 'mesma sequência', hints: Number(text.ladder?.support === 2) })
      return 'served'
    }
    const story = retell(s)
    if (story) {
      present(s, story, { slot: 'retell', origin: 'local', reason: 'texto relido, contado em inglês sem ele na tela', hints: 0 })
      return 'served'
    }
    if (pickPartner(s)) return 'served'
    const other = history(s).session.at(-1)?.invalidReason === SWAPPED ? wholeTask(s, history(s), 'READ', secondsLeft(s), []) : null
    if (other) {
      present(s, other.cat, { slot: other.slot, origin: 'local', reason: SWAPPED })
      return 'served'
    }
    const rest = s.state.fatigue.stage === 'controls' ? null : leftover(s)
    if (rest) {
      // A escrita vem por último e cai quase toda aqui: sem isto, o alvo atrasado perdia a vaga de novo.
      // A mensagem do dia e a passagem aberta continuam na frente.
      const h = history(s), wait = rest.cat.item.modality !== 'WRITE' || rest.slot === 'message' || rest.slot === 'check' || isLadder(rest.slot) || rest.reason === SAME_PASSAGE
      const owed = wait ? null : formOfDay(s, h, 'WRITE', secondsLeft(s)) ?? serveOwed(s, h, 'WRITE', Math.min(secondsLeft(s), writingLeft(s, h)))
      if (owed) {
        present(s, owed.cat, { slot: owed.slot, origin: 'local', reason: owed.reason })
        return 'served'
      }
      present(s, rest.cat, { slot: rest.slot, origin: rest.cat.source ? 'external' : 'local', reason: rest.reason, expose: rest.expose, hints: rest.hints ?? support(s, rest.cat) })
      return 'served'
    }
    const all = blocks(s)
    for (let guard = 0; guard <= all.length; guard++) {
      const { mode, review } = modalityNow(s, all)
      const left = secondsLeft(s)
      if (left <= 0) return 'no-time'
      const result = review ? pickReview(s, left) : pickTraining(s, mode!, left)
      if (result === 'served') return result
      // Bloco sem material que caiba: o tempo passa ao seguinte.
      if (isExam(s.track) || s.state.overtime || s.state.block >= all.length - 1) return result
      nextBlock(s)
    }
    return 'no-content'
  }

  const levelOf = (s: Session, mode: Modality) => Math.max(1, st.difficulty(s.programId, mode, content.skills.find(k => k.id === focusOf(s))!.difficulty) - Number(s.state.easier))

  /** Ritmo da pessoa na escrita livre, pela primeira tentativa das últimas 20 que medem alguma coisa. */
  const writingPace = (s: Session) => once(s, 'pace', () => paceOf(latest(s, 20, id => st.all<Timing>(
    `SELECT a.kind, a.spentMs ms, json_extract(p.content,'$.seconds') seconds FROM presentations p JOIN attempts a ON a.presentationId=p.id AND a.attemptNo=1
     WHERE p.sessionId=? AND p.usage='practice' AND p.state='DONE' AND p.modality='WRITE' AND json_extract(p.content,'$.item.kind') IN ('compose','transfer') ORDER BY p.presentedAt DESC`, id).filter(tellsPace))))
  /** Escrita que, no ritmo da pessoa, passaria do teto da data; entra uma menor no lugar. */
  const overCap = (s: Session, c: CatalogItem) => FREE.includes(c.item.kind) && c.seconds * writingPace(s) * 1000 + MIN > capLeft(s)
  /** Texto longo é medido no ritmo da pessoa: começado sem caber, ele estoura o dia. */
  const paced = (s: Session, c: CatalogItem) => FREE.includes(c.item.kind) && c.seconds >= LONG_WRITING ? c.seconds * writingPace(s) : c.seconds

  /** Segundos que a escrita ainda tem na parte dela do plano de hoje. Revisão fica fora: tem bloco próprio. */
  function writingLeft(s: Session, h: History): number {
    const planned = blocks(s).filter(b => b.kind === 'write').reduce((n, b) => n + b.minutes, 0) * 60
    const used = h.session.filter(p => p.modality === 'WRITE' && p.slot !== 'review').reduce((n, p) => n + p.activeMs, 0) / 1000
    return planned ? Math.max(0, planned - used) : Infinity
  }

  type History = { ids: Set<string>; hashes: Map<string, number>; lastSeen: Map<string, number>; session: Presentation[] }
  const history = (s: Session) => once(s, 'history', (): History => {
    const ids = new Set<string>(), hashes = new Map<string, number>(), lastSeen = new Map<string, number>()
    for (const r of st.all<{ itemId: string; contentHash: string; familyId: string; at: string }>(
      'SELECT p.itemId, p.contentHash, p.familyId, p.presentedAt at FROM presentations p JOIN sessions s ON s.id=p.sessionId WHERE s.programId=? ORDER BY p.presentedAt', s.programId)) {
      ids.add(r.itemId); hashes.set(r.contentHash, Date.parse(r.at)); lastSeen.set(r.familyId, Date.parse(r.at))
    }
    const session = st.all<Presentation>("SELECT * FROM presentations WHERE sessionId=? AND usage='practice' ORDER BY seq", s.id)
    return { ids, hashes, lastSeen, session }
  })

  /** O mesmo comando escolhe duas vezes: ao ver se o dia fechou e ao servir. Nada gravado no meio, a leitura do banco é a mesma. */
  const reads = new WeakMap<Session, { at: number; values: Map<string, unknown> }>()
  function once<T>(s: Session, key: string, read: () => T): T {
    const at = st.get<{ n: number }>('SELECT total_changes() n')!.n
    let memo = reads.get(s)
    if (memo?.at !== at) reads.set(s, memo = { at, values: new Map() })
    if (!memo.values.has(key)) memo.values.set(key, read())
    return memo.values.get(key) as T
  }
  /** As últimas `n` linhas, um treino por vez do mais novo ao mais velho, para não reler o curso inteiro. */
  function latest<T>(s: Session, n: number, read: (sessionId: string) => T[]): T[] {
    const rows: T[] = []
    for (const { id } of st.all<{ id: string }>('SELECT id FROM sessions WHERE programId=? ORDER BY startedAt DESC', s.programId)) {
      rows.push(...read(id))
      if (rows.length >= n) break
    }
    return rows.slice(0, n)
  }
  const hashes = new WeakMap<object, string>()
  const hashOf = (c: CatalogItem) => { const x = c.item.public; let v = hashes.get(x); if (!v) hashes.set(x, v = sha(x)); return v }
  const unseen = (h: History, c: CatalogItem) => !h.ids.has(c.item.id) && !h.hashes.has(hashOf(c))

  function option(h: History, cat: CatalogItem, slot: Slot, name: string, due: number, status: SkillStatus | undefined, costs: Map<ItemKind, number>): Option {
    const measured = costs.get(cat.item.kind)
    return {
      id: cat.item.id, source: cat.item.usage, slot, mode: cat.item.modality, ready: unseen(h, cat), due, lastSeen: h.lastSeen.get(cat.item.familyId) ?? 0, misses: status?.misses ?? 0,
      // A mediana pessoal corrige a estimativa sem deixar uma medida estranha travar a seleção.
      seconds: Math.round(measured ? Math.min(cat.seconds * 2, Math.max(cat.seconds / 2, measured)) : cat.seconds),
      family: cat.item.familyId, skill: cat.item.skillId, kind: cat.item.kind, cat, name,
    }
  }

  /** Material de um alvo já conhecido, em família ainda não vista na sessão. */
  function reviewItem(s: Session, h: History, skillId: string, modality: Modality, avoid: string[] = [], whole = false): CatalogItem | null {
    const base = st.get<{ n: number }>('SELECT COUNT(*) n FROM presentations p JOIN sessions s ON s.id=p.sessionId WHERE s.programId=? AND p.skillId=? AND p.modality=?', s.programId, skillId, modality)!.n
    const found = Array.from({ length: 12 }, (_, n) => content.review(skillId, modality, seedOf(s), base + n)).filter(c => c !== null).filter(c => unseen(h, c) && !avoid.includes(c.item.familyId))
    const varied = found.filter(c => !crowded(h, c))
    const c = (whole ? [...varied, ...found].find(x => !x.item.public.options.length) : null) ?? varied[0] ?? found[0]
    return c ? ask(s, c) : null
  }

  /** O mesmo molde aparece no máximo duas vezes por treino, enquanto houver outro material. */
  function crowded(h: History, c: CatalogItem): boolean {
    const mold = moldOf(c.item.familyId)
    return mold !== null && h.session.filter(p => moldOf(p.familyId) === mold).length >= SAME
  }

  /** Depois do segundo acerto com opções, o alvo é digitado. Dois erros seguidos digitando devolvem as opções. */
  function ask(s: Session, c: CatalogItem): CatalogItem {
    if (!c.item.public.options.length) return c
    const own = st.firstTries(s.programId).filter(e => e.skillId === c.item.skillId && e.modality === c.item.modality && e.usage === 'practice' && e.aboutSkill && !e.guided && e.outcome !== 'pending' && e.outcome !== 'invalid')
    const open = own.filter(e => !e.selectionOnly).slice(-2)
    if (own.filter(e => e.selectionOnly && e.outcome === 'pass').length < (dayOf(s) > 30 ? 1 : 2) || (open.length === 2 && open.every(e => e.outcome !== 'pass'))) return c
    return typed(c) ?? c
  }

  /** Mês do treino, de 0 a 2. Quem ainda não dá conta das tarefas inteiras fica uma faixa atrás. */
  function band(s: Session, mode: Modality): { at: number; weak: boolean } {
    const month = Math.min(2, Math.floor((dayOf(s) - 1) / 30))
    const last = once(s, `last/${mode}`, () => latest(s, 10, id => st.all<{ ok: number }>(
      `SELECT CASE WHEN p.modality='WRITE' THEN g.score>=50 ELSE g.pass END ok FROM presentations p JOIN attempts a ON a.presentationId=p.id AND a.attemptNo=1
       JOIN grades g ON g.attemptId=a.id AND g.current=1 AND g.status='judged'
       WHERE p.sessionId=? AND p.usage='practice' AND p.modality=? AND p.guided=0 AND (p.slot='long' OR json_extract(p.content,'$.item.kind') IN ('compose','transfer')) ORDER BY p.presentedAt DESC`, id, mode)))
    const weak = last.length >= 5 && last.filter(x => x.ok).length < last.length * 0.4
    return { at: Math.max(0, month - Number(weak)), weak }
  }

  /** O tempo de hoje nesta modalidade ainda está abaixo da parte mínima de tarefas inteiras. */
  function behind(h: History, mode: Modality, at: number): boolean {
    // Um minuto a mais: o exercício solto seguinte também entra na conta.
    let all = MIN, whole = 0
    for (const p of h.session) {
      if (p.modality !== mode) continue
      const { item } = catalogOf(p)
      all += p.activeMs
      if (mode === 'WRITE' ? FREE.includes(item.kind) && p.slot !== 'ladder' : wordsIn(item.public.passageEn) >= LONG_WORDS[at]!) whole += p.activeMs
    }
    return whole < all * SHARE[mode][at]!
  }

  /**
   * Alvo de um dia anterior que ainda não foi pedido em dois treinos nesta modalidade; o nunca pedido vem antes. Só vale a pergunta que depende do alvo.
   * O banco do dia só oferece um alvo na data dele: sem isto, o que perdia a vaga naquele dia não voltava mais, porque sem resposta não há revisão.
   */
  function owedTarget(s: Session, h: History, mode: Modality, left: number): CatalogItem | null {
    const day = dayOf(s), here = h.session.filter(p => p.modality === mode)
    const used = here.filter(p => p.selectionReason === OWED).length
    // No fim do curso não há semana seguinte para devolver o que ficou: entram mais por treino, e mais cedo nele.
    const closing = day >= CLOSING
    if (used >= (closing ? 2 * SAME : SAME) || here.length < (closing ? 1 : 2) * (used + 1)) return null
    const seen = new Map(st.all<{ skillId: string; n: number; last: number }>(
      `SELECT p.skillId, COUNT(DISTINCT s.ordinal) n, MAX(s.ordinal) last FROM presentations p JOIN sessions s ON s.id=p.sessionId
       WHERE s.programId=? AND s.kind='day' AND p.usage='practice' AND p.modality=? AND COALESCE(json_extract(p.content,'$.evidence'),'specific')='specific' GROUP BY p.skillId`, s.programId, mode).map(r => [r.skillId, r]))
    const limits = JSON.parse(st.get<{ limits: string }>('SELECT limits FROM plans WHERE id=?', s.planId!)!.limits) as { newTargets: number }
    const owed = content.skills.filter(k => {
      const x = seen.get(k.id)
      // Com muita revisão vencida o limite do dia é zero; um alvo atrasado por treino entra mesmo assim, senão nunca seria pedido.
      // A segunda vez espera a revisão normal por uma semana, salvo no fim do curso.
      return k.day < day && (x ? x.n < 2 && x.last < day && (day - x.last >= 7 || closing) : s.state.newTargets.includes(k.id) || s.state.newTargets.length < Math.max(1, limits.newTargets))
    }).sort((a, b) => (seen.get(a.id)?.n ?? 0) - (seen.get(b.id)?.n ?? 0) || a.day - b.day)
    for (const k of owed) {
      const c = reviewItem(s, h, k.id, mode)
      if (c && c.seconds <= left) return c
    }
    return null
  }

  /** Uma questão que mede a forma do dia, antes que o texto e a escrita livre tomem o tempo: deixada para o fim, quem vai devagar nunca chegava a ela. */
  function formOfDay(s: Session, h: History, mode: Modality, left: number): Whole | null {
    const focus = focusOf(s), today = h.session.filter(p => p.modality === mode && !p.guided).map(p => catalogOf(p))
    if (s.kind !== 'day' || today.length < 2 || today.some(c => c.evidence === 'specific' && c.item.skillId === focus)) return null
    const cat = practiceOf(dayOf(s), seedOf(s)).find(c => c.item.modality === mode && c.item.skillId === focus && c.evidence === 'specific' && ['read', 'write', 'closed'].includes(c.role) && !c.passageGroup && c.seconds <= left && unseen(h, c))
    return cat ? { cat: ask(s, cat), slot: 'focus', reason: 'a forma do dia, em questão que a mede' } : null
  }

  function serveOwed(s: Session, h: History, mode: Modality, left: number): Whole | null {
    const cat = owedTarget(s, h, mode, left)
    if (!cat) return null
    const { skillId } = cat.item, fresh = !st.skillStatus(s.programId).some(x => x.skillId === skillId && x.modality === mode)
    if (fresh && !s.state.newTargets.includes(skillId)) s.state.newTargets.push(skillId)
    return { cat, slot: fresh ? 'new' : 'review', reason: OWED }
  }

  type Whole = { cat: CatalogItem; slot: string; reason: string; hints?: number; expose?: boolean }

  /** Texto já lido que volta: no dia seguinte, ouvindo; do terceiro dia em diante, sozinho, com a pergunta guardada. */
  function reread(s: Session, h: History, left: number): Whole | null {
    if (h.session.filter(p => p.slot === 'reread' || p.slot === 'long-again').length >= REREADS) return null
    const rows = st.all<{ familyId: string; at: string; day: number; listened: number; alone: number }>(
      `SELECT p.familyId, MIN(p.presentedAt) at, json_extract(p.content,'$.item.day') day, SUM(p.slot='reread') listened, SUM(p.slot='long-again') alone
       FROM presentations p JOIN sessions s ON s.id=p.sessionId WHERE s.programId=? AND p.slot IN ('long','reread','long-again') AND p.state<>'INVALID' GROUP BY p.familyId ORDER BY at`, s.programId)
    const aged = rows.map(r => ({ ...r, days: daysBetween(localDate(Date.parse(r.at), s.timezone), st.today(s)) })).filter(r => !r.alone && r.familyId !== h.session.at(-1)?.familyId)
    for (const r of [...aged.filter(r => r.days >= 3 && r.days <= 10), ...aged.filter(r => r.days >= 1 && r.days < 3 && !r.listened)]) {
      const x = content.longReads?.(r.day), t = x && [...x.main, ...x.easy].find(t => t[0]!.item.familyId === r.familyId)
      if (!t) continue
      const first = t[0]!, alone = r.days >= 3, later = alone && !told(s, t) ? splitText(t).later : null
      if (first.seconds > left) continue
      if (later && unseen(h, later)) return { cat: { ...later, seconds: first.seconds }, slot: 'long-again', reason: 'texto de dias atrás, relido sem ajuda' }
      const { item } = first
      const shown = { ...item, id: `${item.id}/${alone ? 'sozinho' : 'ouvindo'}`, public: { ...item.public, options: [], instructionPt: alone ? 'Releia este texto sozinho.' : 'Releia este texto ouvindo.' } }
      return { cat: { ...first, model: null, item: shown }, slot: alone ? 'long-again' : 'reread', reason: alone ? 'texto de dias atrás, relido sem ajuda' : 'texto do treino anterior, relido com áudio', expose: true }
    }
    return null
  }

  /** A pergunta aberta do texto vira pedido de escrita em inglês; null para quem ainda não dá conta de escrever ou texto sem pergunta aberta. */
  function told(s: Session, t: CatalogItem[]): CatalogItem | null {
    const q = splitText(t).later ?? t.findLast(open), said = q && /“(.+)”/s.exec(q.explanationPt)?.[1]
    if (!q || !open(q) || !said || dayOf(s) < RETELL_DAY || band(s, 'WRITE').weak) return null
    const { item } = q
    return {
      ...q, role: 'write', seconds: 60 + wordsIn(said) * 4, model: null, microTarget: `${item.skillId}/contar`, evidence: 'general',
      item: {
        ...item, id: `${item.id}/em-ingles`, familyId: `conta.${item.familyId}`, kind: 'compose', modality: 'WRITE',
        public: { ...item.public, passageEn: null, stimulus: null, options: [], responseLocale: 'en-US', instructionPt: `Agora sem o texto: conte a um amigo, em inglês, o que você acabou de ler. Duas ou três frases, com a resposta a esta pergunta: ${item.public.instructionPt}` },
        private: { ...item.private, rubric: 'writing', target: 'Contar em inglês, com as próprias palavras e sem contradizer, o que o texto diz. passageEn é o texto lido; a pessoa responde de memória.', examples: [said], exhaustive: false, hints: ['Diga primeiro quem aparece no texto e o que acontece.', `Você pode começar com “${said.split(/\s+/).slice(0, 2).join(' ')}…”.`] },
      },
    }
  }
  /** Logo depois da releitura sozinha. */
  function retell(s: Session): CatalogItem | null {
    const h = history(s), previous = h.session.at(-1)
    if (previous?.slot !== 'long-again' || previous.modality !== 'READ' || st.attempts(previous.id).length) return null
    const x = content.longReads?.(catalogOf(previous).item.day), t = x && [...x.main, ...x.easy].find(t => t[0]!.item.familyId === previous.familyId)
    const c = t && told(s, t)
    return c && unseen(h, c) && !overCap(s, c) && paced(s, c) <= secondsLeft(s) ? c : null
  }

  /** Ajuste apontado num texto livre da pessoa: volta no dia seguinte e, uma semana depois, em outra frase. */
  function ownError(s: Session, h: History, left: number): Whole | null {
    const today = h.session.filter(p => p.slot === 'own-error').map(p => p.itemId)
    const rows = st.all<{ id: string; text: string; result: string; content: string; at: string }>(
      `SELECT a.id, a.text, g.result, p.content, a.submittedAt at FROM presentations p JOIN sessions s ON s.id=p.sessionId JOIN attempts a ON a.presentationId=p.id AND a.attemptNo=1 AND a.kind='answer'
       JOIN grades g ON g.attemptId=a.id AND g.current=1 AND g.status='judged' WHERE s.programId=? AND p.usage='practice' AND p.modality='WRITE' AND p.slot<>'ladder' AND p.state<>'INVALID' AND a.submittedAt>=?
       AND json_extract(p.content,'$.item.kind') IN ('compose','transfer') ORDER BY a.submittedAt DESC`, s.programId, iso(st.now() - 14 * DAY))
    for (const r of rows) {
      const days = daysBetween(localDate(Date.parse(r.at), s.timezone), st.today(s)), step = days >= 7 ? 'semana' : days >= 1 && days <= 3 ? 'seguinte' : null
      if (!step || today.some(id => id.endsWith(step))) continue
      const v = JSON.parse(r.result) as Verdict, issue = v.issues.find(i => i.quote), id = `erro/${r.id}/${step}`
      if (!issue?.quote || !v.suggestionEn || h.ids.has(id)) continue
      const own = sentencesOf(r.text).find(x => x.includes(issue.quote!)) ?? issue.quote, fixed = fixedOf(own, v.suggestionEn)
      if (!fixed) continue
      const base = JSON.parse(r.content) as CatalogItem, again = step === 'semana'
      const cat: CatalogItem = {
        ...base, role: 'write', seconds: 60 + wordsIn(fixed) * 4, model: null, passageGroup: null, source: null, explanationPt: '', microTarget: `${base.item.skillId}/erro`, evidence: 'general',
        item: {
          ...base.item, id, familyId: `erro.${r.id}`, kind: 'transform',
          public: { ...base.item.public, passageEn: null, options: [], stimulus: again ? null : own, instructionPt: again ? `Escreva uma frase nova, sobre outro assunto, com atenção a este ajuste de uma mensagem sua: ${issue.advicePt} Escreva em inglês.` : `Você escreveu isto numa mensagem. Escreva a frase do jeito certo. ${issue.advicePt}` },
          private: { ...base.item.private, rubric: 'directed', target: issue.advicePt, facts: [{ id: 'f1', meaningPt: again ? 'Uma frase completa e correta em inglês, com o ajuste pedido' : 'A mesma ideia da frase original, com o ajuste pedido', critical: true }], criticalErrors: [], examples: [fixed], exhaustive: false, hints: again ? [`Naquele dia, a frase certa era: “${fixed}”`] : [] },
        },
      }
      if (cat.seconds <= left) return { cat, slot: 'own-error', reason: again ? 'ajuste de uma semana atrás, em outra frase' : 'ajuste apontado na mensagem anterior', hints: 0 }
    }
    return null
  }

  /** Tarefa inteira da vez: mensagem do dia, situação parecida de dias atrás, texto corrido, ou outra ainda não vista. */
  function wholeTask(s: Session, h: History, mode: Modality, left: number, bank: CatalogItem[], more = false): Whole | null {
    const day = dayOf(s), { at, weak } = band(s, mode), previous = h.session.at(-1)?.familyId
    const fits = (c: CatalogItem | undefined): c is CatalogItem => !!c && unseen(h, c) && !overCap(s, c) && Math.max(LEAST_S, paced(s, c)) <= left && c.item.familyId !== previous
    const before = Array.from({ length: day - 1 }, (_, i) => day - 1 - i)
    if (mode === 'READ') {
      const texts = (d: number, easy = weak) => { const x = content.longReads?.(d); return (x ? easy ? [...x.easy, ...x.main] : x.main : []).filter(t => t.every(c => unseen(h, c)) && t.reduce((a, c) => a + c.seconds, 0) <= left).map(t => t[0]).filter(fits) }
      const first = texts(day)[0]
      if (first && !h.session.some(p => p.slot === 'long')) return { cat: first, slot: 'long', reason: 'texto corrido do dia' }
      const swapped = h.session.at(-1)?.invalidReason === SWAPPED, again = swapped ? null : reread(s, h, left)
      if (again) return again
      if (!swapped && !more && !behind(h, mode, at)) return null
      let next = first
      for (const d of before) { if (next) break; next = texts(d)[0] }
      for (const d of [day, ...before]) { if (next) break; next = texts(d, true)[0] }
      if (next) return { cat: next, slot: 'long', reason: 'texto corrido, para completar a parte do dia' }
      // Acabaram os textos corridos: serve qualquer passagem do currículo com o tamanho da faixa.
      const passage = (xs: CatalogItem[]) => xs.find(c => c.role === 'read' && wordsIn(c.item.public.passageEn) >= LONG_WORDS[at]! && fits(c))
      let cat = passage(bank)
      for (const d of before) { if (cat) break; cat = passage(practiceOf(d, seedOf(s))) }
      return cat ? { cat, slot: 'focus', reason: 'passagem inteira, para completar a parte do dia' } : null
    }
    const main = content.message?.(day)?.main
    if (fits(main)) return { cat: main, slot: 'message', reason: 'mensagem do dia', hints: weak ? 2 : 0 }
    const slip = ownError(s, h, left)
    if (slip) return slip
    if (content.message && !h.session.some(p => p.slot === 'message-later')) {
      const seen = new Map(st.all<{ itemId: string; at: string }>("SELECT p.itemId, p.presentedAt at FROM presentations p JOIN sessions s ON s.id=p.sessionId WHERE s.programId=? AND p.slot='message'", s.programId).map(r => [r.itemId, r.at]))
      for (const d of before.toReversed()) {
        const x = content.message(d), when = x && seen.get(x.main.item.id)
        if (when && fits(x.sister) && daysBetween(localDate(Date.parse(when), s.timezone), st.today(s)) >= SISTER_DAYS) return { cat: x.sister, slot: 'message-later', reason: 'situação parecida com uma mensagem anterior, sem ajuda', hints: 0 }
      }
    }
    const step = more ? null : climb(s, h, left, true)
    if (step) return step
    if (!more && !behind(h, mode, at)) return null
    const late = s.activeMs - s.state.practiceStartMs >= RETRY_MS && h.session.length >= RETRY_ITEMS
    const free = (xs: CatalogItem[]) => xs.filter(c => FREE.includes(c.item.kind) && (c.role === 'write' || (late && c.role === 'transfer'))).find(fits)
    let cat = free(bank)
    for (const d of before) { if (cat) break; cat = free(practiceOf(d, seedOf(s))) }
    return cat ? { cat, slot: cat.role === 'transfer' ? 'transfer' : 'focus', reason: 'escrita livre, para completar a parte do dia' } : null
  }
  /** Tarefa livre acima do nível vem com duas pistas abertas. */
  const support = (s: Session, c: CatalogItem) => FREE.includes(c.item.kind) && c.item.difficulty - levelOf(s, c.item.modality) > 1 ? 2 : 0

  /** Material esgotado: a variação vista há mais tempo, se já passou o intervalo. A família repetida não conta como retenção. */
  function seenReview(s: Session, h: History, skillId: string, modality: Modality): CatalogItem | null {
    const seen = Array.from({ length: 12 }, (_, n) => content.review(skillId, modality, seedOf(s), n))
      .flatMap(c => { const open = c && typed(c), at = c && (h.hashes.get(sha(c.item.public)) ?? (open ? h.hashes.get(sha(open.item.public)) : undefined)); return c && at !== undefined && at !== null && st.now() - at >= REUSE_MS ? [{ c, at }] : [] })
    const oldest = seen.sort((a, b) => a.at - b.at)[0]?.c
    return oldest ? ask(s, oldest) : null
  }

  /** Chance de ainda lembrar: a menor vem primeiro, não a que venceu há mais tempo. */
  const riskOf = (s: Session, x: { skillId: string; modality: Modality }) => grades.preRecall(s.programId, x.skillId, x.modality) ?? 0

  function pickReview(s: Session, left: number): PickResult {
    const h = history(s), now = st.now(), costs = st.costs(s.programId)
    const done = new Set(h.session.filter(p => p.slot === 'review').map(p => `${p.skillId}|${p.modality}`))
    const status = st.skillStatus(s.programId)
    let due = status.filter(x => x.dueAt !== null && x.dueAt <= now && !done.has(`${x.skillId}|${x.modality}`)).map(x => ({ ...x, risk: riskOf(s, x) })).sort((a, b) => a.risk - b.risk || a.dueAt! - b.dueAt!)
    // Manutenção revisa o que já foi visto mesmo sem vencimento, sem conteúdo novo.
    if (!due.length && s.kind === 'maintenance') due = status.filter(x => !done.has(`${x.skillId}|${x.modality}`)).map(x => ({ ...x, risk: riskOf(s, x) })).sort((a, b) => a.risk - b.risk).slice(0, 4)
    if (!due.length) return 'no-content'
    const previous = h.session.at(-1)
    const order: Modality[] = previous?.modality === 'READ' ? ['WRITE', 'READ'] : ['READ', 'WRITE']
    if (s.kind === 'day') {
      const room = (m: Modality) => h.session.filter(p => p.slot === 'review' && p.modality === m).length < REVIEWS[m]
      const loose = due.filter(x => room(x.modality))
      const whole = loose.length ? null : order.map(m => wholeTask(s, h, m, left, [], true)).find(x => x !== null)
      if (whole) {
        present(s, whole.cat, { ...whole, origin: 'local', hints: whole.hints ?? support(s, whole.cat) })
        return 'served'
      }
      if (loose.length) due = loose
    }
    const options: Option[] = []
    for (const x of due) {
      // Alvo já independente na escrita: a revisão pede a frase inteira, não uma lacuna.
      const c = reviewItem(s, h, x.skillId, x.modality, [], x.modality === 'WRITE' && (x.state === 'independent' || x.state === 'retained')) ?? seenReview(s, h, x.skillId, x.modality)
      // A ordem do risco vai no lugar do vencimento: é ele que `chooseNext` compara primeiro.
      if (c) options.push({ ...option(h, c, 'review', 'review', now - 8 + options.length, x, costs), ready: true })
      if (options.length === 8) break
    }
    for (const mode of order) {
      const c = chooseNext(options, { now, left, mode, block: 'review', cycle: 0, previous: previous?.familyId ?? '', focus: focusOf(s), cappedFamilies: capped(s, h) })
      if (!c) continue
      present(s, c.item.cat, { slot: 'review', origin: 'local', reason: c.reason })
      return 'served'
    }
    return options.length ? 'no-time' : 'no-content'
  }

  function capped(s: Session, h: History): string[] {
    const since = iso(Date.parse(s.startedAt))
    const xs = h.session.filter(p => p.presentedAt >= since)
    if (xs.length < 5) return []
    const n = new Map<string, number>()
    for (const p of xs) n.set(p.familyId, (n.get(p.familyId) ?? 0) + 1)
    return [...n].filter(([, k]) => k / xs.length > 0.4).map(([f]) => f)
  }

  function pickTraining(s: Session, mode: Modality, left: number): PickResult {
    const h = history(s), now = st.now(), costs = st.costs(s.programId)
    const day = dayOf(s), focus = focusOf(s), seed = seedOf(s)
    const previous = h.session.at(-1)
    const bank = s.kind === 'maintenance' || day === 90 ? [] : practiceOf(day, seed).filter(c => unseen(h, c) && !overCap(s, c) && (c.seconds < LONG_WRITING || paced(s, c) <= Math.min(left, writingLeft(s, h))))
    const regular = s.track === 'normal' || s.track === 'intensive'
    const reserve = regular && left <= 10 * 60
    const serve = (cat: CatalogItem, o: Omit<Served, 'origin'>): PickResult => {
      s.state.cycle[cat.item.modality]++
      present(s, cat, { ...o, origin: cat.source ? 'external' : 'local' })
      return 'served'
    }

    // Perguntas da mesma passagem ficam juntas.
    const group = previous && (previous.modality === mode || isExam(s.track)) ? catalogOf(previous).passageGroup : null
    const sibling = group ? bank.find(c => c.passageGroup === group && c.seconds <= left) : undefined
    if (sibling) return serve(sibling, { slot: previous!.slot === 'timed-read' ? 'timed-read' : 'focus', reason: SAME_PASSAGE })

    const status = st.skillStatus(s.programId)
    const find = (skillId: string, m: Modality) => status.find(x => x.skillId === skillId && x.modality === m)

    // Controles do sinal de queda: duas habilidades conhecidas, de dificuldade parecida.
    if (s.state.fatigue.stage === 'controls' && s.state.fatigue.controls.length < 2) {
      const tried = new Set(s.state.fatigue.controls.map(id => st.presentation(id)!.skillId))
      const known = status.filter(x => x.skillId !== s.state.fatigue.skillId && !tried.has(x.skillId) && x.last === 'pass')
      for (const x of known.sort((a, b) => b.lastAt - a.lastAt).slice(0, 6)) {
        const c = reviewItem(s, h, x.skillId, x.modality)
        if (!c || c.seconds > left) continue
        present(s, c, { slot: 'control', origin: 'local', reason: 'habilidade conhecida, para separar cansaço de dificuldade' })
        s.state.fatigue.controls.push(s.state.pid!)
        return 'served'
      }
      s.state.fatigue = { ...s.state.fatigue, stage: 'done' }
    }

    // Exposição e primeira aplicação guiada abrem o treino do dia, com material fixo.
    if (!reserve && !s.state.overtime) {
      const strong = (['READ', 'WRITE'] as const).every(m => ['independent', 'retained'].includes(find(focus, m)?.state ?? ''))
      if (!strong) {
        const demo = bank.find(c => c.role === 'demo')
        if (demo) return serve(demo, { slot: 'demo', reason: 'exemplo do objetivo do dia' })
        const guided = bank.find(c => c.role === 'guided')
        if (guided && previous?.slot === 'demo') return serve(guided, { slot: 'focus', reason: 'primeira aplicação guiada' })
      }
      if (regular) {
        const x = adaptive.next({ sessionId: s.id, modality: mode, leftSeconds: left })
        if (x) return serve(x.catalog, { slot: x.kind, reason: 'comparação de formatos', assignmentId: x.assignmentId, expose: x.expose })
      }
    }
    const step = mode === 'WRITE' ? climb(s, h, left) : null
    if (step) { serve(step.cat, step); s.state.cycle.WRITE--; return 'served' }
    const back = regular && !reserve ? () => serveOwed(s, h, mode, left) : () => null
    // Na reta final ele vem antes da medida com tempo, que no último treino gastava a leitura toda.
    const late = day >= CLOSING ? back() : null
    if (late) return serve(late.cat, late)
    const timed = bank.find(c => c.role === (mode === 'READ' ? 'timed-read' : 'timed-write') && c.seconds <= left)
    if (timed) return serve(timed, { slot: timed.role, reason: 'medida semanal com tempo' })
    const external = !reserve && bank.find(c => c.role === 'external' && c.item.modality === mode && c.seconds <= left)
    if (external) return serve(external, { slot: 'external', reason: 'texto de fonte externa' })

    const owed = formOfDay(s, h, mode, left) ?? back()
    if (owed) return serve(owed.cat, owed)

    const x = s.kind === 'day' ? wholeTask(s, h, mode, left, bank) : null
    if (x) {
      // Tarefa inteira não gasta vaga do ciclo: reparo, pré-requisito e revisão extra continuam vindo.
      serve(x.cat, { ...x, hints: x.hints ?? support(s, x.cat) })
      s.state.cycle[mode]--
      return 'served'
    }

    const elapsed = s.activeMs - s.state.practiceStartMs
    const start = Date.parse(s.startedAt)
    // Nas primeiras semanas a escada substitui as traduções soltas.
    const climbing = mode === 'WRITE' && day <= EARLY_LADDERS && laddersOn(s).length > 0
    const options: Option[] = []
    for (const c of bank) {
      if (climbing && c.role === 'write' && c.item.kind === 'translate' && c.item.id.startsWith('d')) continue
      if (c.item.modality !== mode || ['demo', 'guided', 'timed-read', 'timed-write', 'external'].includes(c.role)) continue
      if (c.role === 'transfer') {
        if (h.session.length >= RETRY_ITEMS && elapsed >= RETRY_MS) options.push(option(h, c, 'transfer', 'transfer', start, find(c.item.skillId, mode), costs))
      } else {
        const fresh = c.item.skillId !== focus && !find(c.item.skillId, mode)
        options.push(option(h, c, fresh ? 'new' : 'core', fresh ? 'new' : 'focus', start, find(c.item.skillId, mode), costs))
      }
    }

    // Reparo: outro item do mesmo alvo, depois de três atividades e cinco minutos.
    const seq = st.get<{ n: number }>('SELECT COALESCE(MAX(seq),0) n FROM presentations WHERE sessionId=?', s.id)!.n
    for (const r of s.state.repairs) {
      if (r.modality !== mode || seq - r.seq < RETRY_ITEMS || s.activeMs - r.activeMs < RETRY_MS) continue
      if (h.session.filter(p => p.slot === 'repair' && p.skillId === r.skillId && p.modality === mode).length >= SAME) continue
      const want = st.get<{ decision: string }>('SELECT decision FROM diagnostic_probes WHERE programId=? AND skillId=? AND modality=? AND count>=2 ORDER BY count DESC LIMIT 1', s.programId, r.skillId, mode)?.decision
      const pool = [...bank.filter(c => c.item.skillId === r.skillId && c.item.modality === mode && c.item.familyId !== r.familyId && ['read', 'write', 'closed', 'transfer'].includes(c.role)), reviewItem(s, h, r.skillId, mode, [r.familyId])].filter(c => c !== null).filter(c => mode === 'WRITE' || c.evidence === 'specific')
      const fits = (c: CatalogItem) => want === 'vary_context' ? c.role === 'transfer' : want === 'teach_base_form' || want === 'teach_structure' ? c.item.private.rubric === 'directed' : c.role !== 'transfer' && c.evidence !== 'optional'
      const c = pool.find(fits) ?? pool[0]
      if (c) options.push({ ...option(h, c, 'repair', 'repair', start, find(r.skillId, mode), costs), family: c.item.familyId })
    }

    // Transferência retardada: alvo que falhou há 7–14 dias e ainda não voltou em outro contexto.
    for (const x of status) {
      if (x.modality !== mode || x.firstMissAt === null || now - x.firstMissAt < 7 * DAY || now - x.firstMissAt > 14 * DAY || x.lastAt >= x.firstMissAt + 7 * DAY) continue
      const c = reviewItem(s, h, x.skillId, mode, x.families)
      if (c) options.push(option(h, c, 'transfer', 'transfer', x.firstMissAt + 7 * DAY, x, costs))
    }

    // Uma vaga de novidade cede a uma revisão vencida quando a memória está abaixo do previsto (§8.5).
    // A vaga fica pendente: perguntas seguidas da mesma passagem podem pular a posição exata.
    if (s.state.cycle[mode] >= 3 && !s.state.extraReviewUsed.includes(mode) && adaptive.extraReview(s.programId, mode)) {
      const x = status.filter(d => d.modality === mode && d.dueAt !== null && d.dueAt <= now).sort((a, b) => riskOf(s, a) - riskOf(s, b))[0]
      const c = x && reviewItem(s, h, x.skillId, mode)
      if (c && c.seconds <= left) {
        s.state.extraReviewUsed.push(mode)
        return serve(c, { slot: 'review', reason: 'revisão vencida no lugar de um alvo novo' })
      }
    }

    // Últimos dez minutos: só tarefa sem modelo, e a transferência passa à frente.
    const level = levelOf(s, mode)
    // A escrita livre do dia não some para quem está em nível baixo: vem com duas pistas abertas.
    const near = (o: Option) => o.slot === 'repair' || FREE.includes(o.cat.item.kind) || Math.abs(o.cat.item.difficulty - level) <= 1
    const limits = s.planId ? JSON.parse(st.get<{ limits: string }>('SELECT limits FROM plans WHERE id=?', s.planId)!.limits) as { newTargets: number; noveltyCut?: number } : { newTargets: 0 }
    // Semana com novidade reduzida: a vaga de alvo novo testa um pré-requisito do objetivo.
    const needed = content.skills.find(k => k.id === focus)!.prerequisites, untested = needed.filter(x => !h.session.some(p => p.skillId === x && p.modality === mode))
    if (limits.noveltyCut && s.state.cycle[mode] >= (needed.length - untested.length) * 4 + 3) {
      const id = untested.find(x => find(x, mode))
      const c = id ? reviewItem(s, h, id, mode) : null
      if (c && c.seconds <= left) return serve(c, { slot: 'review', reason: 'pré-requisito do objetivo, na semana com menos alvos novos' })
    }
    const advised = new Set(tutor?.priorities(s.programId).filter(p => p.modality === mode).map(p => p.skillId))
    // O professor desempata alvos já elegíveis: depois de vencimento, foco e falhas, antes da exposição mais antiga.
    const choose = (xs: Option[]) => chooseNext(xs.map(o => advised.has(o.skill) ? { ...o, lastSeen: -1 } : o), {
      now, left, mode, block: 'training', cycle: s.state.cycle[mode], previous: previous?.familyId ?? '', focus, recentKinds: h.session.slice(-3).map(p => catalogOf(p).item.kind), cappedFamilies: capped(s, h),
      urgentTransfer: reserve, allowNew: s.state.newTargets.length < limits.newTargets, signal: skill => adaptive.knowledgeSignal(s.programId, skill, mode),
    })
    const rested = s.kind === 'day' ? options.filter(o => FREE.includes(o.cat.item.kind) || !spent(h, o.skill, mode)) : options
    let choice = choose(rested.filter(near)) ?? choose(rested)
    if (!choice && s.kind === 'day' && spent(h, focus, mode)) {
      const y = wholeTask(s, h, mode, left, bank, true)
      if (y) { serve(y.cat, { ...y, hints: y.hints ?? support(s, y.cat) }); s.state.cycle[mode]--; return 'served' }
      // Sem texto ou mensagem que caiba: outra habilidade já vista, a mais perto de ser esquecida.
      const known = status.filter(k => k.modality === mode && k.skillId !== focus && !h.session.some(p => p.skillId === k.skillId && p.modality === mode))
      for (const k of known.map(k => ({ ...k, risk: riskOf(s, k) })).sort((a, b) => a.risk - b.risk).slice(0, 4)) {
        const c = reviewItem(s, h, k.skillId, mode)
        if (c && c.seconds <= left && c.item.familyId !== previous?.familyId) return serve(c, { slot: 'review', reason: 'revisão adiantada, no lugar de repetir o tema do dia' })
      }
    }
    choice ??= choose(options.filter(near)) ?? choose(options)
    if (!choice) {
      // Banco do dia esgotado: outras combinações do mesmo alvo.
      const skill = s.kind === 'maintenance' ? status.filter(x => x.modality === mode).sort((a, b) => a.lastAt - b.lastAt)[0]?.skillId ?? focus : focus
      const extraDay = content.skills.find(k => k.id === skill)?.day ?? day
      const more: Option[] = []
      for (let i = 0; i < 6 && !more.some(o => o.ready && !crowded(h, o.cat) && o.family !== previous?.familyId && o.seconds <= left); i++) {
        more.push(...content.extra(extraDay, skill, mode, seed, s.state.extraN++).map(c => option(h, ask(s, c), 'core', 'focus', start, find(skill, mode), costs)))
      }
      choice = choose(more.filter(o => !crowded(h, o.cat))) ?? choose(more)
      if (!choice) return [...options, ...more].some(o => o.ready && o.seconds > left) ? 'no-time' : 'no-content'
    }
    const { item: chosen } = choice
    if (chosen.slot === 'repair') s.state.repairs = s.state.repairs.filter(r => !(r.skillId === chosen.skill && r.modality === mode))
    if (chosen.slot === 'new' && !s.state.newTargets.includes(chosen.skill)) s.state.newTargets.push(chosen.skill)
    const reason = choice.reason + (choice.exception ? ` (${choice.exception})` : '')

    // Alvo e vaga já decididos: o exercício personalizado pronto vence o do banco. A primeira questão é sempre local.
    // Na leitura ele só substitui pergunta geral: o da IA não mede a habilidade, e a revisão vencida voltaria todo dia.
    const made = h.session.length && s.planId && (mode === 'WRITE' || chosen.cat.evidence !== 'specific') ? ai.takeGenerated({ sessionId: s.id, planId: s.planId, skillId: chosen.skill, modality: mode }) : null
    const cat: CatalogItem | null = made && {
      item: made, role: chosen.slot === 'transfer' ? 'transfer' : mode === 'READ' ? 'read' : 'write', seconds: chosen.seconds, microTarget: `${made.skillId}/ai`, model: null,
      explanationPt: '', passageGroup: null, context: 'personalizado', source: null, evidence: evidenceOf(made.id, made.private.rubric, ''),
    }
    if (cat && unseen(h, cat) && cat.item.familyId !== previous?.familyId) {
      s.state.cycle[mode]++
      present(s, cat, { slot: chosen.name, origin: 'ai', reason: `${reason}; exercício personalizado` })
      return 'served'
    }
    return serve(chosen.cat, { slot: chosen.name, reason, hints: support(s, chosen.cat) })
  }

  return {
    blocks, focusOf, dayOf, examItems, examLeft, swapExam, isCore, insertPresentation, secondsLeft, againFits, canSwap, ladderLog, leftover, openText, textPosition,
    /** No meio de um texto com mais perguntas, ou entre o exemplo e a primeira aplicação: não é hora de interromper. */
    capLeft,
    midway(s: Session): boolean {
      const h = history(s), p = h.session.at(-1)
      if (!p) return false
      const group = catalogOf(p).passageGroup
      return p.slot === 'demo' || !!openText(s) || (!!group && practiceOf(dayOf(s), seedOf(s)).some(c => c.passageGroup === group && unseen(h, c)))
    },
    /** Serve o próximo item e deixa a tela pronta. */
    next(s: Session): PickResult {
      if (s.state.phase === 'exam') {
        const item = examLeft(s)[0]
        if (item) { present(s, item, { slot: item.part, origin: 'assessment', reason: 'ordem da avaliação' }); return 'served' }
        return 'no-content'
      }
      return pickPractice(s)
    },
    /** Alvo provável da próxima atividade, para adiantar a geração. */
    prefetch(s: Session): void {
      if (s.kind !== 'day' || s.state.phase !== 'practice' || s.status !== 'ACTIVE' || !s.planId || s.ordinal === 90) return
      const kind = blocks(s)[s.state.block]?.kind
      const modality: Modality = isExam(s.track) ? (s.state.cycle.READ <= s.state.cycle.WRITE ? 'READ' : 'WRITE') : kind === 'write' ? 'WRITE' : 'READ'
      const repairs = s.state.repairs.filter(r => r.modality === modality)
      const advised = repairs.length > 1 ? tutor?.priorities(s.programId).filter(p => p.modality === modality).map(p => p.skillId) : []
      const skillId = (repairs.find(r => advised?.includes(r.skillId)) ?? repairs[0])?.skillId ?? focusOf(s)
      const skill = content.skills.find(k => k.id === skillId)!
      ai.prefetch({ sessionId: s.id, planId: s.planId, day: s.ordinal!, skillId, modality, difficulty: st.difficulty(s.programId, modality, skill.difficulty), priorSignal: grades.priorSignal(s.programId, skillId, modality) })
    },
  }
}
export type Picker = ReturnType<typeof createPicker>
