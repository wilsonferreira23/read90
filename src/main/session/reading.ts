// Leitura extra depois do treino (docs/VOCABULARIO.md). Tabela própria; conta no teto da data e não toca em sessions.
import { SESSION_CAP } from '../../domain/budget.ts'
import { daysBetween, localDate } from '../../domain/calendar.ts'
import { named } from '../../content/names.ts'
import { EASY_BELOW } from '../../content/vocab/known.ts'
import type { ReadingText, VocabStore } from '../../domain/types.ts'
import type { NewsTopic, ReadingChoice, ReadingView, TodayView } from '../../shared/api.ts'
import type { News } from '../ports.ts'
import { DAY, Fail, iso, MIN, type Store } from './store.ts'
import { knownIds } from './words.ts'

/** Por data, dentro do teto: a leitura completa os treinos curtos. */
const MAX_MS = 30 * MIN
const CHECK_MS = 15 * MIN
/** Até este treino, só se sugere o começo do tempo: primeiro o hábito. Ler mais continua permitido. */
const HABIT_DAYS = 14
const HABIT_MS = 15 * MIN
/** Com menos que isso não dá para ler um texto. */
const MIN_MS = 5 * MIN
/** Já com um texto lido na data, outro curto ainda cabe. */
const NEXT_MS = 2 * MIN
/** Um texto do app só volta como releitura depois disso. */
const AGAIN_DAYS = 3
/** Sem sinal do aluno por mais tempo que isso, a contagem para. */
const BEAT_MS = MIN
/** Sem tick nem sinal por mais que isso, o Mac dormiu. */
const GAP_MS = 30_000

/** Depois de um “Difícil”, a próxima notícia vem mais curta. */
const SHORT_WORDS = 250
const SAVED_PER_READING = 3
const CASUAL_OFFERED = 2
const MAX_EXCERPT = 300
const MAX_CONTEXT = 600

type Origin = ReadingChoice['origin']
/** O que foi lido, congelado: apagar ou renovar a biblioteca não muda a leitura. */
type Copy = { title: string; paragraphs: string[]; source: ReadingView['source']; topic: string | null; excerpt: boolean; original?: ReadingView['original'] }
type Library = {
  id: string; origin: 'news' | 'own'; title: string; paragraphs: string; topic: NewsTopic | null; sourceId: string | null; sourceLabel: string | null; author: string | null; license: string | null; url: string | null
  publishedAt: string | null; excerpt: number; easyTitle: string | null; easyParagraphs: string | null
}
type Offered = { choice: ReadingChoice; copy: Copy | null }
export type ReadingRecord = { date: string; title: string; origin: Origin; easy: boolean; source: string | null; url: string | null; minutes: number; rating: ReadingView['rating'] }

const wordCount = (s: string) => s.split(/\s+/).filter(Boolean).length
const flat = (s: string) => s.replace(/\s+/g, ' ').trim()

/** Parágrafos inteiros até o limite; o primeiro entra sempre. */
function shorten(paragraphs: string[], max: number): string[] {
  let n = 0
  return paragraphs.filter((p, i) => { n += wordCount(p); return i === 0 || n <= max })
}

type Row = {
  id: string; programId: string; textId: string; kind: 'daily' | 'check'; localDate: string; status: ReadingView['status']; ordinal: number; budgetMs: number; activeMs: number
  answers: string | null; hits: number | null; total: number | null
  origin: Origin; easy: number; copy: string | null; rating: ReadingView['rating']
}

