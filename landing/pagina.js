// Preencha os dois e a página está pronta para vender.
const PRECO = ''   // exemplo: 'R$ 297'
const LINK = ''    // endereço da página de pagamento

const $ = id => document.getElementById(id)
if (PRECO) { $('price').textContent = PRECO; $('price').classList.remove('todo') }
if (LINK) $('buy').href = LINK
else $('buy').addEventListener('click', e => { e.preventDefault(); $('price').textContent = 'Falta o link de pagamento' })

// Datas reais, contadas a partir de hoje.
const day = d => d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' }).replace(/^1 /, '1º ')
const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
const now = new Date()
$('fim').textContent = $('d90').textContent = day(plus(now, 89))
document.querySelectorAll('.fim').forEach(e => { e.textContent = $('fim').textContent })
$('depois').textContent = day(plus(now, 119))
$('d1').textContent = `Hoje, ${day(now)}`
$('days').append(...Array.from({ length: 90 }, () => document.createElement('i')))

// Correção por regras simples, só para esta frase.
function judge(text) {
  const t = text.toLowerCase().replace(/’/g, "'").replace(/[^\p{L}' ]/gu, ' ').replace(/\s+/g, ' ').trim()
  const bad = (word, say) => ({ word, say })
  if (!t) return bad('', 'Em branco. Igual da última vez que um gringo te chamou, né?')
  if (/\b(ontem|fui|pra|eu|festa)\b/.test(t)) return bad('', 'Isso aí é português. Você acabou de provar o meu ponto.')
  if (/^(yesterday i went to (the|a) party|i went to (the|a) party yesterday)$/.test(t)) return { ok: true, say: 'Certo. Essa era a fácil. Agora conta como foi a festa, em inglês, sem tradutor.' }
  if (/\bwas (in|at) (the|a) party\b/.test(t)) return bad('was', 'Essa frase existe, mas diz que você estava lá. Para “fui”, é went to.')
  const form = t.match(/\b(go|goes|goed|gone|going|wented|was|were|am|did|have)\b/)
  if (form) return bad(form[0], /^go(es)?$/.test(form[0]) ? 'Go é hoje. Ontem é went. Se vira, né?' : 'O verbo quebrou. O passado de go é uma palavra só: went.')
  if (!/\bwent\b/.test(t)) return bad('', 'Cadê o verbo? O passado de go é went.')
  if (!/\byesterday\b/.test(t)) return bad('', 'Faltou o ontem: yesterday.')
  if (!/\bwent to\b/.test(t)) return bad('went', 'Went para onde? Em inglês é went to.')
  if (!/\b(the|a) party\b/.test(t)) return bad(/\bparty\b/.test(t) ? 'party' : '', 'Faltou uma palavrinha: the party.')
  return bad('', 'Quase. Compara: Yesterday I went to the party.')
}
$('test').addEventListener('submit', e => {
  e.preventDefault()
  const text = $('frase').value.trim(), r = judge(text)
  const p = (cls, ...kids) => { const n = document.createElement('p'); n.className = cls; n.append(...kids); return n }
  const parts = [text], at = r.word ? text.toLowerCase().search(new RegExp(`\\b${r.word}\\b`)) : -1
  if (at >= 0) {
    const m = document.createElement('span'); m.className = 'wrong'; m.textContent = text.slice(at, at + r.word.length)
    parts.splice(0, 1, text.slice(0, at), m, text.slice(at + r.word.length))
  }
  $('verdict').replaceChildren(...(at >= 0 ? [p('you', ...parts)] : []), p(r.ok ? 'say ok' : 'say', r.say), p('note', 'Aqui é só uma frase. No app, você escreve o que quiser.'))
})

// O menu escurece junto com a parte escura.
const night = () => { const top = $('motor').getBoundingClientRect().top, end = $('motor').nextElementSibling.getBoundingClientRect().bottom; document.body.classList.toggle('night', top < 80 && end > 80 || $('comprar').getBoundingClientRect().top < 80) }
addEventListener('scroll', night, { passive: true }); night()

// ---------- Telas vivas ----------
$('clear').append(...[...$('wall').children].map(c => c.cloneNode(true)))
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
/** Roda uma vez, quando a cena aparece. */
const seen = (el, run) => new IntersectionObserver((es, o) => es.some(e => e.isIntersecting) && (o.disconnect(), run()), { threshold: 0.6 }).observe(el)
seen($('talk'), () => $('talk').classList.add('on'))
seen($('struck'), () => $('struck').classList.add('on'))

/** A faixa do algoritmo em cada tela. */
const algo = (id, text) => { $(id).lastElementChild.textContent = text }

let take = 0
async function play() {
  const me = ++take, wait = ms => new Promise((ok, no) => setTimeout(() => me === take ? ok() : no(), ms))
  const say = (...ps) => $('hints').replaceChildren(...ps.map(([cls, html]) => Object.assign(document.createElement('p'), { className: cls, innerHTML: html })))
  const out = $('typed'), type = async (from, to) => { for (let i = from; i <= to.length; i++) { out.textContent = to.slice(0, i); await wait(i % 7 ? 32 : 70) } }
  try {
    out.classList.add('typing'); say(); algo('fix', 'Esperando a sua frase.')
    await type(0, 'Can you give me more two days? I want send a better version.'); await wait(350)
    out.classList.remove('typing'); say(['wait', 'Corrigindo']); await wait(1000)
    out.innerHTML = 'Can you give me <span class="wrong">more two days</span>? I <span class="wrong">want send</span> a better version.'
    say(['', '<b>more two days</b>Em inglês o número vem antes.'], ['', '<b>want send</b>Falta uma palavrinha entre os dois verbos.']); algo('fix', 'Anotou os dois erros: ordem das palavras e “want to”.'); await wait(3600)
    out.classList.add('typing'); await type(16, 'Can you give me two more days? I want to send a better version.')
    out.classList.remove('typing'); await wait(500); say(['ok', 'Certo. Os dois erros saíram, e foi você que consertou.']); algo('fix', 'Você consertou. Mesmo assim ele cobra de novo, em outro dia e em outra conversa.')
  } catch { /* recomeçou no meio */ }
}
if (!calm) seen($('write'), play)
$('again').addEventListener('click', play)
// O dia de treino em miniatura: cada parte acende sozinha.
let round = 0
async function today() {
  const me = ++round, parts = [...$('parts').children]
  const show = (title, text) => { const b = document.createElement('b'), s = document.createElement('span'); b.textContent = title; s.textContent = text; $('now').replaceChildren(b, s) }
  parts.forEach(p => { p.className = '' })
  for (const [i, [title, text, why]] of [['Revisão', 'Lembra disso aqui?', 'Escolheu o que você estava prestes a esquecer.'], ['Leitura', 'Um texto curto. Travou, clica.', 'Vai anotar o que você entendeu e onde precisou de ajuda.'], ['Jogo', 'Serve um café em inglês.', 'Escolheu uma missão do tamanho do dia em que você está.'], ['Pausa', 'Cinco minutos. Respira.', 'Parou você no meio do treino, de propósito.'], ['Escrita', 'Alguém te chamou. Responde.', 'Escolheu o jeito de treinar que mais funciona com você.']].entries()) {
    show(title, text); algo('why', why); parts[i].className = 'run'; await new Promise(ok => setTimeout(ok, 1500))
    if (me !== round) return
    parts[i].className = 'done'
  }
  show('Acabou por hoje', 'Amanhã tem outro pronto.'); algo('why', 'Já usou suas respostas de hoje para montar o de amanhã.')
}
$('go').addEventListener('click', today)
$('read').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return
  $('read').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b))
  const word = document.createElement('b'); word.lang = 'en'; word.textContent = b.textContent
  $('mean').replaceChildren(word, `  ${b.dataset.pt}`)
  algo('heard', `“${b.textContent}” foi com ajuda, então ainda não conta como aprendido. Volta nos próximos dias.`)
})

