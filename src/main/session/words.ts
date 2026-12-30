// Palavras frequentes (docs/VOCABULARIO.md): fila, passos e agenda próprios, sem evidência nem domínio.
import type { DatabaseSync } from 'node:sqlite'
import { DAILY_CAP } from '../../domain/budget.ts'
import { daysBetween, localDate } from '../../domain/calendar.ts'
import { normalize } from '../../domain/grading.ts'
import { newCard, review, SCHEDULER_VERSION } from '../../domain/scheduler.ts'
import type { VocabStore, VocabWord } from '../../domain/types.ts'
import type { PlanBlock, PublicWord } from '../../shared/api.ts'
import { Fail, iso, MIN, practiceTime, wordsInside, type Session, sha, type Store } from './store.ts'

const LIMIT_MS = 18 * MIN
/** Visita curta, manutenção e treino seguinte a uma carga reduzida. */
const SHORT_MS = 6 * MIN
const newPerDay = (due: number) => due > 80 ? 0 : due > 40 ? 6 : 12
/** Cognatos novos por dia, com o mesmo corte por revisões vencidas. */
const cognatesPerDay = (due: number) => due > 80 ? 0 : due > 40 ? 3 : 7
const isCognate = (id: string) => id.startsWith('k-')
/** Palavra errada em tantos dias distintos sai da fila por `REST_DAYS`, para não travar as outras. */
const LEECH_DAYS = 4
const REST_DAYS = 14
/** Apresenta quatro e só então pergunta: o sentido já saiu da tela. */
const BATCH = 4
/** Estimativa por passo, com o retorno: prevê a duração em Hoje e diz se a próxima palavra cabe. */
const SECONDS = { present: 10, meaning: 12, recall: 20 }

type Entry = { id: string; step: PublicWord['step']; /** escrita na terceira frase */ again?: true }
/** Antecipadas por treino. Com duas ou três, a escrita subia mais e a leitura caía além do aceito (docs/METODO.md). */
const EARLY_PER_DAY = 1

const escaped = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** null se a forma não estiver na frase: sem lacuna a resposta apareceria. */
function blank(w: VocabWord): string | null {
  const text = w.recallEn.replace(new RegExp(`(?<![\\p{L}'])${escaped(w.recallForm)}(?![\\p{L}'])`, 'giu'), '___')
  return text === w.recallEn ? null : text
}

/** Situação de cada palavra desde a última apresentação, que zera a contagem de erros. */
function progress(db: DatabaseSync, programId: string): Map<string, { tested: boolean; written: boolean; wrong: Set<string>; out: string | null }> {
  const map = new Map<string, { tested: boolean; written: boolean; wrong: Set<string>; out: string | null }>()
  for (const e of db.prepare(
    'SELECT v.wordId, v.step, v.correct, v.at, s.timezone FROM vocab_events v JOIN sessions s ON s.id=v.sessionId WHERE v.programId=? ORDER BY v.at, v.rowid',
  ).all(programId) as { wordId: string; step: Entry['step']; correct: number | null; at: string; timezone: string }[]) {
    let w = map.get(e.wordId)
    if (!w || e.step === 'present') map.set(e.wordId, (w = { tested: false, written: false, wrong: new Set(), out: null }))
    if (e.step === 'meaning') w.tested = true
    if (e.step === 'recall' && e.correct) w.written = true
    if (e.correct !== 0) continue
    const date = localDate(Date.parse(e.at), e.timezone)
    if (w.wrong.add(date).size === LEECH_DAYS) w.out ??= date
  }
  return map
}

/** Palavras do acervo cuja última resposta foi certa. */
export const knownIds = (db: DatabaseSync, programId: string) => new Set((db.prepare('SELECT wordId, correct, max(rowid) FROM vocab_events WHERE programId=? AND correct IS NOT NULL GROUP BY wordId').all(programId) as { wordId: string; correct: number }[])
  .filter(e => e.correct).map(e => e.wordId))

const rests = (out: string | null, date: string) => out !== null && daysBetween(out, date) < REST_DAYS
/** Palavras em descanso na data local: a fila não as serve, mesmo vencidas. */
export function restingWords(db: DatabaseSync, programId: string, date: string): Set<string> {
  return new Set([...progress(db, programId)].filter(([, w]) => rests(w.out, date)).map(([id]) => id))
}