export function createReading(st: Store, vocab: VocabStore | null, news?: Pick<News, 'known' | 'settings'>) {
  let live: { id: string; last: number; beat: number } | null = null
  let hidden = false
  const mono = () => st.ctx.clock.mono()

  const date = () => localDate(st.now(), st.profile()!.timezone)
  const onDate = (programId: string) => st.all<Row>('SELECT * FROM readings WHERE programId=? AND localDate=? ORDER BY startedAt, rowid', programId, date())
  /** A medição da data, ou o texto aberto: enquanto houver um, não há outra escolha. */
  const current = (programId: string) => onDate(programId).find(r => r.kind === 'check' || r.status !== 'done')

  function load(id: unknown): Row {
    const r = typeof id === 'string' ? st.get<Row>('SELECT * FROM readings WHERE id=? AND programId=?', id, st.program()!.id) : undefined
    if (!r) throw new Fail('NOT_FOUND', 'Leitura não encontrada.')
    return r
  }
  function textOf(r: Row): Copy & { questions: ReadingText['questions'] } {
    if (r.copy) return { ...JSON.parse(r.copy) as Copy, questions: [] }
    const text = vocab?.readingById(r.textId)
    if (!text) throw new Fail('CONTENT_MISSING', 'O texto desta leitura não foi encontrado.', true)
    return { title: text.title, paragraphs: text.paragraphs, source: text.source, topic: null, excerpt: false, questions: text.questions }
  }

  /** `text` null: a série do app acabou por hoje, e só valem as outras opções. */
  type Offer = { ordinal: number; text: ReadingText | null; again: boolean; budgetMs: number }
  /** Treino concluído hoje, o que abre a leitura. */
  const trained = (programId: string) => st.get<{ ordinal: number }>("SELECT ordinal FROM sessions WHERE programId=? AND kind='day' AND status='COMPLETED' AND localCompletionDate=? ORDER BY ordinal DESC LIMIT 1", programId, date())
  /** Próximo texto do app no dia do treino concluído hoje, se ainda houver tempo de leitura e teto. */
  function offer(programId: string): Offer | null {
    const done = trained(programId)
    const first = done && vocab?.reading(done.ordinal)
    if (!first) return null
    const today = onDate(programId)
    const budgetMs = Math.min((first.kind === 'check' ? CHECK_MS : MAX_MS) - today.reduce((n, r) => n + r.activeMs, 0), SESSION_CAP * MIN - st.activeOn(programId, date()))
    if (budgetMs < (today.length ? NEXT_MS : MIN_MS)) return null
    const { ordinal } = done
    if (first.kind === 'check') return { ordinal, text: first, again: false, budgetMs }
    const seen = new Map(st.all<{ textId: string; d: string }>("SELECT textId, MAX(localDate) d FROM readings WHERE programId=? AND origin='app' AND kind='daily' GROUP BY textId ORDER BY MAX(startedAt), MAX(rowid)", programId).map(x => [x.textId, x.d]))
    const on = (day: number) => [vocab!.reading(day), ...vocab!.easyReads?.(day) ?? []].filter(x => x?.kind === 'daily') as ReadingText[]
    // Os de hoje primeiro; depois os que ficaram para trás, na ordem da série.
    const fresh = [ordinal, ...Array.from({ length: ordinal - 1 }, (_, i) => i + 1)].flatMap(on).find(x => !seen.has(x.id))
    if (fresh) return { ordinal, text: fresh, again: false, budgetMs }
    const old = [...seen].find(([id, d]) => daysBetween(d, date()) >= AGAIN_DAYS && vocab!.readingById(id))
    return { ordinal, text: old ? vocab!.readingById(old[0]) : null, again: !!old, budgetMs }
  }
  const suggested = (ordinal: number, budgetMs: number, readMs: number) =>
    Math.min(budgetMs, ordinal <= HABIT_DAYS && HABIT_MS - readMs >= NEXT_MS ? HABIT_MS - readMs : budgetMs)

  // ---------- Escolha do texto (docs/INGLES-REAL.md) ----------
  const known = (programId: string, paragraphs: string[]) => news?.known(programId, paragraphs) ?? null
  const used = (programId: string, textId: string) => !!st.get('SELECT 1 FROM readings WHERE programId=? AND textId=?', programId, textId)
  const library = (id: string) => st.get<Library>('SELECT * FROM library_texts WHERE id=?', id)

  function ownChoice(programId: string, x: Library): Offered {
    const paragraphs = JSON.parse(x.paragraphs) as string[]
    return {
      choice: { id: x.id, origin: 'own', title: x.title, topic: null, known: known(programId, paragraphs), easy: false, sourceLabel: null, publishedAt: null, again: false },
      copy: { title: x.title, paragraphs, source: null, topic: null, excerpt: false },
    }
  }
  /** null = difícil demais e ainda sem versão fácil. */
  function newsChoice(programId: string, x: Library): Offered | null {
    const all = JSON.parse(x.paragraphs) as string[]
    const last = st.get<{ rating: string }>('SELECT rating FROM readings WHERE programId=? AND rating IS NOT NULL ORDER BY startedAt DESC LIMIT 1', programId)
    const original = last?.rating === 'hard' ? shorten(all, SHORT_WORDS) : all
    const share = known(programId, original), easy = share !== null && share < EASY_BELOW
    // O que o Claude pesquisou já veio escrito no nível do aluno.
    const hard = easy && x.sourceId !== 'search'
    if (hard && !x.easyParagraphs) return null
    const paragraphs = hard ? JSON.parse(x.easyParagraphs!) as string[] : original
    const title = hard ? x.easyTitle ?? x.title : x.title, label = x.sourceLabel ?? 'Fonte'
    return {
      choice: { id: x.id, origin: 'news', title, topic: x.topic, known: hard ? known(programId, paragraphs) : share, easy: hard, sourceLabel: x.sourceLabel, publishedAt: x.publishedAt, again: false },
      copy: {
        title, paragraphs, topic: x.topic, excerpt: !hard && (!!x.excerpt || original.length < all.length),
        ...(hard && { original: { title: x.title, paragraphs: original, excerpt: !!x.excerpt || original.length < all.length } }),
        // Na versão fácil o título original acompanha a fonte.
        source: x.url === null ? null : { label: hard ? `${label}: ${x.title}` : label, url: x.url, author: x.author, license: x.license, publishedAt: x.publishedAt },
      },
    }
  }
  const builtIn = (programId: string, x: ReadingText, origin: 'app' | 'casual', topic: string | null, again = false): Offered =>
    ({ choice: { id: x.id, origin, title: x.title, topic, known: known(programId, x.paragraphs), easy: false, sourceLabel: x.source?.label ?? null, publishedAt: null, again }, copy: origin === 'app' ? null : { title: x.title, paragraphs: x.paragraphs, source: null, topic, excerpt: false } })

  /** Temas de que o aluno gostou vêm antes; empate mantém a ordem. */
  function byTaste(programId: string): (a: string | null, b: string | null) => number {
    const taste = new Map(st.all<{ topic: string | null; n: number }>(
      "SELECT json_extract(copy,'$.topic') topic, SUM(CASE rating WHEN 'liked' THEN 1 WHEN 'boring' THEN -1 ELSE 0 END) n FROM readings WHERE programId=? AND rating IS NOT NULL AND copy IS NOT NULL GROUP BY 1", programId).map(r => [r.topic, r.n]))
    return (a, b) => (taste.get(b) ?? 0) - (taste.get(a) ?? 0)
  }
  /** Notícias dos temas ligados: uma por tema, a mais nova; do assunto pedido, até três. */
  function newsChoices(programId: string): Offered[] {
    const settings = news?.settings()
    if (!settings?.enabled) return []
    const week = iso(st.now() - 7 * DAY)
    // O que o aluno pediu vem primeiro.
    return [...(settings.query ? ['search'] : []), ...settings.topics.toSorted(byTaste(programId))].flatMap(topic => {
      const rows = st.all<Library>("SELECT * FROM library_texts l WHERE origin='news' AND topic=? AND NOT EXISTS(SELECT 1 FROM readings r WHERE r.programId=? AND r.textId=l.id) ORDER BY COALESCE(publishedAt,'')>=? DESC, publishedAt DESC, addedAt DESC, id", topic, programId, week)
      return rows.map(x => newsChoice(programId, x)).filter(o => o !== null).slice(0, topic === 'search' ? 3 : 1)
    })
  }
  const casual = (programId: string, ordinal: number) => vocab?.casual().filter(x => x.day <= ordinal && !used(programId, x.id)) ?? []
  const ownTexts = () => st.all<Library>("SELECT * FROM library_texts WHERE origin='own' ORDER BY addedAt DESC, id")

  function choices(programId: string): ReadingChoice[] {
    const o = current(programId) ? null : offer(programId)
    return !o || o.text?.kind === 'check' ? [] : options(programId, o)
  }
  /** A primeira é a sugerida. */
  function options(programId: string, o: Offer): ReadingChoice[] {
    const order = byTaste(programId)
    return [
      ...newsChoices(programId), ...casual(programId, o.ordinal).toSorted((a, b) => order(a.topic, b.topic)).slice(0, CASUAL_OFFERED).map(x => builtIn(programId, x, 'casual', x.topic)),
      ...o.text ? [builtIn(programId, o.text, 'app', null, o.again)] : [], ...ownTexts().map(x => ownChoice(programId, x)),
    ].map(x => x.choice)
  }
  /** Pelo id, e não pela lista: uma busca em segundo plano pode ter trocado as opções na tela. */
  function chosen(programId: string, o: Offer, id: string): Offered {
    if (id === o.text?.id) return builtIn(programId, o.text, 'app', null)
    const talk = casual(programId, o.ordinal).find(x => x.id === id)
    if (talk) return builtIn(programId, talk, 'casual', talk.topic)
    const x = library(id)
    const found = x?.origin === 'own' ? ownChoice(programId, x) : x && news?.settings().enabled && !used(programId, id) ? newsChoice(programId, x) : null
    if (!found) throw new Fail('NOT_FOUND', 'Este texto não está mais disponível. Escolha outro.')
    return found
  }
  /** Texto próprio apagado: da leitura terminada ou abandonada noutra data fica só o registro. */
  const forget = (id: string) => st.run("UPDATE readings SET copy=json_set(copy,'$.paragraphs',json('[]')) WHERE origin='own' AND textId=? AND (status='done' OR localDate<?)", id, date())

  /** Cognata fica de fora: o português já entrega. */
  function learned(programId: string, paragraphs: string[]): string[] {
    const ids = knownIds(st.ctx.db, programId), forms = new Map<string, string>()
    for (const [form] of paragraphs.join('\n').matchAll(/\p{L}+/gu)) {
      const w = vocab?.find(form)
      if (w && !w.cognate && ids.has(w.id) && !forms.has(w.id)) forms.set(w.id, form.toLowerCase())
    }
    return st.all<{ wordId: string }>('SELECT wordId FROM vocab_cards WHERE programId=? ORDER BY introducedAt DESC, rowid DESC', programId).flatMap(c => forms.get(c.wordId) ?? [])
  }

  function view(r: Row): ReadingView {
    const { title, paragraphs, source, questions, excerpt, original = null } = textOf(r)
    return {
      readingId: r.id, kind: r.kind, title, paragraphs: r.status === 'questions' ? [] : paragraphs, source: source && { ...source }, origin: r.origin, easy: !!r.easy, excerpt, original,
      savedWords: st.get<{ n: number }>('SELECT COUNT(*) n FROM vocab_saved WHERE readingId=?', r.id)!.n, learned: r.kind === 'check' ? [] : learned(r.programId, paragraphs), rating: r.rating, budgetMs: r.budgetMs, activeMs: r.activeMs, status: r.status,
      questions: r.status === 'questions' ? questions.map(q => ({ id: q.id, promptPt: q.promptPt, options: [...q.options] })) : [],
      result: r.total === null ? null : { hit: r.hits!, n: r.total },
    }
  }

  /** Credita o tempo desde a última leitura do relógio, com janela em foco e sinal recente. */
  function flush(): void {
    if (!live) return
    const now = mono(), delta = now - live.last
    live.last = now
    if (hidden || delta <= 0 || delta > GAP_MS || now - live.beat > BEAT_MS) return
    const r = st.get<Row>("SELECT * FROM readings WHERE id=? AND status<>'done'", live.id)
    if (!r) { live = null; return }
    const ms = Math.min(Math.round(delta), r.budgetMs - r.activeMs, SESSION_CAP * MIN - st.activeOn(r.programId, r.localDate))
    if (ms > 0) st.run('UPDATE readings SET activeMs=activeMs+? WHERE id=?', ms, r.id)
  }
  function beat(id: string): void {
    if (live?.id === id) flush()
    else live = { id, last: mono(), beat: 0 }
    if (live) live.beat = mono()
  }

  return {
    today(programId: string): TodayView['extraReading'] {
      const r = current(programId), done = onDate(programId).filter(x => x.id !== r?.id), read = done.reduce((n, x) => n + x.activeMs, 0)
      if (r) return { minutes: Math.round(suggested(r.ordinal, r.budgetMs, read) / MIN), kind: r.kind, status: r.status === 'done' ? 'done' : 'open' }
      const o = offer(programId)
      if (o && (o.text || options(programId, o).length)) return { minutes: Math.floor(suggested(o.ordinal, o.budgetMs, read) / MIN), kind: o.text?.kind ?? 'daily', status: 'available' }
      if (done.length) return { minutes: Math.round(read / MIN), kind: 'daily', status: 'done' }
      const last = trained(programId)
      return !o && last && vocab?.reading(last.ordinal) ? { minutes: 0, kind: 'daily', status: 'full' } : null
    },
    choices: (): ReadingChoice[] => choices(st.program()!.id),
    /** Em dia de medição, ela vem no lugar de qualquer escolha. Sem escolha e sem tempo, volta o último texto lido. */
    start(choiceId?: string): ReadingView {
      const { id: programId } = st.program()!
      let r = current(programId)
      const o = r ? null : offer(programId)
      const wanted = choiceId ?? (o && !o.text ? options(programId, o)[0]?.id : undefined)
      const none = !o || (!o.text && wanted === undefined)
      if (!r && none && choiceId === undefined) r = onDate(programId).at(-1)
      if (!r) {
        if (none) throw new Fail('NOT_ALLOWED', 'A leitura abre depois do treino do dia, quando ainda há tempo na data.')
        const id = st.ctx.newId(), pick = o.text?.kind !== 'check' && wanted !== undefined ? chosen(programId, o, wanted) : null
        st.insert('readings', {
          id, programId, textId: pick?.choice.id ?? o.text!.id, kind: o.text?.kind ?? 'daily', ordinal: o.ordinal, localDate: date(), status: 'reading', budgetMs: o.budgetMs, startedAt: iso(st.now()),
          origin: pick?.choice.origin ?? 'app', easy: Number(pick?.choice.easy ?? false), copy: pick?.copy ? JSON.stringify(pick.copy) : null,
        })
        r = load(id)
      }
      if (r.status !== 'done') beat(r.id)
      return view(load(r.id))
    },
    beat(id: string): { activeMs: number } {
      if (load(id).status !== 'done') beat(id)
      return { activeMs: load(id).activeMs }
    },
    lookup(id: string, word: unknown): { word: string; notePt: string } {
      const r = load(id)
      if (typeof word !== 'string' || !word.trim() || word.length > 100) throw new Fail('INVALID_INPUT', 'Pedido inválido.')
      if (r.kind === 'check') throw new Fail('NOT_ALLOWED', 'Nesta leitura não há consulta de palavras.')
      const sense = vocab?.gloss(word.trim()), notePt = sense ?? named(word)
      if (!notePt) throw new Fail('NOT_FOUND', 'Ainda não temos uma explicação para esta palavra.')
      if (sense && r.status === 'reading') { beat(id); st.run('UPDATE readings SET lookups=lookups+1 WHERE id=?', id) }
      return { word: word.trim(), notePt }
    },
    end(id: string): ReadingView {
      const r = load(id)
      if (r.status === 'reading') {
        beat(id)
        if (r.kind === 'check') st.run("UPDATE readings SET status='questions' WHERE id=?", id)
        else st.run("UPDATE readings SET status='done', finishedAt=? WHERE id=?", iso(st.now()), id)
      }
      const out = view(load(id))
      if (r.origin === 'own' && !library(r.textId)) forget(r.textId)
      return out
    },
    answer(id: string, input: unknown): ReadingView {
      const r = load(id)
      if (r.kind !== 'check' || r.status === 'reading') throw new Fail('NOT_ALLOWED', 'Termine de ler antes de responder.')
      const { questions } = textOf(r)
      const given = new Map((Array.isArray(input) ? input as { id: unknown; option: unknown }[] : []).map(a => [a?.id, a?.option]))
      const valid = Array.isArray(input) && input.length === questions.length && questions.every(q => {
        const o = given.get(q.id)
        return o === null || (Number.isInteger(o) && Number(o) >= 0 && Number(o) < q.options.length)
      })
      if (!valid) throw new Fail('INVALID_INPUT', 'Responda ou pule cada pergunta.')
      const answers = JSON.stringify(questions.map(q => ({ id: q.id, option: given.get(q.id) })))
      if (r.status === 'done') {
        if (r.answers !== answers) throw new Fail('CONFLICT', 'Estas respostas já foram enviadas. As primeiras foram mantidas.')
        return view(r)
      }
      beat(id)
      st.run("UPDATE readings SET status='done', answers=?, hits=?, total=?, finishedAt=? WHERE id=?", answers, questions.filter(q => given.get(q.id) === q.answer).length, questions.length, iso(st.now()), id)
      return view(load(id))
    },
    addOwn(title: string, raw: string): ReadingChoice {
      const paragraphs = raw.normalize('NFC').replace(/(?![\t\r\n])\p{C}/gu, '').split(/[\r\n\u2028\u2029]+/).map(flat).filter(Boolean)
      if (!/\p{L}{2}/u.test(paragraphs.join(' '))) throw new Fail('INVALID_INPUT', 'Cole um texto com palavras.')
      const id = st.ctx.newId(), first = paragraphs[0]!
      st.insert('library_texts', { id, origin: 'own', title: flat(title) || (first.length > 60 ? `${first.slice(0, 59).trimEnd()}…` : first), paragraphs: JSON.stringify(paragraphs), addedAt: iso(st.now()) })
      return ownChoice(st.program()!.id, library(id)!).choice
    },
    deleteOwn(id: string): ReadingChoice[] {
      if (library(id)?.origin !== 'own') throw new Fail('NOT_FOUND', 'Este texto não foi encontrado.')
      st.run('DELETE FROM library_texts WHERE id=?', id)
      forget(id)
      return choices(st.program()!.id)
    },
    saveWord(id: string, form: string): { status: 'saved' | 'known' | 'limit' | 'outside' } {
      const r = load(id)
      if (r.kind === 'check') throw new Fail('NOT_ALLOWED', 'Nesta leitura não há consulta de palavras.')
      const w = vocab?.find(form.trim())
      if (!w) return { status: 'outside' }
      if (st.get('SELECT 1 FROM vocab_cards WHERE programId=? AND wordId=?', r.programId, w.id)) return { status: 'known' }
      if (st.get('SELECT 1 FROM vocab_saved WHERE programId=? AND wordId=?', r.programId, w.id)) return { status: 'saved' }
      if (st.get<{ n: number }>('SELECT COUNT(*) n FROM vocab_saved WHERE readingId=?', id)!.n >= SAVED_PER_READING) return { status: 'limit' }
      st.insert('vocab_saved', { programId: r.programId, wordId: w.id, readingId: id, at: iso(st.now()) })
      if (r.status === 'reading') beat(id)
      return { status: 'saved' }
    },
    rate(id: string, rating: NonNullable<ReadingView['rating']>): ReadingView {
      const r = load(id)
      if (r.kind === 'check' || r.status !== 'done') throw new Fail('NOT_ALLOWED', 'Termine a leitura antes de avaliar.')
      st.run('UPDATE readings SET rating=? WHERE id=?', rating, id)
      return view(load(id))
    },
    /** Só o trecho pedido e a frase em volta dele, e nunca de uma medição. */
    excerpt(id: string, raw: string): { text: string; context: string } {
      const r = load(id)
      if (r.kind === 'check') throw new Fail('NOT_ALLOWED', 'Nesta leitura não há explicação.')
      const shown = textOf(r), text = flat(raw), all = flat([...shown.paragraphs, ...shown.original?.paragraphs ?? []].join(' ')), at = all.indexOf(text)
      if (!text || text.length > MAX_EXCERPT || at < 0) throw new Fail('INVALID_INPUT', 'Selecione um trecho deste texto, com até 300 caracteres.')
      if (r.status === 'reading') beat(id)
      const end = at + text.length, room = Math.floor((MAX_CONTEXT - text.length) / 2)
      const before = all.slice(Math.max(0, at - room), at).split(/(?<=[.!?]["”’)]?) /).at(-1)!
      const rest = all.slice(end, end + room)
      const after = /[.!?]["”’)]?$/.test(text) ? '' : /^.*?[.!?]["”’)]?(?= |$)/.exec(rest)?.[0] ?? rest
      return { text, context: before + text + after }
    },
    /** Para o relatório: sem o texto. */
    history(): ReadingRecord[] {
      return st.all<Row>('SELECT * FROM readings WHERE programId=? ORDER BY startedAt', st.program()!.id).map(r => {
        const text = r.copy ? JSON.parse(r.copy) as Copy : vocab?.readingById(r.textId)
        return { date: r.localDate, title: text?.title ?? r.textId, origin: r.origin, easy: !!r.easy, source: text?.source?.label ?? null, url: text?.source?.url ?? null, minutes: Math.round(r.activeMs / MIN), rating: r.rating }
      })
    },
    tick: flush,
    hide(): void { flush(); hidden = true },
    show(): void { flush(); hidden = false },
    snapshot() { const copy = live && { ...live }; return () => { live = copy } },
  }
}
export type Reading = ReturnType<typeof createReading>
