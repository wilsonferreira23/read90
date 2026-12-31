import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, FormEvent, ReactNode } from 'react'
import { checkTray, ITEMS } from '../../content/games/cafe.ts'
import type { Item, Order, PersonId } from '../../content/games/cafe.ts'
import { type Case, PEOPLE, wrongPick } from '../../content/games/detective.ts'
import { after, type House, type Mission, type Noun, type Place, type Room, solved, tell, type Thing } from '../../content/games/robot.ts'
import type { PublicGame } from '../../shared/api.ts'
import { useKept } from '../client.ts'
import type { Failure } from '../client.ts'
import { Button, ErrorNote, Speak, Title } from '../ui.tsx'
import type { Send } from './Session.tsx'

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
type Round = { won: boolean; onWin(): void; onMiss(): void; actions: ReactNode }

/** Os três jogos: as regras rodam aqui, e só o resultado vai para o treino. */
export function Game({ game, busy, error, send }: { game: PublicGame; busy: boolean; error: Failure | null; send: Send }) {
  const [{ at, ...was }, setAt] = useKept('jogo', game.gameId, { at: 0, wins: 0, misses: 0 })
  const [won, setWon] = useState(false)
  const misses = useRef(was.misses), wins = useRef(was.wins)
  const total = game.kind === 'robot' ? game.missions.length : game.kind === 'cafe' ? game.orders.length : game.cases.length
  const end = (skipped: boolean) => void send('endGame', { gameId: game.gameId, solved: wins.current, misses: Math.min(1000, misses.current), skipped })
  const next = () => { if (at + 1 < total) { setAt({ at: at + 1, wins: wins.current, misses: misses.current }); setWon(false) } else end(false) }
  const main = useRef<HTMLDivElement>(null)
  useEffect(() => { if (won) main.current?.querySelector<HTMLElement>('.btn.primary')?.focus() }, [won])
  const round: Round = {
    won, onWin: () => { wins.current++; setWon(true) }, onMiss: () => { misses.current++ },
    actions: won ? <Button kind="primary" disabled={busy} onClick={next}>Continuar</Button> : <Button disabled={busy} onClick={() => end(true)}>Pular o jogo</Button>,
  }
  return (
    <section className="column step game" ref={main}>
      <div className="round"><Title>{game.kind === 'robot' ? 'O robô' : game.kind === 'cafe' ? 'Monte o pedido no balcão' : 'Clique na pessoa certa'}</Title><p className="count">{at + 1} de {total}</p></div>
      {game.kind === 'robot' && <Robot key={at} mission={game.missions[at]!} {...round} />}
      {game.kind === 'cafe' && <Counter key={at} order={game.orders[at]!} labels={game.labels} words={game.words} {...round} />}
      {game.kind === 'detective' && <Square key={at} scene={game.cases[at]!} words={game.words} {...round} />}
      <ErrorNote error={error} />
    </section>
  )
}

// ---------- Cena ----------
type Sheet = 'objetos' | 'pessoas' | 'comidas'
const CELL: Record<Sheet, number> = { objetos: 224, pessoas: 224, comidas: 256 }, ROWS: Record<Sheet, number> = { objetos: 4, pessoas: 3, comidas: 3 }
const SIZE = { casa: [1878, 644], cafe: [1672, 600], rua: [1672, 600] } as const
const cut = (sheet: Sheet, n: number): CSSProperties => ({ backgroundPosition: `${(n % 4) / 3 * 100}% ${Math.floor(n / 4) / (ROWS[sheet] - 1) * 100}%` })

function Scene({ place, label, children }: { place: keyof typeof SIZE; label?: string; children: ReactNode }) {
  const [w, h] = SIZE[place]
  return <div className={`scene ${place}`} role={label ? 'img' : undefined} aria-label={label} style={{ aspectRatio: `${w} / ${h}` }}>{children}</div>
}
/** x é o centro e y é o pé, em pontos do desenho da cena. */
const spot = (place: keyof typeof SIZE, sheet: Sheet, x: number, y: number, scale: number): CSSProperties => {
  const [w, h] = SIZE[place], width = CELL[sheet] * scale
  return { left: `${(x - width / 2) / w * 100}%`, bottom: `${(h - y) / h * 100}%`, width: `${width / w * 100}%` }
}
const Sprite = ({ place, sheet, n, x, y, scale, className = '' }: { place: keyof typeof SIZE; sheet: Sheet; n: number; x: number; y: number; scale: number; className?: string }) =>
  <i className={`sprite ${sheet} ${className}`} style={{ ...spot(place, sheet, x, y, scale), ...cut(sheet, n) }} />

/** Só as palavras que estão no texto desta rodada; sem texto, todas. */
const Hints = ({ words: all, text }: { words: string[]; text?: string }) => {
  const words = all.filter(w => !text || text.toLowerCase().includes(w.split(' = ')[0]!.toLowerCase()))
  return words.length > 0 && <ul className="glosses">{words.map(w => { const [en, pt] = w.split(' = '); return <li key={w}><b lang="en-US">{en}</b> {pt}</li> })}</ul>
}
const PERSON = PEOPLE.map(p => p.id)
const personAt = (id: PersonId) => PERSON.indexOf(id)