// ---------- A viagem ----------
const trip = $('trip'), track = $('track'), pen = $('pen'), ink = $('ink'), nib = $('nib'), wiper = $('wiper')
const wide = matchMedia('(min-width: 1000px) and (min-height: 680px) and (prefers-reduced-motion: no-preference)')
const n = x => x.toFixed(1)
/** Curva suave que passa por todos os pontos. */
const smooth = ps => ps.reduce((d, p, i) => {
  if (!i) return `M${n(p[0])} ${n(p[1])}`
  const a = ps[i - 2] ?? ps[i - 1], b = ps[i - 1], c = ps[i + 1] ?? p
  return `${d}C${n(b[0] + (p[0] - a[0]) / 6)} ${n(b[1] + (p[1] - a[1]) / 6)} ${n(p[0] - (c[0] - b[0]) / 6)} ${n(p[1] - (c[1] - b[1]) / 6)} ${n(p[0])} ${n(p[1])}`
}, '')

// O nó: sempre o mesmo rabisco, com saída pela direita.
let seed = 7
const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
const tangle = Array.from({ length: 78 }, () => { const a = rand() * Math.PI * 2, r = 0.45 + 0.55 * Math.sqrt(rand()); return [420 + Math.cos(a) * 330 * r, 310 + Math.sin(a) * 250 * r] })
const knot = $('knot').firstElementChild
knot.setAttribute('d', smooth([...tangle, [640, 330], [770, 300], [880, 330]]))
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const long = knot.getTotalLength()
  knot.animate([{ strokeDasharray: `${long} ${long}`, strokeDashoffset: long }, { strokeDasharray: `${long} ${long}`, strokeDashoffset: 0 }], { duration: 2200, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' })
}

// Quantos pixels a cena anda para cada pixel de rolagem.
const FAST = 1.4
let reach = [], total = 0, far = 0, hold = 0
function lay() {
  document.body.classList.toggle('side', wide.matches)
  if (!wide.matches) { trip.style.height = ''; track.style.transform = ''; wiper.setAttribute('width', 580); return }
  const w = innerWidth, h = track.offsetHeight
  far = track.scrollWidth - document.documentElement.clientWidth
  hold = h * 0.45
  trip.style.height = `${(far + hold) / FAST + h}px`
  // A linha sai da ponta do nó e segue os pontos de cada cena.
  const k = $('knot').getBoundingClientRect(), t = track.getBoundingClientRect()
  const points = [[k.left - t.left + k.width * 880 / 900, k.top - t.top + k.height * 330 / 620]]
  for (const s of track.querySelectorAll('.scene')) {
    for (const p of s.dataset.line.split(' ')) { const [x, y] = p.split(',').map(Number); const at = s.offsetLeft + x * s.offsetWidth; if (at > points.at(-1)[0] + 40) points.push([at, y * h]) }
  }
  ink.setAttribute('d', smooth(points))
  total = ink.getTotalLength()
  let best = 0
  reach = Array.from({ length: 801 }, (_, i) => (best = Math.max(best, ink.getPointAtLength(total * i / 800).x)))
  ink.style.strokeDasharray = `${total} ${total}`
  move()
}
function move() {
  if (!wide.matches) return
  const y = Math.min(Math.max(scrollY - trip.offsetTop, 0) * FAST, far + hold), x = Math.min(y, far)
  track.style.transform = `translate3d(${-x}px,0,0)`
  // A ponta da caneta anda um pouco à frente do meio da tela.
  const start = reach[0], goal = start + (reach.at(-1) - start) * Math.min(1, x / (far * 0.93))
  let lo = 0, hi = 800
  while (lo < hi) { const m = (lo + hi) >> 1; if (reach[m] < goal) lo = m + 1; else hi = m }
  const before = reach[lo - 1] ?? start, part = lo ? (lo - 1 + (goal - before) / Math.max(1e-6, reach[lo] - before)) / 800 : 0
  const at = total * part, p = ink.getPointAtLength(at)
  ink.style.strokeDashoffset = total - at
  nib.setAttribute('cx', p.x); nib.setAttribute('cy', p.y)
  const written = Math.min(1, Math.max(0, (y - far * 0.93) / (far * 0.07 + hold * 0.7)))
  nib.style.opacity = written > 0 || part === 0 ? 0 : 1
  wiper.setAttribute('width', 580 * written)
}
wide.addEventListener('change', lay)
addEventListener('resize', lay)
addEventListener('scroll', move, { passive: true })
document.fonts.ready.then(lay)
lay()
// Quem anda com Tab chega às cenas que ainda estão fora da tela.
track.addEventListener('focusin', e => {
  if (!wide.matches) return
  move()   // o evento de rolagem chega depois do foco
  const r = e.target.getBoundingClientRect()
  if (r.left < 0 || r.right > innerWidth) scrollTo({ top: trip.offsetTop + Math.min(far, (scrollY - trip.offsetTop) * FAST + r.left - innerWidth * 0.3) / FAST, behavior: 'instant' })
})

// ---------- A máquina: uma frase com erro passa pelas seis peças, e a câmera vai junto ----------
{
  const section = $('motor'), stage = $('stage'), world = $('world'), nodes = [...world.querySelectorAll('.node')], beats = [...stage.querySelectorAll('.beat')], tally = world.querySelector('.count')
  const wire = $('wire'), run = $('run'), spark = $('spark')
  const clamp = x => Math.min(1, Math.max(0, x)), ease = x => { x = clamp(x); return x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2 }
  let W = 0, H = 0, big = true, views = [], hubs = [], reach = [0]
  function lay() {
    W = stage.clientWidth; H = stage.clientHeight; big = W >= 1000
    const u = big ? Math.min(W * 0.54 / 560, H * 0.64 / 430) : Math.min((W - 40) / 560, H * 0.4 / 430), w = 560 * u, h = 430 * u
    // O circuito anda em volta: três por dois na tela larga, dois por três no celular.
    const spots = big ? [[0, 0], [1, 0], [2, 0], [2, 1], [1, 1], [0, 1]] : [[0, 0], [1, 0], [1, 1], [1, 2], [0, 2], [0, 1]], stepX = (big ? 700 : 640) * u, stepY = (big ? 540 : 490) * u
    world.style.setProperty('--u', u)
    hubs = spots.map(([x, y]) => [x * stepX + w / 2, y * stepY + h / 2])
    nodes.forEach((n, i) => { n.style.left = `${hubs[i][0] - w / 2}px`; n.style.top = `${hubs[i][1] - h / 2}px` })
    const loop = [...hubs, hubs[0]]; reach = [0]
    for (let i = 1; i < loop.length; i++) reach.push(reach[i - 1] + Math.hypot(loop[i][0] - loop[i - 1][0], loop[i][1] - loop[i - 1][1]))
    for (const p of [wire, run]) p.setAttribute('d', `M${loop.map(p => p.join(' ')).join('L')}`)
    run.style.strokeDasharray = `${reach.at(-1)} ${reach.at(-1)}`
    const wide = Math.max(...hubs.map(p => p[0])) + w / 2, tall = Math.max(...hubs.map(p => p[1])) + h / 2
    tally.style.left = `${wide / 2}px`; tally.style.top = `${big ? tall / 2 : -90 * u}px`; stage.style.setProperty('--nh', `${h}px`); stage.style.setProperty('--edge', `${W * 0.95 - 700 * u}px`)
    // Cada parada: o ponto do mundo que fica no meio, o tamanho e o lugar na tela.
    const near = hubs.map(([x, y]) => ({ x, y, s: 1, cx: big ? W * 0.95 - w / 2 : W / 2, cy: big ? H * 0.53 : 84 + h / 2 }))
    const top = big ? Math.max(236, H * 0.3) : 84, foot = big ? H * 0.95 : H * (H < 700 ? 0.6 : 0.72), s = Math.min(W * 0.92 / wide, (foot - top) / tall)
    views = [...near, { x: wide / 2, y: tall / 2, s, cx: W / 2, cy: (top + foot) / 2 + (big ? 0 : 24) }]
  }
  let was = -1, since = 0
  function draw(now) {
    const r = section.getBoundingClientRect(), last = views.length - 1, p = clamp(-r.top / (r.height - H)) * (last + 0.7), i = Math.min(last, Math.floor(p))
    let t = i === last ? 0 : ease((p - i - 0.52) / 0.48); if (calm) t = t < 0.5 ? 0 : 1
    const show = t < (i === last - 1 ? 0.9 : 0.5) ? i : i + 1
    if (show !== was) {
      was = show; since = now
      beats.forEach((b, k) => b.classList.toggle('on', k === show)); nodes.forEach((n, k) => { n.classList.toggle('on', k <= show); n.classList.toggle('here', k === show) })
      tally.classList.toggle('on', show === last); world.classList.toggle('far', show === last)
    }
    $('how').classList.toggle('on', show >= 2 && show <= 5 && !(i === last - 1 && t > 0))
    const a = views[i], b = views[Math.min(last, i + 1)], mix = k => a[k] + (b[k] - a[k]) * t, s = mix('s') * (1 - 0.22 * Math.sin(t * Math.PI) * (i < last - 1))
    world.style.transform = `translate(${mix('cx') - mix('x') * s}px,${mix('cy') - mix('y') * s}px) scale(${s})`
    // No fim, a volta se repete sozinha e os dias correm.
    const free = show === last && !calm ? (now - since) / 1000 : 0, turn = free ? (free * 0.42) % 1 : 0
    const along = i === last || free ? reach.at(-1) * turn : reach[i] + (reach[i + 1] - reach[i]) * t
    run.style.strokeDashoffset = show === last ? 0 : reach.at(-1) - along
    let k = 1; while (k < reach.length - 1 && reach[k] < along) k++
    const q = (along - reach[k - 1]) / (reach[k] - reach[k - 1]), m = hubs[k - 1], n = hubs[k % hubs.length]
    spark.setAttribute('cx', m[0] + (n[0] - m[0]) * q); spark.setAttribute('cy', m[1] + (n[1] - m[1]) * q); spark.setAttribute('r', 11 / Math.max(0.6, s))
    if (show === last) { $('count').textContent = calm ? 90 : Math.min(90, 1 + Math.floor(free * 14)); nodes.forEach((n, x) => n.classList.toggle('here', !!free && x === (k - (q < 0.5 ? 1 : 0)) % hubs.length)) }
  }
  let live = false, frame = 0
  const tick = now => { draw(now); frame = live ? requestAnimationFrame(tick) : 0 }
  new IntersectionObserver(es => { live = es.at(-1).isIntersecting; if (live && !frame) frame = requestAnimationFrame(tick) }).observe(section)
  addEventListener('resize', lay); document.fonts.ready.then(lay); lay()
}
