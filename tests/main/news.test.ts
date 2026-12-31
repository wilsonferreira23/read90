import assert from 'node:assert/strict'
import test, { type TestContext } from 'node:test'
import { createVocab } from '../../src/content/vocab/index.ts'
import { knownShare } from '../../src/content/vocab/known.ts'
import { createNews } from '../../src/main/news/service.ts'
import { download, excerptOf, fromHtml, newsLink, parse, SOURCES } from '../../src/main/news/sources.ts'
import { rig } from '../fixtures/app.ts'
import { CONVERSATION, NASA_LINES } from '../fixtures/feeds.ts'

const START = '2026-03-10T12:00:00.000Z'
const source = (id: string) => SOURCES.find(s => s.id === id)!
const para = (n: number, word = 'chatbot') => `<p>${`The ${word} helps people in the town. `.repeat(n)}</p>`
const escape = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const entry = (o: { n: number; days?: number; html?: string; title?: string; host?: string }) => `<entry><id>x${o.n}</id><published>${new Date(Date.parse(START) - (o.days ?? 1) * 86_400_000).toISOString()}</published>
<link rel="alternate" type="text/html" href="https://${o.host ?? 'theconversation.com'}/story-${o.n}"/><title>${o.title ?? `Story ${o.n}`}</title><content type="html">${escape(o.html ?? para(15))}</content>
<author><name>Ana Prado, Professor, Some University</name></author><author><name>Joe Lin, Lecturer</name></author></entry>`
const atom = (...entries: string[]) => `<?xml version="1.0"?><feed><title>F</title>${entries.join('')}</feed>`
const item = (o: { link: string; html: string }) => `<item><title>Dust &#8211; and wind</title><link>${o.link}</link><dc:creator><![CDATA[Lia Souza]]></dc:creator><pubDate>Mon, 09 Mar 2026 08:00:00 +0000</pubDate><content:encoded><![CDATA[${o.html}]]></content:encoded></item>`
const wiki = (title: string, url: string) => JSON.stringify({ query: { pages: [{ title, fullurl: url, extract: `${'A quiet island with good food and small boats. '.repeat(12)}\n\n\n== See ==\nshort list\n${'You can walk to the beach in the morning. '.repeat(5)}` }] } })
const reply = (body: string, type = 'application/atom+xml', init: ResponseInit = {}) => new Response(body, { headers: { 'content-type': type }, ...init })

test('limpeza: só texto puro, sem script, imagem, legenda ou marcação escondida em entidade', () => {
  const text = fromHtml(`<h2>Menu</h2><script>alert("x")</script><p>Prices rose <a href="javascript:x()">17%</a>&nbsp;last year &amp; fell&#8230; <img src=x onerror=y></p>
    <figure><img src="a.png"><figcaption><p>Photo caption</p></figcaption></figure><!-- <p>hidden</p> --><h2>What&#x2019;s next?</h2><p>&lt;script&gt;alert(1)&lt;/script&gt; Then 3 &lt; 5.</p><p>Read more: other story</p>`)
  assert.deepEqual(text, ['Prices rose 17% last year & fell…', 'What’s next?', 'alert(1) Then 3 < 5.'])
})

test('letra com acento e pontuação escritas pelo nome chegam prontas; nome desconhecido fica como veio', () => {
  assert.deepEqual(fromHtml('<p>&uuml;ber &Eacute;lan, cr&egrave;me br&ucirc;l&eacute;e, S&atilde;o Paulo, fa&ccedil;ade, smorg&aring;sbord, &Scaron;koda, stra&szlig;e.</p><p>&laquo;Yes&raquo; &bull; 5 &times; 3 &frac12; &copy; 2026&trade; na&iuml;ve&ensp;end &amp;uuml; &foobar;</p>'),
    ['über Élan, crème brûlée, São Paulo, façade, smorgåsbord, Škoda, straße.', '«Yes» • 5 × 3 ½ © 2026™ naïve end &uuml; &foobar;'])
})
test('lista anunciada por dois-pontos fica no texto; lista de links solta não', () => {
  assert.deepEqual(fromHtml('<p>Data must meet two criteria:</p><ul><li>It is <b>open</b>.</li><li><p>It is new.</p></li></ul><p>That is all.</p><ul><li><a href="/x">Another story</a></li></ul>'),
    ['Data must meet two criteria:', '• It is open.', '• It is new.', 'That is all.'])
})
test('trecho: parágrafos inteiros até 450 palavras, sem título solto no fim', () => {
  const p = `${'word '.repeat(199)}end.`
  assert.deepEqual(excerptOf([p, p, 'Next part', p]), { paragraphs: [p, p], excerpt: true })
  assert.deepEqual(excerptOf([p, p]), { paragraphs: [p, p], excerpt: false })
  assert.equal(excerptOf(['Too short.']), null)
})