export function createWords(st: Store, vocab: VocabStore | null, blocks: (s: Session) => PlanBlock[]) {
  /** `ordinal` null = manutenção: só vencidas. */
  function build(programId: string, ordinal: number | null): Entry[] {
    const cards = st.all<{ wordId: string; dueAt: string }>('SELECT wordId, dueAt FROM vocab_cards WHERE programId=? ORDER BY dueAt, wordId', programId)
    const seen = progress(st.ctx.db, programId), now = iso(st.now()), today = localDate(st.now(), st.profile()!.timezone)
    const queue: Entry[] = [], again: VocabWord[] = []
    for (const c of cards) {
      const w = c.dueAt <= now ? vocab!.word(c.wordId) : null
      if (!w) continue
      const p = seen.get(w.id)
      if (!p?.out) queue.push(!p?.tested || w.cognate || w.readOnly || !blank(w) ? { id: w.id, step: 'meaning' } : { id: w.id, step: 'recall', ...p.written && w.again ? { again: true as const } : {} })
      else if (!rests(p.out, today)) again.push(w)
    }
    const known = new Set(cards.map(c => c.wordId))
    // As guardadas na leitura passam à frente, dentro das mesmas vagas, mesmo que o dia delas ainda não tenha chegado.
    const saved = ordinal === null ? [] : st.all<{ wordId: string }>('SELECT wordId FROM vocab_saved WHERE programId=? ORDER BY at, rowid', programId).flatMap(x => vocab!.word(x.wordId) ?? [])
    const listed = ordinal === null ? [] : Array.from({ length: ordinal }, (_, i) => vocab!.words(i + 1)).flat().sort((a, b) => a.rank - b.rank)
    const early = listed.filter(w => w.early && !known.has(w.id)).sort((a, b) => a.day - b.day).slice(0, EARLY_PER_DAY)
    // Vêm depois das vagas do dia, nunca no lugar delas: quando o tempo acaba, quem fica para outro treino é a antecipada, e a leitura não paga (docs/METODO.md).
    // A revisão das antecipadas também não corta as vagas das comuns.
    const slots = newPerDay([...queue, ...again].filter(x => !isCognate(x.id) && !vocab!.word(x.id)!.early).length)
    const usual = [...new Map([...saved, ...listed].map(w => [w.id, w])).values()].filter(w => !known.has(w.id) && !isCognate(w.id)).slice(0, slots)
    const fresh = slots ? [...new Set([...usual, ...early])] : []
    const due = queue.length + again.length
    const learn = [...again, ...fresh]
    for (let i = 0; i < learn.length; i += BATCH) {
      const batch = learn.slice(i, i + BATCH)
      for (const w of batch) if (!w.cognate || known.has(w.id)) queue.push({ id: w.id, step: 'present' })
      for (const w of batch) queue.push({ id: w.id, step: 'meaning' })
    }
    // Os cognatos vêm no fim, com o tempo que sobrar: não ocupam vaga nem atrasam as outras palavras.
    const cognates = ordinal === null ? [] : Array.from({ length: ordinal }, (_, i) => vocab!.cognates?.(i + 1) ?? []).flat().filter(w => !known.has(w.id)).slice(0, cognatesPerDay(due))
    return [...queue.filter(q => !isCognate(q.id)), ...queue.filter(q => isCognate(q.id)), ...cognates.map(w => ({ id: w.id, step: 'meaning' as const }))]
  }

  /** Do que o treino oferece ao que ficou, para medir a fila sem chamar cartão apresentado de palavra aprendida. */
  function funnel(programId: string, ordinal: number, queue: Entry[]) {
    const late = st.all<{ wordId: string }>("SELECT wordId FROM vocab_cards WHERE programId=? AND dueAt<=? AND wordId NOT LIKE 'k-%'", programId, iso(st.now())), due = late.length, slots = newPerDay(late.filter(c => !vocab!.word(c.wordId)?.early).length)
    const cards = new Set(st.all<{ wordId: string }>('SELECT wordId FROM vocab_cards WHERE programId=?', programId).map(c => c.wordId))
    const eligible = Array.from({ length: ordinal }, (_, i) => vocab!.words(i + 1)).flat(), waiting = eligible.filter(w => w.early && !cards.has(w.id))
    const right = st.all<{ step: Entry['step']; first: string; last: string }>("SELECT step, MIN(at) first, MAX(at) last FROM vocab_events WHERE programId=? AND correct=1 AND wordId NOT LIKE 'k-%' GROUP BY wordId, step", programId)
    const written = right.filter(e => e.step === 'recall')
    return {
      ordinal, due, slots, taken: 12 - slots, queued: new Set(queue.filter(q => q.step === 'present' && !cards.has(q.id)).map(q => q.id)).size, eligible: eligible.length,
      presented: [...cards].filter(id => !isCognate(id)).length, recognized: right.filter(e => e.step === 'meaning').length, written: written.length,
      retained: written.filter(e => Date.parse(e.last) - Date.parse(e.first) >= 7 * 24 * 60 * MIN).length, essentialLate: waiting.filter(w => w.day < ordinal).map(w => w.id),
    }
  }

  const limitOf = (programId: string, short: boolean) =>
    short || st.get<{ r: string }>("SELECT stopReason r FROM sessions WHERE programId=? AND kind='day' AND status='COMPLETED' ORDER BY ordinal DESC LIMIT 1", programId)?.r === 'reduced' ? SHORT_MS : LIMIT_MS

  /** Muda a parte das palavras no orçamento, sem passar do teto que a tabela aceita. */
  function reserve(s: Session, ms: number): void {
    if (wordsInside(s.track)) { s.state.wordsMs = ms; return }
    const { budget } = practiceTime(s)
    s.state.wordsMs = Math.max(0, Math.min(ms, DAILY_CAP * MIN - budget))
    s.budgetMs = budget + s.state.wordsMs
  }

  function current(s: Session): { word: VocabWord; step: Entry['step'] } {
    const q = s.state.words!.queue[s.state.words!.at]!
    const word = vocab?.word(q.id)
    if (!word) throw new Fail('CONTENT_MISSING', 'Esta palavra não foi encontrada. Seu progresso está salvo.', true)
    return { word: q.again && word.again ? { ...word, recallEn: word.again.en, recallForm: word.again.form, recallPt: word.again.pt, recallFormPt: word.again.formPt } : word, step: q.step }
  }

  /** No treino do dia o tempo das palavras fica fora dos blocos: os marcos da prática andam junto. Na manutenção, sai da revisão. */
  function close(s: Session): false {
    const x = s.state, w = x.words!
    const spent = s.activeMs - practiceTime(s).active
    w.done = true
    w.spentMs = spent
    if (s.kind !== 'day') {
      x.blockStartMs = s.activeMs - Math.min(s.activeMs - w.startMs, ((blocks(s)[0]?.minutes ?? 0) * MIN) / 2)
      return false
    }
    reserve(s, spent)
    x.blockStartMs += spent
    x.practiceStartMs += spent
    return false
  }

  return {
    /** Previsão para Hoje e para o orçamento inicial, em ms de minutos inteiros. */
    estimate(programId: string, ordinal: number, practiceMs: number, short: boolean): number {
      if (!vocab) return 0
      const seconds = build(programId, ordinal).reduce((n, q) => n + SECONDS[q.step], 0)
      return Math.min(Math.ceil(seconds / 60) * MIN, limitOf(programId, short), DAILY_CAP * MIN - practiceMs)
    },
    close,
    /**
     * Põe a próxima palavra na tela; false quando não há o que mostrar. Sessão aberta antes deste recurso segue sem palavras.
     * `examDone`: provas que terminam sem prática abrem as palavras depois da última tarefa.
     */
    next(s: Session, examDone = false): boolean {
      const x = s.state
      if (!vocab || x.words === undefined || x.words?.done || (x.phase !== 'practice' && !examDone) || (x.overtime && !examDone) || x.held || s.kind === 'followup') return false
      if (!x.words) {
        const { active, budget } = practiceTime(s)
        // O que resta da prática tem prioridade no teto da data.
        const room = DAILY_CAP * MIN - st.activeOn(s.programId, st.today(s)) - Math.max(0, budget - active)
        x.words = { queue: build(s.programId, s.kind === 'day' ? s.ordinal : null), at: 0, startMs: s.activeMs, answer: null, done: false, limitMs: s.kind === 'day' ? Math.min(limitOf(s.programId, false), room) : SHORT_MS }
        if (s.kind === 'day') st.log(s.id, 'words', 'Fila de palavras do treino.', funnel(s.programId, s.ordinal!, x.words.queue))
      }
      const w = x.words, spent = s.activeMs - w.startMs
      while (w.at < w.queue.length && !vocab.word(w.queue[w.at]!.id)) w.at++
      // Só abre a palavra que cabe inteira: a que está na tela sempre termina.
      if (w.at >= w.queue.length || spent + SECONDS[w.queue[w.at]!.step] * 1000 > Math.min(w.limitMs ?? SHORT_MS, x.softStopMs === null ? Infinity : SHORT_MS)) return close(s)
      if (s.kind === 'day' && spent > (x.wordsMs ?? 0)) reserve(s, spent)
      Object.assign(x, { screen: 'words', pid: null, aid: null })
      return true
    },
    view(s: Session): { word: PublicWord; position: { index: number; total: number } } {
      const w = s.state.words!, { word, step } = current(s)
      const shown = step === 'present' || w.answer !== null
      const recall = step === 'recall'
      // A derivada que ainda vai ser perguntada hoje fica de fora: o verso entregaria a resposta.
      const ahead = new Set(w.queue.slice(w.at + 1).map(q => vocab?.word(q.id)?.lemma))
      const family = word.family?.filter(f => !ahead.has(f.form))
      return {
        word: {
          wordId: word.id, step, lemma: recall && !shown ? null : word.lemma,
          sentenceEn: recall ? (shown ? word.recallEn : blank(word)!) : word.sentenceEn,
          form: recall ? (shown ? word.recallForm : null) : word.form,
          // Na escrita, o sentido em português é o próprio pedido.
          sentencePt: recall ? (shown ? word.recallPt.replace(/ \((?:começa com|use|três palavras)[^)]*\)/, '') : word.recallPt) : shown ? word.sentencePt : null, 
          formPt: recall ? word.recallFormPt ?? null : shown ? word.formPt ?? null : null, meaningPt: recall || shown ? word.meaningPt : null,
          options: step === 'meaning' ? [word.meaningPt, ...word.distractorsPt].sort((a, b) => sha([s.id, a]) < sha([s.id, b]) ? -1 : 1) : [],
          feedback: w.answer && { correct: w.answer.correct, answer: recall ? word.recallForm : word.meaningPt, meaningPt: word.meaningPt, ...(family?.length ? { family } : {}) },
        },
        position: { index: w.at + 1, total: w.queue.length },
      }
    },
    /** Grava a resposta. true = apresentação lida, que segue sem retorno. */
    answer(s: Session, i: { commandId: string; wordId: string; text: string; unknown: boolean }): boolean {
      const w = s.state.words!, { word, step } = current(s)
      if (word.id !== i.wordId || w.answer) throw new Fail('NOT_ALLOWED', 'Esta palavra já foi respondida.')
      if (step === 'meaning' && !i.unknown && i.text !== word.meaningPt && !word.distractorsPt.includes(i.text)) throw new Fail('INVALID_INPUT', 'Escolha uma das opções.')
      if (step === 'recall' && !i.unknown && !i.text.trim()) throw new Fail('INVALID_INPUT', 'Escreva a palavra ou marque “Ainda não sei”.')
      const at = st.now()
      const correct = step === 'present' ? null : !i.unknown && (step === 'meaning' ? i.text === word.meaningPt : normalize(i.text, 'en-US') === normalize(word.recallForm, 'en-US'))
      const old = st.get<{ state: string }>('SELECT state FROM vocab_cards WHERE programId=? AND wordId=?', s.programId, word.id)
      const rating = correct === null ? null : correct ? 'Good' as const : 'Again' as const
      const card = rating ? review(old?.state ?? null, rating, at) : newCard(at)
      st.run(`INSERT INTO vocab_cards(programId,wordId,introducedAt,state,dueAt,schedulerVersion) VALUES(?,?,?,?,?,?)
        ON CONFLICT(programId,wordId) DO UPDATE SET state=excluded.state, dueAt=excluded.dueAt, schedulerVersion=excluded.schedulerVersion`,
        s.programId, word.id, iso(at), card.state, iso(card.dueAt), SCHEDULER_VERSION)
      st.insert('vocab_events', { id: st.ctx.newId(), commandId: i.commandId, programId: s.programId, sessionId: s.id, wordId: word.id, step, answer: i.text, correct: correct === null ? null : Number(correct), rating, at: iso(at) })
      if (correct === null) { w.at++; return true }
      w.answer = { correct }
      return false
    },
    /** Retorno lido. */
    pass(s: Session): void {
      const w = s.state.words!
      if (!w.answer) throw new Fail('NOT_ALLOWED', 'Responda ou marque “Ainda não sei” antes de continuar.')
      w.answer = null
      w.at++
    },
  }
}
export type Words = ReturnType<typeof createWords>
