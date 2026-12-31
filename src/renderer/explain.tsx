import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { Example, Explanation, Seen, SpokenPart } from '../shared/api.ts'
import type { Drawing, Frame, Place, Token } from '../domain/explain.ts'
import { Button, Speak } from './ui.tsx'

// Quadros empilhados na mesma célula, cada um com o layout do navegador: quebra de linha, zoom e janela não têm conta própria.
// Só posição, recorte e opacidade se movem, e o último quadro parado é a versão completa.
/** Uma troca: o que fica desliza enquanto a forma nova entra no lugar da antiga. */
const MOVE = 380
/** `slow`: há também o pedido em português para ler. */
const HOLD = { slow: 1500, max: 1000, min: 480 }
/** Tudo termina em cerca de cinco segundos: cena com mais quadros para menos em cada um. */
const TOTAL = 5000

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const plain = (f: Frame) => f.map((t) => t.parts.map((p) => p.text).join('')).join(' ').replace(/_+/g, '…')
const isHot = (t: Token) => t.parts.some((p) => p.mark || p.text.includes('_'))

export const Note = ({ parts }: { parts: SpokenPart[] }) => <>{parts.map((p, i) => (p.en ? <b key={i} lang="en-US">{p.text}</b> : p.text))}</>

function Words({ frame }: { frame: Frame }) {
  return <>{frame.map((t, i) => (
    <span key={i}>{i > 0 && ' '}<span className={isHot(t) ? 'w hot' : 'w'} data-id={t.id}>
      {t.parts.map((p, k) => <span key={k} className={p.text.includes('_') ? 'blank' : p.mark ?? undefined} data-in={p.enters || undefined} data-out={p.leaves || undefined}>{p.text.replace(/_+/, '')}</span>)}
    </span></span>
  ))}</>
}

type Piece = { el: Element; fresh: boolean; key: string; rect: DOMRect }
/** As partes do quadro em ordem. `fresh`: só existe neste quadro; a chave dela é a da última parte que fica. Também devolve onde está cada letra que fica. */
function read(frame: Element, ids: string[], gone: 'in' | 'out', moved: string[]) {
  const pieces: Piece[] = [], chars = new Map<string, { at: DOMRect; color: string }>()
  let anchor = ''
  for (const w of frame.querySelectorAll<HTMLElement>('.w')) {
    if (moved.includes(w.dataset.id!)) continue
    let n = 0
    for (const el of w.children) {
      const text = el.firstChild, rect = el.getBoundingClientRect()
      if (!text || !ids.includes(w.dataset.id!) || (el as HTMLElement).dataset[gone]) { pieces.push({ el, fresh: true, key: anchor, rect }); continue }
      pieces.push({ el, fresh: false, key: `${w.dataset.id}:${n}`, rect })
      const { color } = getComputedStyle(el)
      for (let i = 0; i < text.textContent!.length; i++) { const r = document.createRange(); r.setStart(text, i); r.setEnd(text, i + 1); chars.set(`${w.dataset.id}:${n++}`, { at: r.getBoundingClientRect(), color }) }
      anchor = `${w.dataset.id}:${n - 1}`
    }
  }
  const box = frame.getBoundingClientRect()
  /** O espaço que as partes novas (ou antigas) ocupam depois de uma parte que fica. */
  const slot = (key: string) => {
    const own = pieces.filter((p) => p.fresh && p.key === key), a = chars.get(key)?.at, first = own[0]?.rect, line = first ?? a
    const left = a && line && Math.abs(a.top - line.top) < a.height / 2 ? a.right : first?.left ?? box.left
    return { own, left, top: line?.top ?? box.top, width: own.length ? own.at(-1)!.rect.right - left : 0, split: own.some((p) => Math.abs(p.rect.top - first!.top) > p.rect.height / 2) }
  }
  return { pieces, chars, slot, keys: pieces.filter((p) => p.fresh).map((p) => p.key) }
}
/**
 * De um quadro para o outro. O que fica desliza. O que muda gira dentro do próprio espaço, a antiga sobe e a nova entra por baixo;
 * o espaço abre ou fecha junto com o resto da linha. A frase nunca aparece com um buraco nem com duas palavras no mesmo lugar.
 */
