// Fontes de texto externo e limpeza para texto puro (docs/INGLES-REAL.md). Licença de cada uma conferida no próprio site em 28/12/2026.
import type { NewsTopic } from '../../shared/api.ts'

export type Source = { id: string; topic: NewsTopic; label: string; license: string; url: string; hosts: string[]; format: 'feed' | 'wiki'; /** O feed mistura assuntos: o tema sai do texto. */ mixed?: true }
export type Found = { /** Do mais preciso ao mais geral; vale o primeiro que estiver ligado. */ topics: NewsTopic[]; title: string; paragraphs: string[]; excerpt: boolean; author: string | null; url: string; publishedAt: string | null }

const TC = { label: 'The Conversation', license: 'CC BY-ND 4.0', hosts: ['theconversation.com'], format: 'feed' as const, mixed: true as const }
/** Um artigo inteiro por pedido: a API só devolve o texto completo de uma página por vez. */
const wiki = (host: string, category: string) => `https://${host}/w/api.php?${new URLSearchParams({
  action: 'query', format: 'json', formatversion: '2', generator: 'search', gsrsearch: `incategory:"${category}"`, gsrsort: 'random', gsrlimit: '1', prop: 'extracts|info', explaintext: '1', inprop: 'url',
})}`
// IA antes de tecnologia: o mesmo artigo sai nos dois feeds e fica com o tema mais preciso.
export const SOURCES: Source[] = [
  { id: 'tc-ai', topic: 'ai', url: 'https://theconversation.com/topics/artificial-intelligence-ai-90/articles.atom', ...TC },
  { id: 'tc-tech', topic: 'tech', url: 'https://theconversation.com/us/technology/articles.atom', ...TC },
  { id: 'gv-tech', topic: 'tech', label: 'Global Voices', license: 'CC BY 3.0', url: 'https://globalvoices.org/-/topics/technology/feed/', hosts: ['globalvoices.org'], format: 'feed' },
  { id: 'ab', topic: 'brazil', label: 'Agência Brasil', license: 'Licença não informada', url: 'https://agenciabrasil.ebc.com.br/en/rss/ultimasnoticias/feed.xml', hosts: ['agenciabrasil.ebc.com.br'], format: 'feed' },
  { id: 'gv-br', topic: 'brazil', label: 'Global Voices', license: 'CC BY 3.0', url: 'https://globalvoices.org/-/world/latin-america/brazil/feed/', hosts: ['globalvoices.org'], format: 'feed' },
  { id: 'tc-politics', topic: 'politics', label: 'The Conversation', license: 'CC BY-ND 4.0', url: 'https://theconversation.com/us/politics/articles.atom', hosts: ['theconversation.com'], format: 'feed' },
  { id: 'simplewiki', topic: 'curiosities', label: 'Wikipédia em inglês simples', license: 'CC BY-SA 4.0', url: wiki('simple.wikipedia.org', 'Very good articles'), hosts: ['simple.wikipedia.org'], format: 'wiki' },
  { id: 'wikivoyage', topic: 'travel', label: 'Wikivoyage', license: 'CC BY-SA 4.0', url: wiki('en.wikivoyage.org', 'Star articles'), hosts: ['en.wikivoyage.org'], format: 'wiki' },
]
const inside = (url: string, hosts: string[]) => {
  if (!URL.canParse(url)) return false
  const u = new URL(url)
  return u.protocol === 'https:' && hosts.includes(u.host) && !u.username && !u.password
}
/** O link do original pode abrir no navegador. */
export const newsLink = (url: string): boolean => inside(url, SOURCES.flatMap(s => s.hosts))

// ---------- Rede ----------
const MAX_BYTES = 2_000_000, TIMEOUT_MS = 10_000, HOPS = 3
/** Identifica o programa, nunca a pessoa. */
const HEADERS = { 'user-agent': 'Read90/2.3 (personal reading app)', accept: 'application/atom+xml, application/rss+xml, application/xml, application/json' }