test('leitura dos três formatos: título, autor, data, link; terceiros e host estranho ficam fora', () => {
  const [a, ...rest] = parse(source('tc-ai'), atom(entry({ n: 1, title: 'Can&#39;t stop' }), entry({ n: 2, host: 'evil.example' }), entry({ n: 3, html: `${para(15)}<p>This text was republished from Other Site.</p>` })))
  assert.equal(rest.length, 0)
  assert.deepEqual({ ...a, paragraphs: a!.paragraphs.length }, { topics: ['ai', 'tech'], title: "Can't stop", paragraphs: 1, excerpt: false, author: 'Ana Prado, Joe Lin', url: 'https://theconversation.com/story-1', publishedAt: '2026-03-09T12:00:00.000Z' })
  const own = "<p>Originally published on <a href='https://globalvoices.org/x'>Global Voices</a></p>"
  const gv = parse(source('gv-tech'), `<rss>${item({ link: 'https://globalvoices.org/a/', html: own + para(15) })}${item({ link: 'https://globalvoices.org/b/', html: `<p>Originally published by Other Site.</p>${para(15)}` })}</rss>`)
  assert.deepEqual(gv.map(x => [x.title, x.author, x.url]), [['Dust – and wind', 'Lia Souza', 'https://globalvoices.org/a/']])
  assert.equal(parse(source('gv-br'), `<rss>${item({ link: 'https://globalvoices.org/image-article/apod-1/', html: para(15) })}</rss>`).length, 0)
  const [w] = parse(source('wikivoyage'), wiki('Blue Island', 'https://en.wikivoyage.org/wiki/Blue_Island'))
  assert.equal(w!.paragraphs.length, 2)
  assert.deepEqual([w!.excerpt, w!.publishedAt], [true, null])
})

const FEED = (list: string[][], from: number) => atom(...list.map(([title, start], i) => entry({ n: from + i, title: escape(title!), html: `<p>${start}</p>${para(15, 'boat')}` })))

test('The Conversation: o tema sai do título e do começo do texto, não do feed', () => {
  const themes = (id: string, list: string[][]) => parse(source(id), FEED(list, 1)).map(x => x.topics)
  assert.deepEqual(themes('tc-ai', CONVERSATION.ai), [['curiosities'], ['curiosities'], ['ai', 'tech'], ['ai', 'tech']])
  assert.deepEqual(themes('tc-tech', CONVERSATION.tech), [['curiosities'], ['tech'], ['tech'], ['ai', 'tech']])
  const late = (n: number) => parse(source('tc-ai'), atom(entry({ n: 1, html: para(12, 'boat').repeat(n) + '<p>Then a chatbot came.</p>' })))[0]!.topics
  assert.deepEqual([late(1), late(2)], [['ai', 'tech'], ['curiosities']], 'só os dois primeiros parágrafos')
  assert.deepEqual(parse(source('tc-tech'), FEED([['He said the aid was paid', 'They need a safe space to live.']], 1))[0]!.topics, ['curiosities'])
})

test('linha de interface não vira parágrafo', () => {
  const [a] = parse(source('gv-br'), `<rss>${item({ link: 'https://globalvoices.org/a/', html: NASA_LINES.map(l => `<p>${l}</p>`).join('') + para(15) + '<p>The trip took 4 min.</p>' })}</rss>`)
  assert.equal(a!.paragraphs.length, 2)
  assert.deepEqual(a!.topics, ['brazil'])
})