function turn(from: Element, to: Element): Animation[] {
  const all: Animation[] = [], ids = (f: Element) => [...f.querySelectorAll<HTMLElement>('.w')].map((w) => w.dataset.id!), was = ids(from), is = ids(to)
  const moved = is.filter((w) => was.includes(w) && was.some((o) => is.includes(o) && (was.indexOf(o) - was.indexOf(w)) * (is.indexOf(o) - is.indexOf(w)) < 0))
  const old = read(from, is, 'out', moved), now = read(to, was, 'in', moved)
  const line = parseFloat(getComputedStyle(to).lineHeight) * 1.25 // o sublinhado sai junto com a palavra
  const go = (el: Element, frames: Keyframe[], more: KeyframeAnimationOptions = {}) => all.push(el.animate(frames, { duration: MOVE, fill: 'both', easing: 'cubic-bezier(0.3, 0, 0.2, 1)', ...more }))
  const fade = (el: Element, back: boolean) => go(el, back ? [{ offset: 0, opacity: 0 }] : [{ opacity: 1 }, { offset: 0.5, opacity: 0 }, { opacity: 0 }])
  for (const key of new Set([...old.keys, ...now.keys])) {
    const a = old.slot(key), b = now.slot(key), roll = a.own.length && b.own.length, lines = a.split || b.split
    for (const [s, back] of [[a, false], [b, true]] as const) for (const { el, rect } of s.own) {
      // Espaço que cruza linhas não tem uma borda só: a troca é por opacidade.
      if (lines || Math.abs(a.top - b.top) > rect.height / 2) { fade(el, back); continue }
      const pose = (space: typeof a, y: number): Keyframe => ({ transform: `translate(${space.left - s.left}px, ${y}px)`, clipPath: `inset(${-y - 2}px ${rect.right - s.left - space.width}px ${y - 2}px -9px)` })
      go(el, [pose(a, roll && back ? line : 0), pose(b, roll && !back ? -line : 0)])
    }
  }
  // Palavras que trocam de lugar vão inteiras, e a que vai para a frente passa por cima: não se atravessam.
  for (const id of moved) {
    const [a, b] = [from, to].map((f) => f.querySelector(`[data-id="${id}"]`)!) as [Element, Element], x = a.getBoundingClientRect(), y = b.getBoundingClientRect(), dx = x.left - y.left, dy = x.top - y.top
    go(a, [{ opacity: 0 }, { opacity: 0 }])
    go(b, [{ offset: 0, transform: `translate(${dx}px, ${dy}px)` }])
    if (dx > 0) {
      const up = `translateY(${-y.height * 0.8}px)`
      go(b, [{ transform: 'none' }, { offset: 0.1, transform: up }, { offset: 0.92, transform: up }, { transform: 'none' }], { composite: 'add' })
    }
  }
  for (const { el, key, rect } of now.pieces.filter((p) => !p.fresh)) {
    const a = old.chars.get(key)
    if (!a) continue
    const dx = a.at.left - rect.left, dy = a.at.top - rect.top
    // Palavra que muda de linha não atravessa a frase: some de um lado e aparece do outro.
    if (Math.abs(dy) > rect.height / 2) { fade(el, true); continue }
    go(el, [{ offset: 0, transform: `translate(${dx}px, ${dy}px)`, color: a.color, textDecorationColor: 'transparent' }])
  }
  for (const { el, key, rect } of old.pieces.filter((p) => !p.fresh)) if (Math.abs((now.chars.get(key)?.at.top ?? rect.top) - rect.top) > rect.height / 2) fade(el, false); else go(el, [{ opacity: 0 }, { opacity: 0 }])
  return all
}