/** GET https sem cookies, só na lista da fonte, com prazo e teto de tamanho. */
export async function download(source: Source, get: typeof fetch, signal: AbortSignal): Promise<string> {
  const stop = AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)])
  let url = source.url
  for (let hop = 0; hop <= HOPS; hop++) {
    if (!inside(url, source.hosts)) throw new Error('fora da lista')
    const r = await get(url, { method: 'GET', headers: HEADERS, credentials: 'omit', redirect: 'manual', signal: stop })
    if (r.status >= 300 && r.status < 400) {
      await r.body?.cancel()
      url = new URL(r.headers.get('location') ?? '', url).href
      continue
    }
    if (!r.ok || !r.body || !/xml|json/.test(r.headers.get('content-type') ?? '')) { await r.body?.cancel(); throw new Error('resposta inesperada') }
    const parts: Uint8Array[] = []
    let size = 0
    for await (const part of r.body) {
      if ((size += part.length) > MAX_BYTES) throw new Error('resposta grande demais')
      parts.push(part)
    }
    return Buffer.concat(parts).toString('utf8')
  }
  throw new Error('redirecionamentos demais')
}

// ---------- Texto puro ----------
const ENTITIES: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ensp: ' ', emsp: ' ', thinsp: ' ', shy: '',
  hellip: '…', mdash: '—', ndash: '–', minus: '−', lsquo: '‘', rsquo: '’', sbquo: '‚', ldquo: '“', rdquo: '”', bdquo: '„', lsaquo: '‹', rsaquo: '›', laquo: '«', raquo: '»',
  bull: '•', middot: '·', iexcl: '¡', iquest: '¿', prime: '′', Prime: '″', sect: '§', para: '¶', copy: '©', reg: '®', trade: '™', ordf: 'ª', ordm: 'º',
  deg: '°', plusmn: '±', times: '×', divide: '÷', micro: 'µ', sup2: '²', sup3: '³', frac12: '½', frac14: '¼', frac34: '¾', cent: '¢', pound: '£', yen: '¥', euro: '€',
  szlig: 'ß', aelig: 'æ', AElig: 'Æ', oelig: 'œ', OElig: 'Œ', oslash: 'ø', Oslash: 'Ø', eth: 'ð', ETH: 'Ð', thorn: 'þ', THORN: 'Þ',
}
/** &eacute;, &Uuml;: a letra e o nome do acento, para todas as letras. */
const MARKS: Record<string, string> = { grave: '\u0300', acute: '\u0301', circ: '\u0302', tilde: '\u0303', uml: '\u0308', ring: '\u030a', caron: '\u030c', cedil: '\u0327' }
const named = (name: string) => ENTITIES[name] ?? (MARKS[name.slice(1)] ? (name[0] + MARKS[name.slice(1)]!).normalize('NFC') : undefined)
const decode = (s: string) => s.replace(/&(?:#x([\da-f]{1,6})|#(\d{1,7})|(\w{2,8}));/gi, (all, hex?: string, dec?: string, name?: string) => {
  if (name) return named(name) ?? all
  const code = hex ? parseInt(hex, 16) : Number(dec)
  return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : ''
})
/** Marcação que aparece depois de decodificar também sai: o resultado nunca tem tag. */
const plain = (html: string) => decode(html.replace(/<[^<>]*>/g, '')).replace(/<\/?[a-z!][^>]*>?/gi, '').replace(/[\p{C}\s]+/gu, ' ').trim()
const count = (s: string) => s.split(/\s+/).filter(Boolean).length
const LEFT_OUT = 'script|style|figure|aside|nav|iframe|noscript|button|form|table|svg'
/** Chamadas do site no meio do texto, que não são parte do artigo. */
const SITE = /^(read more|originally published on|this (article|story) (is|was) (part of|republished)|media contacts?|for more information|to learn more|subscribe|share this|last updated|editor|view all|-end-|image credit|photo by|credit:|\d+ min read$|written by [^.]{3,150}$|downloads$|references & resources$|(jpe?g|png|gif|tiff?|pdf|mp4) \([\d.]+ [km]b\)$)/i