// ---------- O robô ----------
const THING: Record<Thing, { n: number; scale: number }> = { key: { n: 12, scale: 0.55 }, cup: { n: 13, scale: 0.5 }, book: { n: 14, scale: 0.5 }, cat: { n: 15, scale: 0.55 } }
const STAND: Record<Room, number> = { bedroom: 440, kitchen: 850, 'living room': 1570 }
const FLOOR: Record<Room, number> = { bedroom: 300, kitchen: 690, 'living room': 1700 }
const SPOT = { bed: [270, 412, 200], counter: [715, 384, 760], sofa: [1690, 436, 1690], chest: [1440, 420, 1440] } as const

function House({ house: h, puzzled }: { house: House; puzzled: boolean }) {
  const things = Object.entries(h.things) as [Thing, Place][]
  const put = (id: Thing, p: Place, i: number): { x: number; y: number; className: string } | null => {
    if (p === 'hand') return { x: STAND[h.robot] + 66, y: 520, className: '' }
    if ('floor' in p) return { x: FLOOR[p.floor] + i * 70, y: 612, className: '' }
    const [x, y, low] = SPOT[p.spot]
    if (p.rel === 'under') return { x: low + i * 70, y: 536, className: 'under' }
    if (p.rel === 'in') return h.chest === 'open' ? { x: x - 20 + i * 45, y: 480, className: 'inside' } : null
    return { x: x + i * 80, y: p.spot === 'chest' ? 422 : y, className: '' }
  }
  const same = (i: number) => things.slice(0, i).filter(([, p]) => JSON.stringify(p) === JSON.stringify(things[i]![1])).length
  return (
    <Scene place="casa" label="A casa do robô: quarto, cozinha e sala">
      {(['red door', 'blue door'] as const).map((d, i) => h.doors[d] && <Sprite key={d} place="casa" sheet="objetos" n={4 + i * 2 + (h.doors[d] === 'open' ? 1 : 0)} x={i ? 1127 : 546} y={521} scale={1.07} />)}
      {h.lamp && <Sprite place="casa" sheet="objetos" n={h.lamp === 'on' ? 9 : 8} x={1300} y={522} scale={0.95} />}
      {h.chest && <Sprite place="casa" sheet="objetos" n={h.chest === 'open' ? 11 : 10} x={1440} y={560} scale={0.75} />}
      {things.map(([id, p], i) => { const at = put(id, p, same(i)); return at && <Sprite key={id} place="casa" sheet="objetos" {...THING[id]} {...at} className={`moves ${at.className}`} /> })}
      {h.lamp === 'off' && <i className="dark" />}
      <Sprite place="casa" sheet="objetos" n={puzzled ? 3 : Object.values(h.things).includes('hand') ? 2 : 0} x={STAND[h.robot]} y={606} scale={0.76} className="moves" />
    </Scene>
  )
}

function Robot({ mission: m, won, onWin, onMiss, actions }: Round & { mission: Mission }) {
  const [house, setHouse] = useState(m.start)
  const [text, setText] = useKept('ordem', m.ask, '')
  const [note, setNote] = useState('')
  const [moving, setMoving] = useState(false)
  const [stuck, setStuck] = useState(0)
  const [help, setHelp] = useState(false)
  const said = useRef<Noun[]>([]), field = useRef<HTMLInputElement>(null), here = useRef(true)
  useEffect(() => { here.current = true; return () => { here.current = false } }, [])
  useEffect(() => { if (!moving && !won) field.current?.focus({ preventScroll: true }) }, [moving, won])
  const obey = async (e: FormEvent) => {
    e.preventDefault()
    if (moving || won) return
    const r = tell(house, text, said.current)
    setNote('')
    setMoving(true)
    let h = house
    for (const s of r.steps) {
      h = after(h, s)
      setHouse(h)
      await new Promise(done => setTimeout(done, calm() ? 0 : 650))
      if (!here.current) return
    }
    setMoving(false)
    if (solved(r.house, m.goal)) { setNote('Missão cumprida.'); return onWin() }
    if (r.miss) { onMiss(); setStuck(stuck + 1) } else setText('')
    setNote(r.note ?? 'Feito. Ainda falta alguma coisa.')
  }
  const puzzled = !moving && !won && stuck > 0 && note !== '' && !note.startsWith('Feito')
  return (
    <>
      <House house={house} puzzled={puzzled} />
      <p className="ask" lang={m.lang}>{m.ask}{m.lang === 'en-US' && <> <Speak text={m.ask} /></>}</p>
      {!won && <Hints words={m.words} />}
      <form onSubmit={(e) => void obey(e)}>
        {!won && <label className="field-label" htmlFor="order">Dê uma ou mais ordens ao robô, em inglês. Pode repetir palavras.</label>}
        {!won && <input id="order" className="ruled" ref={field} lang="en-US" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} maxLength={300} value={text} readOnly={moving} onChange={(e) => setText(e.target.value)} />}
        <p className={`said ${won ? 'right' : ''}`} role="status">{note}</p>
        {help && !won && <p className="note" lang="en-US">{m.answer.join(' ')}</p>}
        <div className="actions">
          {!won && <button className="btn primary" type="submit" disabled={moving || !text.trim()}>Enviar</button>}
          {!won && stuck >= 3 && !help && <Button onClick={() => { onMiss(); setHelp(true) }}>Ver uma resposta</Button>}
          {actions}
        </div>
      </form>
    </>
  )
}