test('rede: GET sem cookie, redirecionamento só na lista, teto de tamanho e tipo conferido', async () => {
  const s = source('tc-ai'), signal = new AbortController().signal, seen: [string, RequestInit][] = []
  const via = (...replies: Response[]) => (async (url: string, init: RequestInit) => { seen.push([url, init]); return replies.shift()! }) as unknown as typeof fetch
  const moved = (to: string) => new Response(null, { status: 301, headers: { location: to } })
  assert.equal(await download(s, via(moved('/topics/x.atom'), reply('<feed/>')), signal), '<feed/>')
  assert.equal(seen[1]![0], 'https://theconversation.com/topics/x.atom')
  assert.deepEqual([seen[0]![1].method, seen[0]![1].credentials, seen[0]![1].redirect, 'cookie' in (seen[0]![1].headers as object)], ['GET', 'omit', 'manual', false])
  for (const to of ['https://evil.example/x', 'http://theconversation.com/x']) await assert.rejects(download(s, via(moved(to), reply('x')), signal), /fora da lista/)
  await assert.rejects(download(s, via(moved('/a'), moved('/a'), moved('/a'), moved('/a')), signal), /demais/)
  await assert.rejects(download(s, via(reply('x'.repeat(2_000_001))), signal), /grande demais/)
  await assert.rejects(download(s, via(reply('<html>', 'text/html')), signal), /inesperada/)
  assert.deepEqual(['https://globalvoices.org/a', 'http://globalvoices.org/a', 'https://globalvoices.org.evil.example/a', 'https://u:p@globalvoices.org/a', 'javascript:alert(1)'].map(newsLink), [true, false, false, false, false])
})

function setup(t: TestContext, answer: (url: string) => Response | Promise<Response>) {
  const r = rig({ start: START }), urls: string[] = [], easy: string[] = []
  t.after(() => r.dispose())
  const news = createNews(r.app.ctx, { ai: { easy: id => { easy.push(id) }, search: async () => null }, fetch: (async (url: string) => { urls.push(url); return answer(url) }) as unknown as typeof fetch })
  const rows = (sql: string) => r.app.ctx.db.prepare(sql).all() as Record<string, unknown>[]
  return { r, news, urls, easy, rows, titles: () => rows('SELECT title FROM library_texts ORDER BY rowid').map(x => x.title) }
}
const isWiki = (url: string) => url.includes('/w/api.php')

test('desligado não toca a rede; ligado busca uma vez por data e por fonte, sem repetir artigo', async t => {
  const w = setup(t, url => isWiki(url) ? reply(wiki('Blue Island', 'https://en.wikivoyage.org/wiki/Blue_Island'), 'application/json')
    : reply(atom(entry({ n: 1 }), entry({ n: 2, days: 3 }), entry({ n: 3, days: 9 }))))
  w.news.refresh(); await w.news.idle()
  assert.equal(w.urls.length, 0)
  assert.equal(w.news.settings().statusLine, 'Desligado')
  w.news.configure({ enabled: true, topics: ['ai', 'tech', 'travel'] })
  w.news.refresh(); w.news.refresh(); await w.news.idle()
  assert.deepEqual(w.titles(), ['Story 1', 'Story 2', 'Blue Island'], 'mais de sete dias fica fora')
  assert.equal(w.rows("SELECT DISTINCT topic FROM library_texts WHERE title LIKE 'Story%'")[0]!.topic, 'ai')
  assert.equal(w.urls.length, 4)
  assert.ok(w.urls.every(u => !/Wilson|Sao_Paulo/.test(u)))
  assert.match(w.news.settings().statusLine, /^Última busca/)
  w.news.refresh(); await w.news.idle()
  assert.equal(w.urls.length, 4, 'mesma data')
  w.r.clock.advance(86_400_000)
  w.news.refresh(); await w.news.idle()
  assert.equal(w.urls.length, 8)
  assert.deepEqual(w.titles(), ['Story 1', 'Story 2', 'Blue Island'])
})