type Span = { from: number; to: number; tag: string; inner: string }
/** Do que abre até o primeiro fecho, sem sobrepor. Tempo linear: fecho que faltou não é procurado de novo. */
function* spans(html: string, open: RegExp): Generator<Span> {
  // Só as letras ASCII, para as posições continuarem iguais às do original.
  const low = html.replace(/[A-Z]+/g, s => s.toLowerCase()), missing = new Set<string>()
  let done = 0
  for (const m of low.matchAll(open)) {
    const tag = m[1] ?? '', close = tag ? `</${tag}>` : '-->'
    if (m.index < done || missing.has(close)) continue
    const start = tag ? low.indexOf('>', m.index) + 1 : m.index + m[0].length
    if (tag && !start) return
    const end = low.indexOf(close, start)
    if (end < 0) { missing.add(close); continue }
    done = end + close.length
    yield { from: m.index, to: done, tag, inner: html.slice(start, end) }
  }
}

export function fromHtml(html: string): string[] {
  const raw = html.slice(0, 60_000)
  let body = '', at = 0
  for (const s of spans(raw, new RegExp(`<!--|<(${LEFT_OUT})\\b`, 'g'))) {
    body += `${raw.slice(at, s.from)} `
    at = s.to
  }
  const out: string[] = []
  // Só a lista que o parágrafo anuncia com dois-pontos é texto; as outras são menus e links do site.
  let listed = false
  for (const { tag, inner } of spans(body + raw.slice(at), /<(p|h[2-4]|li)\b/g)) {
    const text = plain(inner)
    if (tag !== 'li') listed = text.endsWith(':')
    if (!text || SITE.test(text) || (tag.startsWith('h') && !out.length) || (tag === 'li' && !listed)) continue
    out.push(tag === 'li' ? `• ${text}` : text)
  }
  return out
}
/** Título de seção e lista curta saem; ficam os parágrafos corridos. */
const fromWiki = (text: string) => text.split(/\n+/).map(p => p.replace(/[\p{C}\s]+/gu, ' ').trim()).filter(p => count(p) >= 20 && !p.startsWith('=') && !/displaystyle/.test(p))