/** A frase se transformando. `run` muda: toca de novo. `onDone`: chegou ao fim, sozinha ou porque a pessoa pulou. */
function Scene({ frames, slow, wrong, run, skip, onStep, onDone }: { frames: Frame[]; slow: boolean; wrong: boolean; run: number; skip: boolean; onStep(k: number): void; onDone(): void }) {
  const box = useRef<HTMLDivElement>(null)
  const [quiet] = useState(still)
  const last = frames.length - 1
  useLayoutEffect(() => {
    const el = box.current
    if (!el || quiet || !last) return onDone()
    const layers = [...el.children], show = (...on: number[]) => layers.forEach((l, i) => l.toggleAttribute('data-on', on.includes(i)))
    if (skip) { show(last); return onDone() }
    let timer = 0, moving: Animation[] = []
    const hold = Math.max(HOLD.min, Math.min(slow ? HOLD.slow : HOLD.max, (TOTAL - last * MOVE) / frames.length))
    const step = (k: number) => {
      // Palavras que não participam recuam enquanto a mudança acontece.
      el.classList.toggle('dimmed', frames[k]!.some(isHot))
      show(k - 1, k)
      onStep(k)
      moving = turn(layers[k - 1]!, layers[k]!)
      timer = window.setTimeout(() => {
        moving.forEach((a) => a.cancel())
        show(k)
        timer = window.setTimeout(() => { if (k < last) return step(k + 1); el.classList.remove('dimmed'); onDone() }, hold)
      }, MOVE)
    }
    show(0)
    onStep(0)
    el.classList.toggle('dimmed', slow)
    // A frase com erro já foi lida na resposta: fica só o bastante para se reconhecer.
    timer = window.setTimeout(() => step(1), wrong ? HOLD.min : hold)
    return () => { clearTimeout(timer); moving.forEach((a) => a.cancel()); el.classList.remove('dimmed') }
  }, [frames, run, skip])
  // Sem movimento, o começo e o fim ficam à vista. A frase com erro não: ela já está na resposta.
  if (quiet) return (
    <div className="frames quiet" aria-hidden="true">{frames.map((f, i) => (i === last || !i && !wrong) && <p key={i} className={i === last ? '' : 'was'} lang="en-US"><Words frame={f} /></p>)}</div>
  )
  return <div className="frames" ref={box} aria-hidden="true">{frames.map((f, i) => <p key={i} lang="en-US" data-on={i === (last ? 0 : last) || undefined}><Words frame={f} /></p>)}</div>
}

/** A cena com o botão que pula ou repete. */
export function Player({ frames, asks, wrong = false, draw, onReplay, onSkip, onPlaying, tools, children }: { frames: Frame[]; asks?: string[] | undefined; /** O primeiro quadro é a frase com erro. */ wrong?: boolean; draw?: Drawing | null | undefined; onReplay?(): void; onSkip?(): void; onPlaying?(on: boolean): void; tools?: ReactNode; children?(done: boolean): ReactNode }) {
  const [run, setRun] = useState(0)
  const [skip, setSkip] = useState(false)
  const [done, setDone] = useState(frames.length < 2)
  const [step, setStep] = useState(0)
  const end = () => { setDone(true); onPlaying?.(false) }
  const moves = frames.length > 1 && !still()
  useEffect(() => { onPlaying?.(moves) }, [])
  return (
    <>
      <p className="sr">{frames.length > 1 && !asks && <>{wrong ? 'Frase com erro: ' : 'Antes: '}<span lang="en-US">{plain(frames[0]!)}</span> {wrong ? 'Frase certa: ' : 'Depois: '}</>}<span lang="en-US">{plain(frames.at(-1)!)}</span></p>
      <Scene frames={frames} slow={!!asks} wrong={wrong} run={run} skip={skip} onStep={setStep} onDone={end} />
      {draw && <Draw of={draw} there={done || step === frames.length - 1} />}
      {asks && !done && <p className="wish" key={step} aria-hidden="true">{asks[step]}</p>}
      {children?.(done)}
      {(moves || tools) && <div className="again">
        {moves && (done ? <Button onClick={() => { setSkip(false); setDone(false); setRun(run + 1); onPlaying?.(true); onReplay?.() }}>Rever</Button> : <Button onClick={() => { setSkip(true); onSkip?.() }}>Pular animação</Button>)}
        {tools}
      </div>}
    </>
  )
}

/** `asked`: a parte do pedido vem antes do trecho que a cumpre. */
const Lines = ({ of, asked = false }: { of: Example[]; asked?: boolean }) => (
  <ul className={asked ? 'lines paired' : 'lines'}>{of.map((l) => <li key={l.pt}>{asked && <span className="pt">{l.pt}</span>}<span lang="en-US"><Words frame={l.en} /></span> {!asked && <span className="pt">{l.pt}</span>}</li>)}</ul>
)