// ---------- O café ----------
function Counter({ order, labels, words, won, onWin, onMiss, actions }: Round & { order: Order; labels: boolean; words: string[] }) {
  const [tray, setTray] = useState<Item[]>([])
  const [note, setNote] = useState('')
  const [wrong, setWrong] = useState(0)
  const count = (xs: Item[]) => xs.reduce<Partial<Record<Item, number>>>((n, i) => ({ ...n, [i]: (n[i] ?? 0) + 1 }), {})
  const serve = () => {
    const r = checkTray(order, count(tray))
    if (r.ok) { setNote('Pedido certo.'); return onWin() }
    onMiss()
    setWrong(wrong + 1)
    setNote(r.note)
  }
  const gap = Math.min(120, 1100 / Math.max(1, tray.length))
  return (
    <>
      <Scene place="cafe">
        <Sprite place="cafe" sheet="pessoas" n={personAt(order.person)} x={470} y={548} scale={1.25} className="arrives" />
        <i className="counter" />
        {tray.map((id, i) => (
          <button key={i} type="button" className="sprite comidas" disabled={won} aria-label={`Tirar ${ITEMS.find(x => x.id === id)!.en} do balcão`} style={{ ...spot('cafe', 'comidas', 690 + i * gap, 386, 0.45), ...cut('comidas', ITEMS.findIndex(x => x.id === id)) }}
            onClick={() => { setTray(tray.filter((_, k) => k !== i)); setNote('') }} />
        ))}
      </Scene>
      <p className="ask" lang="en-US">{order.text} <Speak text={order.text} /></p>
      {!won && <Hints words={words} text={order.text} />}
      {!won && (
        <ul className="menu">
          {ITEMS.map((x, n) => (
            <li key={x.id}>
              <button type="button" disabled={order.soldOut.includes(x.id) || tray.length >= 12} aria-label={order.soldOut.includes(x.id) ? `${x.en}, esgotado` : x.en} onClick={() => { setTray([...tray, x.id]); setNote('') }}>
                <i className="sprite comidas" style={cut('comidas', n)} />
                {order.soldOut.includes(x.id) ? <span>esgotado</span> : labels && <span lang="en-US">{x.en}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className={`said ${won ? 'right' : ''}`} role="status">{note}</p>
      <div className="actions">
        {!won && <Button kind="primary" disabled={!tray.length} onClick={serve}>Entregar</Button>}
        {!won && wrong >= 3 && <Button onClick={() => { onMiss(); setTray(Object.entries(order.tray).flatMap(([id, n]) => Array<Item>(n!).fill(id as Item))); setNote('É este o pedido. Compare com a frase.') }}>Ver a resposta</Button>}
        {actions}
      </div>
    </>
  )
}

// ---------- O detetive ----------
function Square({ scene: c, words, won, onWin, onMiss, actions }: Round & { scene: Case; words: string[] }) {
  const [note, setNote] = useState('')
  const [out, setOut] = useState<PersonId[]>([])
  const pick = (id: PersonId) => {
    if (won) return
    if (id === c.answer) { setNote('É essa pessoa.'); return onWin() }
    onMiss()
    setOut([...out, id])
    setNote(wrongPick(c, id))
  }
  const gap = 1672 / c.scene.length
  return (
    <>
      <Scene place="rua">
        {c.scene.map((id, i) => (
          <button key={id} type="button" className={`sprite pessoas ${won && id === c.answer ? 'found' : ''}`} disabled={won || out.includes(id)} aria-label={`Pessoa ${i + 1}, da esquerda para a direita`}
            style={{ ...spot('rua', 'pessoas', gap * (i + 0.5), 578, 0.95), ...cut('pessoas', personAt(id)) }} onClick={() => pick(id)} />
        ))}
      </Scene>
      <p className="ask" lang={c.askLang}>{c.ask}</p>
      <ul className="clues" lang="en-US">{c.clues.map(x => <li key={x}>{x} <Speak text={x} /></li>)}</ul>
      {!won && <Hints words={words} text={`${c.ask} ${c.clues.join(' ')}`} />}
      <p className={`said ${won ? 'right' : ''}`} role="status">{note}</p>
      <div className="actions">{actions}</div>
    </>
  )
}