const MAX_WORDS = 450, MIN_WORDS = 80
/** Parágrafos inteiros do começo, até o limite. null se não sobrar texto para ler. */
export function excerptOf(paragraphs: string[]): { paragraphs: string[]; excerpt: boolean } | null {
  const out: string[] = []
  let words = 0
  for (const p of paragraphs) {
    if (words + count(p) > MAX_WORDS) break
    words += count(p)
    out.push(p)
  }
  // Título de seção sem o parágrafo que ele abre.
  while (out.length && out.length < paragraphs.length && !/[.!?…”"’)]$/.test(out.at(-1)!)) out.pop()
  return out.reduce((n, p) => n + count(p), 0) >= MIN_WORDS ? { paragraphs: out, excerpt: out.length < paragraphs.length } : null
}

// ---------- Tema ----------
const AI = /\bAIs?\b|\b(?:artificial intelligence|chatbots?|machine learning|deep learning|neural networks?|(?:large )?language models?|deepfakes?|chatgpt)\b/i
/** Sigla só em maiúscula: "ai" minúsculo é pedaço de outra língua. */
const isAi = (s: string) => { const m = AI.exec(s); return !!m && (m[0].length > 3 || m[0].startsWith('AI')) }
/** "space" sozinho também é lugar ou vaga, por isso só com o par certo. */
const TECH = /\b(?:tech|technolog(?:y|ies|ical)|software|hardware|apps?|robots?|robotics?|internet|engineer(?:s|ing)?|computers?|computing|smartphones?|gadgets?|electronics|cyber\w*|hackers?|satellites?|spacecraft|astronauts?|nasa|telescopes?|solar system|exoplanets?|astronomers?|(?:outer|deep) space|space (?:agency|agencies|exploration|station|telescope|missions?|probe)|(?:moon|lunar|mars) (?:missions?|lander|landing|rover))\b/i
/** Título e dois primeiros parágrafos. shortcut: decide por palavra-chave, um texto que só cita o tema passa; trocar se vierem muitos errados. */
function topicsOf(source: Source, title: string, text: string[]): NewsTopic[] {
  if (!source.mixed) return [source.topic]
  const start = [title, ...text.slice(0, 2)].join('\n')
  return isAi(start) ? ['ai', 'tech'] : TECH.test(start) ? ['tech'] : ['curiosities']
}

// ---------- Itens ----------
/** Material de terceiros, com direitos próprios, e página que é só legenda de imagem. */
const THIRD_PARTY = /content[- ]sharing|media partnership|republished (here )?(on|with|under|from)|originally (appeared|published) (on|in|by)\b(?!\s*global voices)|all rights reserved|©/i

function* blocks(xml: string, tag: string): Generator<string> {
  for (let at = 0; ;) {
    const from = xml.indexOf(`<${tag}>`, at), to = from < 0 ? -1 : xml.indexOf(`</${tag}>`, from)
    if (to < 0) return
    yield xml.slice(from, to)
    at = to
  }
}
function field(block: string, tag: string): string {
  const from = block.indexOf(`<${tag}`), open = from < 0 ? -1 : block.indexOf('>', from), to = open < 0 ? -1 : block.indexOf(`</${tag}>`, open)
  if (to < 0) return ''
  const raw = block.slice(open + 1, to).trim()
  return raw.startsWith('<![CDATA[') ? raw.slice(9, raw.lastIndexOf(']]>')) : decode(raw)
}

export function parse(source: Source, body: string): Found[] {
  const found: Found[] = []
  const add = (title: string, text: string[], rest: Pick<Found, 'author' | 'url' | 'publishedAt'>) => {
    const cut = excerptOf(text)
    if (cut && title && title.length <= 300 && inside(rest.url, source.hosts)) found.push({ topics: topicsOf(source, title, text), title, ...cut, excerpt: cut.excerpt || source.format === 'wiki', ...rest })
  }
  if (source.format === 'wiki') {
    const pages = (JSON.parse(body) as { query?: { pages?: { title?: unknown; extract?: unknown; fullurl?: unknown }[] } }).query?.pages
    for (const p of Array.isArray(pages) ? pages : []) {
      // Data de publicação não existe num texto de muitos autores e muitas edições.
      if (typeof p.title === 'string' && typeof p.extract === 'string' && typeof p.fullurl === 'string') add(p.title, fromWiki(p.extract), { author: 'Colaboradores', url: p.fullurl, publishedAt: null })
    }
    return found
  }
  const atom = body.includes('<entry>')
  for (const block of blocks(body, atom ? 'entry' : 'item')) {
    // Há feed RSS que põe o texto inteiro só na descrição.
    const html = field(block, atom ? 'content' : 'content:encoded') || (atom ? '' : field(block, 'description')), at = Date.parse(field(block, atom ? 'published' : 'pubDate'))
    const url = atom ? decode(/<link rel="alternate"[^<>]*href="([^"]+)"/.exec(block)?.[1] ?? '') : field(block, 'link')
    const text = fromHtml(html)
    if (Number.isNaN(at) || /\/image-article\//.test(url) || THIRD_PARTY.test(html.slice(0, 60_000).replace(/<[^<>]*>/g, ' '))) continue
    const authors = atom ? [...blocks(block, 'author')].map(a => plain(field(a, 'name')).split(',')[0]!) : [plain(field(block, 'dc:creator'))]
    add(plain(field(block, 'title').slice(0, 1000)), text, { author: authors.filter(Boolean).join(', ').slice(0, 200) || source.label, url, publishedAt: new Date(at).toISOString() })
  }
  return found
}