/** De onde o ponto sai, onde ele para e o objeto que explica o lugar. */
const PLACE: Record<Place, [start: string, end: string, object: string]> = {
  in: ['31px, 12px', '31px, 74px', 'M1 36V84H61V36'],
  on: ['51px, 10px', '51px, 38px', 'M1 48H101M13 48V88M89 48V88'],
  wall: ['17px, 42px', '81px, 42px', 'M91 6V88M1 88H91'],
  at: ['13px, 48px', '101px, 48px', 'M1 48H83M119 48H161M119 48a18 18 0 1 0 -36 0a18 18 0 1 0 36 0'],
  under: ['10px, 79px', '90px, 79px', 'M40 48H140M52 48V88M128 48V88'],
  between: ['61px, 12px', '61px, 74px', 'M1 40h40v44H1zM81 40h40v44h-40z'],
  behind: ['10px, 36px', '86px, 36px', 'M56 40h60v44H56z'],
  'next to': ['127px, 74px', '62px, 74px', 'M1 40h50v44H1z'],
}
/** Lugar: um ponto que vai até onde a preposição diz. Tempo: uma linha, com o trecho em azul. `there`: a palavra já entrou na frase. */
function Draw({ of: d, there }: { of: Drawing; there: boolean }) {
  if (typeof d !== 'string') return (
    <svg className="draw" viewBox="0 0 320 44" aria-hidden="true">
      <path d="M8 14H312" />
      {d.span && <path className="on" pathLength="1" strokeDashoffset={there ? 0 : 1.1} d={`M${8 + d.span[0] * 304} 14H${8 + d.span[1] * 304}`} />}
      {d.marks.map(([at, label]) => <g key={label}><path d={`M${8 + at * 304} 9v10`} /><text x={8 + at * 304} y="38" textAnchor={at < 0.15 ? 'start' : at > 0.85 ? 'end' : 'middle'}>{label}</text></g>)}
    </svg>
  )
  const [start, end, object] = PLACE[d]
  return (
    <svg className="draw place" viewBox="0 0 200 96" aria-hidden="true">
      <circle className="on" r="9" style={{ transform: `translate(${there ? end : start})` }} />
      <path className={d === 'behind' ? 'front' : ''} d={object} />
    </svg>
  )
}

/** Guarda o que a pessoa viu de cada explicação, para mandar junto com o próximo passo. */
export function useSeen() {
  const all = useRef(new Map<string, Seen & { since: number }>())
  return {
    /** Na tela a partir de agora; devolve como parar de contar. */
    open: (concept: string | null) => {
      if (!concept) return
      const s = all.current.get(concept) ?? { concept, ms: 0, replays: 0, more: false, asked: false, cut: false, since: 0 }
      all.current.set(concept, s)
      s.since = performance.now()
      return () => { s.ms += performance.now() - s.since; s.since = 0 }
    },
    note: (concept: string | null, change: (s: Seen) => void) => { const s = concept && all.current.get(concept); if (s) change(s) },
    take: (): Seen[] => [...all.current.values()].map(({ since, ...s }) => ({ ...s, ms: Math.round(s.ms + (since && performance.now() - since)) })),
  }
}
export type SeenLog = ReturnType<typeof useSeen>

/** `onLost`: a segunda explicação também não bastou. */
export function Explain({ of: e, log, onLost, speak = false }: { of: Explanation; log: SeenLog; onLost?: (() => void) | undefined; speak?: boolean }) {
  const [open, setOpen] = useState(e.level > 0)
  const [other, setOther] = useState(false)
  const cut = useRef(false)
  useLayoutEffect(() => { if (open) return log.open(e.concept) }, [open])
  if (!open) return <Button onClick={() => setOpen(true)}>Ver explicação</Button>
  const now = other && e.more ? e.more : e, asks = other ? undefined : e.asks
  // A cena já liga cada parte ao trecho; parada ou só ouvida, a ligação fica escrita.
  const listed = !!asks && now.frames.length > 0 && !still()
  const lost = () => {
    log.note(e.concept, (s) => { if (other || !e.more) s.asked = true; else s.more = true })
    if (other || !e.more) onLost?.()
    else setOther(true)
  }
  const tools = (speak || onLost) && <>{speak && <Speak text={e.after} />}{onLost && <Button onClick={lost}>Ainda não entendi</Button>}</>
  const rest = (done: boolean) => (
    <div className={`why-note ${done ? '' : 'later-on'}`}>
      {now.draw && !now.frames.length && <Draw of={now.draw} there />}
      {now.lines.length > 0 && <div className={listed ? 'sr' : ''}><Lines of={now.lines} asked={!!asks} /></div>}
      {now.note.length > 0 && <p><Note parts={now.note} /></p>}
    </div>
  )
  return (
    <div className="explain" role="group" aria-label="Explicação">
      {now.frames.length > 0 ? (
        <Player key={String(other)} frames={asks && !listed ? now.frames.slice(-1) : now.frames} asks={asks} wrong={!other && !!e.before} draw={now.draw} onReplay={() => log.note(e.concept, (s) => { s.replays++ })} onSkip={() => { cut.current = true }} tools={tools} onPlaying={(on) => log.note(e.concept, (s) => { s.cut = on || cut.current })}>{rest}</Player>
      ) : <>{rest(true)}{tools && <div className="again">{tools}</div>}</>}
    </div>
  )
}