test('texto fora do tema vai para curiosidades só com esse tema ligado, e não ocupa vaga', async t => {
  const feed = (url: string) => isWiki(url) || url.includes('globalvoices') ? reply('', 'text/html', { status: 503 }) : reply(FEED(url.includes('/topics/artificial') ? CONVERSATION.ai : CONVERSATION.tech, url.includes('/topics/artificial') ? 1 : 11))
  const off = setup(t, feed), on = setup(t, feed), tech = setup(t, feed)
  off.news.configure({ enabled: true, topics: ['ai', 'tech'] }); off.news.refresh(); await off.news.idle()
  assert.deepEqual(off.rows('SELECT topic, count(*) n FROM library_texts GROUP BY 1 ORDER BY 1').map(x => ({ ...x })), [{ topic: 'ai', n: 3 }, { topic: 'tech', n: 2 }])
  on.news.configure({ enabled: true, topics: ['ai', 'tech', 'curiosities'] }); on.news.refresh(); await on.news.idle()
  assert.equal(on.rows("SELECT 1 FROM library_texts WHERE topic='curiosities'").length, 3)
  tech.news.configure({ enabled: true, topics: ['tech'] }); tech.news.refresh(); await tech.news.idle()
  assert.deepEqual(tech.rows('SELECT DISTINCT topic FROM library_texts').map(x => x.topic), ['tech'], 'IA também é tecnologia')
  const many = setup(t, () => reply(atom(...Array.from({ length: 6 }, (_, i) => entry({ n: i, days: 1, html: para(15, 'boat') })), entry({ n: 9, days: 5, title: 'A new chatbot' }))))
  many.news.configure({ enabled: true, topics: ['ai'] }); many.news.refresh(); await many.news.idle()
  assert.deepEqual(many.titles(), ['A new chatbot'])
})

test('site fora do ar não derruba as outras fontes; sem rede tenta de novo no mesmo dia', async t => {
  let mode: 'offline' | 'bad' = 'offline'
  const w = setup(t, url => { if (mode === 'offline') throw new TypeError('fetch failed'); return url.includes('globalvoices') ? reply('', 'text/html', { status: 503 }) : reply(atom(entry({ n: 1 }))) })
  w.news.configure({ enabled: true, topics: ['tech'] })
  w.news.refresh(); await w.news.idle()
  assert.equal(w.rows('SELECT 1 FROM news_fetches').length, 0)
  mode = 'bad'
  w.news.refresh(); await w.news.idle()
  assert.deepEqual(w.rows('SELECT sourceId id, ok FROM news_fetches ORDER BY sourceId').map(x => ({ ...x })), [{ id: 'gv-tech', ok: 0 }, { id: 'tc-tech', ok: 1 }])
  assert.deepEqual(w.titles(), ['Story 1'])
})

test('desligar no meio cancela a busca e nada mais é gravado', async t => {
  let open = () => {}
  const gate = new Promise<void>(r => { open = r })
  const w = setup(t, async () => { await gate; return reply(atom(entry({ n: 1 }))) })
  w.news.configure({ enabled: true, topics: ['ai'] })
  w.news.refresh()
  const end = w.news.idle()
  w.news.configure({ enabled: false, topics: ['ai'] })
  open(); await end
  assert.deepEqual(w.titles(), [])
})

