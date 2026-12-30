// Notícias reais (docs/INGLES-REAL.md): busca em segundo plano, guarda em library_texts e pede uma versão fácil por data. Nada do aluno sai daqui.
import { EASY_BELOW, knownShare } from '../../content/vocab/known.ts'
import { localDate } from '../../domain/calendar.ts'
import type { NewsTopic } from '../../shared/api.ts'
import { tx } from '../db/open.ts'
import type { AiService, Ctx, News } from '../ports.ts'
import { knownIds } from '../session/words.ts'
import { download, type Found, parse, type Source, SOURCES } from './sources.ts'

const DAY = 86_400_000
/** Notícia mais velha que isso não entra; a guardada e não lida sai depois do dobro. */
const FRESH = 7 * DAY
const PER_FETCH = 5
const SIZES = [{ min: 80, max: 140 }, { min: 120, max: 200 }, { min: 180, max: 300 }]

export function createNews(ctx: Ctx, deps: { ai: Pick<AiService, 'easy' | 'search'>; /** Sem ela, nunca toca a rede. */ fetch?: typeof fetch }): News & { /** Fim da busca em curso, para teste. */ idle(): Promise<void> } {
  const { db } = ctx
  let running: { abort: AbortController; done: Promise<void> } | null = null
  const profile = () => {
    const p = db.prepare('SELECT newsEnabled enabled, newsTopics topics, newsQuery query, timezone FROM profiles LIMIT 1').get() as { enabled: number; topics: string; query: string; timezone: string } | undefined
    return p && { enabled: !!p.enabled, topics: JSON.parse(p.topics) as NewsTopic[], query: p.query, timezone: p.timezone }
  }
  const iso = (ms = ctx.clock.now()) => new Date(ms).toISOString()

  function store(source: Source, found: Found[], topics: NewsTopic[]): void {
    const now = ctx.clock.now(), at = (f: Found) => Date.parse(f.publishedAt!)
    const recent = found.filter(f => f.topics.some(x => topics.includes(x)) && (!f.publishedAt || (at(f) >= now - FRESH && at(f) <= now + DAY))).sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? '')).slice(0, PER_FETCH)
    for (const f of recent) {
      db.prepare(`INSERT OR IGNORE INTO library_texts(id,origin,title,paragraphs,topic,sourceId,sourceLabel,author,license,url,publishedAt,excerpt,addedAt) VALUES(?,'news',?,?,?,?,?,?,?,?,?,?,?)`)
        .run(ctx.newId(), f.title, JSON.stringify(f.paragraphs), f.topics.find(x => topics.includes(x))!, source.id, source.label, f.author, source.license, f.url, f.publishedAt, Number(f.excerpt), iso())
    }
  }

  /** Uma notícia não lida e difícil, do tema com menos versões prontas; no empate, a mais nova. */
  function askEasy(topics: NewsTopic[]): void {
    const program = (db.prepare("SELECT id FROM programs WHERE status<>'ARCHIVED' LIMIT 1").get() as { id: string } | undefined)?.id
    if (!program) return
    const ids = knownIds(db, program)
    const rows = db.prepare(`SELECT id, paragraphs FROM library_texts t WHERE origin='news' AND easyParagraphs IS NULL AND topic IN (SELECT value FROM json_each(?))
      AND NOT EXISTS(SELECT 1 FROM readings r WHERE r.textId=t.id) AND NOT EXISTS(SELECT 1 FROM jobs j WHERE j.type='easy' AND json_extract(j.inputRef,'$.textId')=t.id)
      ORDER BY (SELECT count(*) FROM library_texts e WHERE e.topic=t.topic AND e.easyParagraphs IS NOT NULL), publishedAt DESC, addedAt DESC`).all(JSON.stringify(topics)) as { id: string; paragraphs: string }[]
    const text = rows.find(r => (knownShare(JSON.parse(r.paragraphs) as string[], ids) ?? 0) < EASY_BELOW)
    if (!text) return
    const last = db.prepare('SELECT rating FROM readings WHERE programId=? AND rating IS NOT NULL ORDER BY startedAt DESC LIMIT 1').get(program) as { rating: string } | undefined
    deps.ai.easy(text.id, size(ids, last?.rating))
  }

  const size = (ids: ReadonlySet<string>, rating?: string) => {
    const level = ids.size < 150 ? 0 : ids.size < 350 ? 1 : 2
    return SIZES[Math.max(0, level - Number(rating === 'hard'))]!
  }

  /** O pedido em texto livre, uma vez por data. O artigo já vem escrito no nível do aluno. */
  async function search(query: string, date: string, signal: AbortSignal): Promise<void> {
    const key = `search:${query}`
    if (db.prepare('SELECT 1 FROM news_fetches WHERE sourceId=? AND localDate=?').get(key, date)) return
    const program = (db.prepare("SELECT id FROM programs WHERE status<>'ARCHIVED' LIMIT 1").get() as { id: string } | undefined)?.id
    if (!program) return
    const articles = await deps.ai.search({ request: query, today: date, words: size(knownIds(db, program)) }, signal)
    if (!articles || signal.aborted || !db.isOpen) return
    tx(db, () => {
      db.prepare('INSERT OR IGNORE INTO news_fetches(sourceId,localDate,ok,at) VALUES(?,?,1,?)').run(key, date, iso())
      for (const a of articles) {
        if (!URL.canParse(a.url) || new URL(a.url).protocol !== 'https:' || !a.title.trim() || !a.paragraphs.join('').trim()) continue
        const at = Date.parse(a.date)
        db.prepare(`INSERT OR IGNORE INTO library_texts(id,origin,title,paragraphs,topic,sourceId,sourceLabel,author,license,url,publishedAt,excerpt,addedAt) VALUES(?,'news',?,?,'search','search',?,?,?,?,?,0,?)`)
          .run(ctx.newId(), a.title.trim(), JSON.stringify(a.paragraphs), a.site, 'Claude', 'Resumo escrito pelo Claude', a.url, Number.isNaN(at) ? iso() : new Date(at).toISOString(), iso())
      }
    })
    ctx.emit({ type: 'today-changed' })
  }

  /** Separada dos sites: dura minutos e só recomeça se o pedido mudar. */
  let looking: { query: string; abort: AbortController; done: Promise<void> } | null = null
  function look(query: string, date: string): void {
    if (looking?.query === query) return
    looking?.abort.abort()
    const abort = new AbortController()
    const done = search(query, date, abort.signal)
      .catch((e: unknown) => { if (db.isOpen) console.error('[notícias] pesquisa interrompida:', e instanceof Error ? e.name : 'erro') })
      .finally(() => { if (looking?.abort === abort) looking = null })
    looking = { query, abort, done }
  }

  async function run(signal: AbortSignal): Promise<void> {
    const { topics, query, timezone } = profile()!, date = localDate(ctx.clock.now(), timezone)
    // Não lida e velha sai; a lida fica, para não voltar a ser oferecida.
    db.prepare("DELETE FROM library_texts WHERE origin='news' AND addedAt<? AND id NOT IN (SELECT textId FROM readings)").run(iso(ctx.clock.now() - 2 * FRESH))
    for (const source of SOURCES.filter(s => topics.includes(s.topic))) {
      if (db.prepare('SELECT 1 FROM news_fetches WHERE sourceId=? AND localDate=?').get(source.id, date)) continue
      let ok = 1, found: Found[] = []
      try { found = parse(source, await download(source, deps.fetch!, signal)) } catch (e) {
        if (signal.aborted) return
        // Sem rede nada chegou ao site: tenta de novo na próxima abertura.
        if (e instanceof TypeError) continue
        ok = 0
      }
      if (signal.aborted || !db.isOpen) return
      tx(db, () => {
        db.prepare('INSERT OR IGNORE INTO news_fetches(sourceId,localDate,ok,at) VALUES(?,?,?,?)').run(source.id, date, ok, iso())
        store(source, found, topics)
      })
    }
    askEasy(topics)
    if (query && !signal.aborted && db.isOpen) look(query, date)
  }

  const cancel = () => { running?.abort.abort(); looking?.abort.abort(); looking = null }
  return {
    known: (programId, paragraphs) => knownShare(paragraphs, knownIds(db, programId)),
    refresh() {
      if (!deps.fetch || !profile()?.enabled || (running && !running.abort.signal.aborted)) return
      const abort = new AbortController(), before = running?.done
      const done: Promise<void> = (async () => {
        await before
        if (!abort.signal.aborted && db.isOpen) await run(abort.signal)
        if (!abort.signal.aborted && db.isOpen) ctx.emit({ type: 'today-changed' })
      })().catch((e: unknown) => { if (db.isOpen) console.error('[notícias] busca interrompida:', e instanceof Error ? e.name : 'erro') })
        .finally(() => { if (running?.abort === abort) running = null })
      running = { abort, done }
    },
    cancel,
    idle: async () => { await running?.done; await looking?.done },
    configure({ enabled, topics, query }) {
      running?.abort.abort()
      const next = query?.trim(), changed = next !== undefined && next !== profile()?.query
      if (!enabled || changed) { looking?.abort.abort(); looking = null }
      // Pedido novo: o que veio do anterior e não foi lido sai, e a data fica livre para pesquisar de novo.
      if (changed) {
        db.prepare("DELETE FROM library_texts WHERE sourceId='search' AND id NOT IN (SELECT textId FROM readings)").run()
        db.prepare("DELETE FROM news_fetches WHERE sourceId LIKE 'search:%'").run()
      }
      db.prepare('UPDATE profiles SET newsEnabled=?, newsTopics=?, newsQuery=coalesce(?, newsQuery)').run(Number(enabled), JSON.stringify([...new Set(topics)]), next ?? null)
      // Apagar, e não marcar: o pedido nunca saiu, e a data e o texto continuam livres se o aluno religar.
      if (!enabled) db.prepare("DELETE FROM jobs WHERE type='easy' AND status='queued'").run()
    },
    settings() {
      const p = profile()
      const last = db.prepare('SELECT max(at) at, (SELECT max(ok) FROM news_fetches WHERE localDate=(SELECT max(localDate) FROM news_fetches)) ok FROM news_fetches').get() as { at: string | null; ok: number | null }
      const when = last.at && new Intl.DateTimeFormat('pt-BR', { timeZone: p?.timezone, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(Date.parse(last.at))
      return {
        enabled: !!p?.enabled, topics: p?.topics ?? [], query: p?.query ?? '', sources: [...new Set(SOURCES.map(s => s.label))],
        statusLine: !p?.enabled ? 'Desligado' : !p.topics.length ? 'Escolha ao menos um tema' : !when ? 'Ainda não buscou notícias' : last.ok ? `Última busca: ${when}` : `Os sites não responderam em ${when}`,
      }
    },
  }
}