test('pede a versão fácil da notícia difícil mais nova, e não da já conhecida nem da lida', async t => {
  const hard = `<p>${'Astronomers scrutinized turbulent plasma filaments beyond distant quasars. '.repeat(15)}</p>`
  const w = setup(t, () => reply(atom(entry({ n: 1, days: 1, title: 'AI 1', html: `<p>${'The important problem is possible. '.repeat(20)}</p>` }), entry({ n: 2, days: 2, title: 'AI 2', html: hard }), entry({ n: 3, days: 3, title: 'AI 3', html: hard }))))
  const { db } = w.r.app.ctx, program = (db.prepare('SELECT id FROM programs').get() as { id: string }).id
  const known = ['g-the', 'g-is']
  db.exec("INSERT INTO sessions(id,programId,kind,track,status,budgetMs,timezone,startedAt,startLocalDate,completedAt,localCompletionDate) VALUES('m','" + program + "','maintenance','normal','COMPLETED',1,'America/Sao_Paulo','x','2026-01-01','x','2026-01-01')")
  const add = db.prepare("INSERT INTO vocab_events(id,commandId,programId,sessionId,wordId,step,answer,correct,at) VALUES(?,?,?,'m',?,'meaning','',?,'x')")
  known.forEach((id, i) => add.run(`e${i}`, `c${i}`, program, id, 1))
  assert.equal(w.news.known(program, ['The important problem is possible.']), 100)
  add.run('e9', 'c9', program, 'g-is', 0)
  assert.equal(w.news.known(program, ['The important problem is possible.']), 80, 'vale a última resposta')
  add.run('e10', 'c10', program, 'g-is', 1)
  w.news.configure({ enabled: true, topics: ['ai'] })
  w.news.refresh(); await w.news.idle()
  const id = (title: string) => (db.prepare('SELECT id FROM library_texts WHERE title=?').get(title) as { id: string }).id
  assert.deepEqual(w.easy, [id('AI 2')])
  db.prepare("INSERT INTO readings(id,programId,textId,kind,ordinal,localDate,status,budgetMs,startedAt,origin) VALUES('r',?,?,'daily',1,'2026-03-10','done',1,'x','news')").run(program, id('AI 2'))
  w.news.refresh(); await w.news.idle()
  assert.deepEqual(w.easy, [id('AI 2'), id('AI 3')])
  w.r.clock.advance(20 * 86_400_000)
  w.news.refresh(); await w.news.idle()
  assert.deepEqual(w.titles(), ['AI 2'], 'a velha não lida sai; a lida fica para não voltar')
})

test('porcentagem conhecida: flexões e contrações contam, nomes e números não', () => {
  const none = new Set<string>(), v = createVocab(), id = (w: string) => v.find(w)!.id
  assert.equal(knownShare(['2026. Marlow 17%'], none), 0)
  assert.equal(knownShare(['17% — 2026'], none), null)
  assert.equal(knownShare([], none), null)
  const some = new Set([id('go'), id('not'), id('do')])
  assert.equal(knownShare(["Zelda goes. Don't go, Zelda!"], some), 100, 'nome visto no meio da frase não conta em lugar nenhum')
  assert.equal(knownShare(['Zelda goes.'], some), 50, 'só no começo da frase não dá para saber que é nome')
  assert.equal(knownShare(['Yesterday we met Zelda. Zelda goes.'], new Set([id('go'), id('yesterday'), id('we'), id('meet')])), 100)
  assert.equal(v.find('went')!.id, id('go'))
  assert.equal(v.find('building'), null, 'forma com sentido próprio não vira "construir"')
  assert.equal(v.find('zelda'), null)
})

test('texto hostil com milhares de "<" é limpo em tempo linear, no título e no corpo', () => {
  const feed = (title: string, html: string) => `<rss><item><title><![CDATA[${title}]]></title><link>https://globalvoices.org/a</link><pubDate>Mon, 09 Mar 2026 08:00:00 +0000</pubDate><content:encoded><![CDATA[${html}]]></content:encoded></item></rss>`
  const hostile = ['<', '<a', '<p>', '<p ', '<table ', '<!--', '<li></li><nav>'].map(x => x.repeat(Math.ceil(80_000 / x.length)))
  for (const [i, text] of hostile.entries()) {
    const start = performance.now()
    parse(source('gv-br'), feed(text, '<p>x</p>'))
    parse(source('gv-br'), feed('t', text))
    fromHtml(text)
    assert.ok(performance.now() - start < 200, `caso ${i}: ${Math.round(performance.now() - start)} ms`)
  }
  assert.deepEqual(fromHtml('<p>a</p><!-- <p>b</p> --><P>c</p><table><p>d</p></TABLE><h2>e</h2><nav><p>f</p>'), ['a', 'c', 'e', 'f'])
})
