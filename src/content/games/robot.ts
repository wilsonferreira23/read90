// O robô: a pessoa escreve uma ordem em inglês e ele faz exatamente o que foi escrito. Tudo local e determinístico.
export type Room = 'bedroom' | 'kitchen' | 'living room'
export const ROOMS: Room[] = ['bedroom', 'kitchen', 'living room']
export type Thing = 'key' | 'cup' | 'book' | 'cat'
export type Spot = 'bed' | 'counter' | 'sofa' | 'chest'
export type Door = 'red door' | 'blue door'
type Rel = 'in' | 'on' | 'under'
export type Place = { spot: Spot; rel: Rel } | { floor: Room } | 'hand'
export type House = {
  robot: Room; things: Partial<Record<Thing, Place>>
  /** Porta que não existe na fase é passagem livre. */
  doors: Partial<Record<Door, 'open' | 'closed' | 'locked'>>
  chest: 'open' | 'closed' | 'locked' | null
  lamp: 'on' | 'off' | null
}
export const SPOT_ROOM: Record<Spot, Room> = { bed: 'bedroom', counter: 'kitchen', sofa: 'living room', chest: 'living room' }
const LAMP_ROOM: Room = 'living room'
/** red: quarto e cozinha; blue: cozinha e sala. */
const DOOR_ROOMS: Record<Door, [Room, Room]> = { 'red door': ['bedroom', 'kitchen'], 'blue door': ['kitchen', 'living room'] }

export type Step =
  | { do: 'walk'; to: Room } | { do: 'open' | 'close'; what: Door | 'chest' } | { do: 'take'; what: Thing } | { do: 'put'; what: Thing; at: Place }
  | { do: 'lamp'; to: 'on' | 'off' }
/** steps: o que ele chegou a fazer; note: por que parou, em português. `miss` separa erro de inglês de plano que não funciona na casa. */
export type Reply = { house: House; steps: Step[]; note: string | null; miss: 'english' | 'plan' | null }

const THINGS: Thing[] = ['key', 'cup', 'book', 'cat'], SPOTS: Spot[] = ['bed', 'counter', 'sofa', 'chest']
const VERBS = ['go', 'open', 'close', 'take', 'get', 'grab', 'pick', 'put', 'place', 'drop', 'turn', 'switch', 'walk', 'move']
const OTHER = ['to', 'the', 'in', 'on', 'under', 'off', 'up', 'from', 'it', 'lamp', 'light', 'door', 'red', 'blue', 'bedroom', 'kitchen', 'living', 'room', 'floor', 'and', 'then', 'please', 'if', 'is', 'first', 'finally', 'into', 'onto', 'down', 'after', 'that', 'coffee', 'green', 'orange', 'gold', 'golden', 'locked', 'closed', 'can', 'could', 'you', 'robot', 'now', 'not', "don't"]
const KNOWN = new Set([...VERBS, ...OTHER, ...THINGS, ...SPOTS])

class Stop extends Error { miss: 'english' | 'plan'; constructor(note: string, miss: 'english' | 'plan') { super(note); this.miss = miss } }
const english = (note: string) => new Stop(note, 'english'), plan = (note: string) => new Stop(note, 'plan')

/** Uma troca, falta ou sobra de letra. */
function near(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1 || a === b) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1)
}
function stranger(w: string): Stop {
  const base = VERBS.find(v => w === v + 's' || w === v + 'es' || w === v + 'ed' || w === v + 'ing' || w === v.replace(/e$/, '') + 'ing' || w === v + v.at(-1) + 'ing')
  if (base || w === 'went' || w === 'took') return english(`Numa ordem, o verbo vem na forma básica: “${base ?? (w === 'went' ? 'go' : 'take')}”.`)
  if (w === 'doors') return english('Uma porta de cada vez: diga a cor.')
  const close = w.length > 2 && [...KNOWN].find(k => k.length > 2 && near(w, k))
  if (close) return english(`Falta pouco em “${w}”. Confira as letras.`)
  return english(`Não entendi “${w}”. Só conheço as coisas desta casa.`)
}

type Order = { verb: string; words: string[] }
type Clause = { when: { what: 'door' | 'chest' | 'lamp'; door?: Door; is: string } | null; orders: Order[] }

const clean = (text: string) => text.toLowerCase().replace(/[’‘]/g, "'").replace(/^(?:hey|hi|hello)?[\s,]*robot[\s,]+/, '').replace(/\b(?:can|could) you (?:please )?/g, '').replace(/\bplease\b/g, ' ').replace(/\binside (?=the )/g, 'in ').replace(/\binside\b/g, 'in the chest').replace(/\bback\b/g, ' ').replace(/\s+/g, ' ').trim()

function orders(text: string): Order[] {
  const out: Order[] = []
  // "then", "and" e vírgula separam ordens quando o que vem depois começa por verbo.
  for (const part of text.split(new RegExp(`(?<!don't|do not)(?:\\s*,\\s*|\\s+)(?:(?:and|then|after that|and then|finally|first)[\\s,]+)*(?=(?:${VERBS.join('|')})\\b)`))) {
    const words = part.replace(/\bdo not\b/g, "don't").replace(/^(?:(?:first|then|and|after that|finally|now)\b[\s,]*)+/, '').replace(/,/g, ' ').split(/\s+/).filter(Boolean)
    if (words.length) out.push({ verb: words[0]!, words: words.slice(1) })
  }
  return out
}

function clauses(text: string): Clause[] {
  const sentences = clean(text).split(/[.!?;\n]+/).map(s => s.trim()).filter(Boolean)
  return sentences.map(s => {
    const lead = /^if (.+?)(?:,\s*|\s+(?=(?:open|close|turn|take|put|go)\b))(.+)$/.exec(s), tail = /^(.+?),? if (.+)$/.exec(s)
    const [cond, rest] = lead ? [lead[1]!, lead[2]!] : tail ? [tail[2]!, tail[1]!] : [null, s]
    if (cond === null) return { when: null, orders: orders(rest) }
    const named = /\b(?:red door|blue door|door|chest|lamp|light)\b/.exec(rest)?.[0]
    const said = cond.replace(/n't\b/, ' not').replace(/^it(?:'s| is)\b/, named && !lead ? `the ${named} is` : '$&')
    const m = /^(?:the )?(red door|blue door|door|chest|lamp|light) (?:is|is still) (not )?(open|closed|locked|on|off)$/.exec(said)
    if (!m) throw english('Depois de “if”, diga como algo está. Por exemplo: “If the lamp is off”.')
    if (!said.startsWith('the ')) throw english(`Falta “the” antes de “${m[1]}”.`)
    const is = m[2] ? ({ open: 'closed', closed: 'open', locked: 'open', on: 'off', off: 'on' })[m[3]!]! : m[3]!
    const what = m[1] === 'chest' ? 'chest' : m[1]!.endsWith('door') ? 'door' : 'lamp'
    return { when: { what, is, ...(m[1] === 'red door' || m[1] === 'blue door' ? { door: m[1] } : {}) }, orders: orders(rest) }
  })
}

export type Noun = { kind: 'thing'; id: Thing } | { kind: 'spot'; id: Spot } | { kind: 'door'; id: Door } | { kind: 'lamp' } | { kind: 'room'; id: Room } | { kind: 'floor'; room?: Room }

/** Lê uma ou mais ordens e devolve a casa depois do que deu para fazer. `said` guarda o que já foi citado na fase, para “it”. */
export function tell(before: House, text: string, said: Noun[] = []): Reply {
  const h: House = structuredClone(before), steps: Step[] = []
  const held = () => THINGS.find(t => h.things[t] === 'hand') ?? null
  const roomOf = (p: Place): Room => p === 'hand' ? h.robot : 'floor' in p ? p.floor : SPOT_ROOM[p.spot]

  /** kinds: o que o verbo aceita; “close it” retoma o baú, não o livro que entrou nele. */
  function noun(words: string[], use: string, kinds: Noun['kind'][]): Noun {
    const w = [...words]
    if (!w.length) throw english(`${use} o quê? Diga a coisa depois do verbo.`)
    if (w[0] === 'it') {
      if (w.length > 1) throw stranger(w[1]!)
      const it = said.findLast(n => kinds.includes(n.kind) && (use === 'Pôr onde' || n.kind !== 'spot' || n.id === 'chest'))
      if (!it) throw english('“It” retoma algo que você já citou. Diga o nome primeiro.')
      return it
    }
    if (w.includes('and')) throw plan('Uma coisa de cada vez.')
    const the = w[0] === 'the'
    if (the) w.shift()
    for (const x of w) if (!KNOWN.has(x)) throw stranger(x)
    const name = w.join(' ').replace(/^(?:gold|golden) key$/, 'key').replace(/^coffee cup$/, 'cup').replace(/^green book$/, 'book').replace(/^orange cat$/, 'cat')
    const found = ((): Noun | null => {
      if ((THINGS as string[]).includes(name)) return { kind: 'thing', id: name as Thing }
      if ((SPOTS as string[]).includes(name)) return { kind: 'spot', id: name as Spot }
      if (name === 'red door' || name === 'blue door') return { kind: 'door', id: name }
      if (name === 'lamp' || name === 'light') return { kind: 'lamp' }
      if ((ROOMS as string[]).includes(name)) return { kind: 'room', id: name as Room }
      if (name === 'floor') return { kind: 'floor' }
      if (name.endsWith(' floor') && (ROOMS as string[]).includes(name.slice(0, -6))) return { kind: 'floor', room: name.slice(0, -6) as Room }
      if (name === 'door') {
        const doors = Object.keys(h.doors) as Door[]
        if (doors.length === 1) return { kind: 'door', id: doors[0]! }
        if (doors.length) throw english('Há duas portas. Diga a cor: “the red door” ou “the blue door”.')
      }
      return null
    })()
    if (!found) throw english(`Não entendi “${words.join(' ')}”.`)
    if (!the) throw english(`Falta “the” antes de “${w.join(' ')}”.`)
    said.push(found)
    return found
  }
  /** O lugar que falta: quem vem de jogos de encaixar peças acha que não pode repetir o nome. */
  function place(words: string[], ask: string, prep: string): string[] {
    const spot = prep === 'to' || (prep.startsWith('in') && !h.chest) ? 'kitchen' : prep.startsWith('in') ? 'chest' : 'bed'
    if (!words.length) throw english(`${ask}? Diga o lugar, mesmo que já tenha escrito: “${prep} the ${spot}”.`)
    return words
  }
  function walk(to: Room): void {
    while (h.robot !== to) {
      const i = ROOMS.indexOf(h.robot), next = ROOMS[i + (ROOMS.indexOf(to) > i ? 1 : -1)]!
      const door = (Object.keys(h.doors) as Door[]).find(d => DOOR_ROOMS[d].includes(h.robot) && DOOR_ROOMS[d].includes(next))
      if (door && h.doors[door] !== 'open') throw plan(`A ${door === 'red door' ? 'porta vermelha' : 'porta azul'} está ${h.doors[door] === 'locked' ? 'trancada' : 'fechada'}.`)
      h.robot = next
      steps.push({ do: 'walk', to: next })
    }
  }
  const besideDoor = (d: Door) => { const [a, b] = DOOR_ROOMS[d]; if (h.robot !== a && h.robot !== b) walk(ROOMS.indexOf(h.robot) < ROOMS.indexOf(a) ? a : b) }
  const missing = (n: string) => plan(`Não há “${n}” nesta casa.`)

  function open(n: Noun): void {
    if (n.kind === 'door') {
      const now = h.doors[n.id]
      if (!now) throw missing(n.id)
      besideDoor(n.id)
      if (now === 'open') throw plan('Essa porta já está aberta.')
      if (now === 'locked' && held() !== 'key') throw plan('Está trancada. Preciso estar com a chave.')
      h.doors[n.id] = 'open'
      steps.push({ do: 'open', what: n.id })
    } else if (n.kind === 'spot' && n.id === 'chest') {
      if (!h.chest) throw missing('chest')
      walk(SPOT_ROOM.chest)
      if (h.chest === 'open') throw plan('O baú já está aberto.')
      if (h.chest === 'locked' && held() !== 'key') throw plan('Está trancado. Preciso estar com a chave.')
      h.chest = 'open'
      steps.push({ do: 'open', what: 'chest' })
    } else throw plan('Isso não abre.')
  }
  function close(n: Noun): void {
    if (n.kind === 'door') {
      if (!h.doors[n.id]) throw missing(n.id)
      besideDoor(n.id)
      if (h.doors[n.id] !== 'open') throw plan('Essa porta já está fechada.')
      h.doors[n.id] = 'closed'
      steps.push({ do: 'close', what: n.id })
    } else if (n.kind === 'spot' && n.id === 'chest') {
      if (!h.chest) throw missing('chest')
      walk(SPOT_ROOM.chest)
      if (h.chest !== 'open') throw plan('O baú já está fechado.')
      h.chest = 'closed'
      steps.push({ do: 'close', what: 'chest' })
    } else throw plan('Isso não fecha.')
  }
  function take(n: Noun, from: { rel: Rel | null; spot: Noun } | null): void {
    if (n.kind !== 'thing') throw plan('Isso é pesado demais para mim.')
    const at = h.things[n.id]
    if (!at) throw missing(n.id)
    if (at === 'hand') throw plan('Já estou com isso na mão.')
    const other = held()
    if (other) throw plan(`Só carrego uma coisa por vez, e já estou com “the ${other}”.`)
    if (from && (from.spot.kind === 'floor' ? !('floor' in at) : !('spot' in at) || from.spot.kind !== 'spot' || at.spot !== from.spot.id)) throw plan('Não está nesse lugar.')
    walk(roomOf(at))
    if ('spot' in at && at.spot === 'chest' && at.rel === 'in' && h.chest !== 'open') throw plan('O baú está fechado.')
    h.things[n.id] = 'hand'
    steps.push({ do: 'take', what: n.id })
  }
  function put(n: Noun, rel: Rel, where: Noun): void {
    if (n.kind !== 'thing') throw plan('Isso é pesado demais para mim.')
    if (!h.things[n.id]) throw missing(n.id)
    if (where.kind === 'room') {
      if (rel !== 'in') throw english('Para o interior de um cômodo, use “in”.')
    } else if (where.kind === 'floor') {
      if (rel !== 'on') throw english('Para o chão, use “on”: “on the floor”.')
    } else if (where.kind === 'spot') {
      if (where.id === 'chest' && !h.chest) throw missing('chest')
      if (rel === 'in' && where.id !== 'chest') throw english(`“In” é dentro. Para a superfície de “the ${where.id}”, use “on”.`)
    } else throw plan('Não dá para pôr nada aí.')
    if (h.things[n.id] !== 'hand') take(n, null)
    const at: Place = where.kind === 'spot' ? { spot: where.id, rel } : { floor: where.kind === 'room' ? where.id : where.kind === 'floor' && where.room || h.robot }
    walk(roomOf(at))
    if ('spot' in at && at.spot === 'chest' && rel === 'in' && h.chest !== 'open') throw plan('O baú está fechado.')
    h.things[n.id] = at
    steps.push({ do: 'put', what: n.id, at })
  }
  function lamp(n: Noun, to: 'on' | 'off'): void {
    if (n.kind !== 'lamp') throw plan('Isso não acende nem apaga.')
    if (!h.lamp) throw missing('lamp')
    walk(LAMP_ROOM)
    if (h.lamp === to) throw plan(`A luz já está ${to === 'on' ? 'acesa' : 'apagada'}.`)
    h.lamp = to
    steps.push({ do: 'lamp', to })
  }

  function obey({ verb, words: w }: Order): void {
    if (verb === "don't" || (verb === 'do' && w[0] === 'not')) return
    if (!VERBS.includes(verb)) {
      if (['i', 'you', 'he', 'she', 'it', 'we', 'they', 'the', 'robot'].includes(verb)) throw english('Uma ordem começa pelo verbo, sem dizer quem: “Open the door”.')
      throw KNOWN.has(verb) ? english('Comece pelo verbo: “go”, “open”, “take”, “put”, “turn on”.') : stranger(verb)
    }
    for (const x of w) if (!KNOWN.has(x)) throw stranger(x)
    if (verb === 'go' || verb === 'walk' || verb === 'move') {
      if (w[0] !== 'to' && w[0] !== 'into') throw english(`Para dizer o destino, use “to”: “${verb} to the kitchen”.`)
      const n = noun(place(w.slice(1), 'Ir para onde', 'to'), 'Ir para', ['door', 'spot', 'lamp', 'thing'])
      const to = n.kind === 'room' ? n.id : n.kind === 'spot' ? SPOT_ROOM[n.id] : n.kind === 'lamp' ? LAMP_ROOM : n.kind === 'thing' && h.things[n.id] ? roomOf(h.things[n.id]!) : null
      if (n.kind === 'door') return besideDoor(n.id)
      if (!to) throw plan('Não sei onde fica isso.')
      if (to === h.robot && n.kind === 'room') throw plan('Já estou aqui.')
      return walk(to)
    }
    if (verb === 'open') return open(noun(w, 'Abrir', ['door', 'spot']))
    if (verb === 'close') return close(noun(w, 'Fechar', ['door', 'spot']))
    if (['take', 'get', 'grab', 'pick'].includes(verb)) {
      let rest = w
      if (verb === 'pick') {
        if (w[0] === 'up') rest = w.slice(1)
        else if (w.at(-1) === 'up') rest = w.slice(0, -1)
        else throw english('O verbo é “pick up”: “pick up the key”.')
      }
      const dest = rest.indexOf('to')
      if (dest >= 0) {
        const what = noun(rest.slice(0, dest), 'Pegar', ['thing']), where = noun(place(rest.slice(dest + 1), 'Levar para onde', 'to'), 'Pôr onde', ['spot'])
        return put(what, where.kind === 'floor' || (where.kind === 'spot' && where.id !== 'chest') ? 'on' : 'in', where)
      }
      const cut = rest.findIndex(x => ['from', 'in', 'on', 'under'].includes(x))
      if (cut < 0) return take(noun(rest, 'Pegar', ['thing']), null)
      const what = noun(rest.slice(0, cut), 'Pegar', ['thing']), rel = rest[cut] === 'from' ? null : rest[cut] as Rel
      const spot = noun(place(rest.slice(cut + (rel === null && rest[cut + 1] === 'under' ? 2 : 1)), 'Pegar de onde', rest[cut]!), 'Pôr onde', ['spot'])
      return take(what, { rel, spot })
    }
    if (verb === 'put' || verb === 'place' || verb === 'drop') {
      const down = w[0] === 'down' ? w.slice(1) : w.at(-1) === 'down' ? w.slice(0, -1) : null
      if (down || (verb === 'drop' && !w.some(x => ['in', 'on', 'under'].includes(x)))) return put(noun(down ?? w, 'Soltar', ['thing']), 'on', { kind: 'floor' })
      const cut = w.findIndex(x => ['in', 'on', 'under', 'into', 'onto', 'to'].includes(x))
      if (cut < 0) throw english('Pôr onde? Use “in”, “on” ou “under” e o lugar.')
      if (w[cut] === 'to') throw english('Com “put”, o lugar vem com “in”, “on” ou “under”, sem “to”.')
      const what = noun(w.slice(0, cut), 'Pôr', ['thing']), where = noun(place(w.slice(cut + 1), 'Pôr onde', w[cut]!), 'Pôr onde', ['spot'])
      return put(what, w[cut]!.replace('to', '') as Rel, where)
    }
    // turn on the lamp, turn the lamp on, turn it on
    const to = w[0] === 'on' || w[0] === 'off' ? w[0] : w.at(-1) === 'on' || w.at(-1) === 'off' ? w.at(-1) as 'on' | 'off' : null
    if (!to) throw english('Para a luz, use “turn on” (acender) ou “turn off” (apagar).')
    const first = w[0] === to
    if (first && w[1] === 'it') throw english(`Com “it”, a partícula vai para o fim: “turn it ${to}”.`)
    return lamp(noun(first ? w.slice(1) : w.slice(0, -1), 'Acender ou apagar', ['lamp']), to)
  }

  try {
    const all = clauses(text)
    if (!all.some(c => c.orders.length)) throw english('Escreva uma ordem em inglês.')
    for (const c of all) {
      if (c.when) {
        const w = c.when, door = w.door ?? (Object.keys(h.doors)[0] as Door | undefined)
        const now = w.what === 'lamp' ? h.lamp : w.what === 'chest' ? h.chest : door ? h.doors[door] ?? null : null
        if (w.what === 'lamp') said.push({ kind: 'lamp' })
        else if (w.what === 'chest') said.push({ kind: 'spot', id: 'chest' })
        else if (door) said.push({ kind: 'door', id: door })
        if (now !== w.is && !(w.is === 'closed' && now === 'locked')) continue
      }
      for (const o of c.orders) obey(o)
    }
    return { house: h, steps, note: steps.length ? null : 'Não precisei fazer nada.', miss: null }
  } catch (e) {
    if (e instanceof Stop) return { house: h, steps, note: e.message, miss: e.miss }
    throw e
  }
}

// ---------- Fases ----------
type Goal = Partial<{ robot: Room; things: Partial<Record<Thing, Place>>; doors: Partial<Record<Door, 'open' | 'closed'>>; chest: 'open' | 'closed'; lamp: 'on' | 'off' }>
export type Mission = {
  id: string
  /** Primeiro dia do curso em que a fase pode aparecer. */
  day: number
  /** O problema: em português no começo, em inglês quando a leitura já dá conta. */
  ask: string; lang: 'pt-BR' | 'en-US'
  /** Verbos à vista, com o sentido. */
  words: string[]
  start: House; goal: Goal
  /** Uma solução, para a dica final e para o teste. */
  answer: string[]
}
const house = (o: Partial<House>): House => ({ robot: 'bedroom', things: {}, doors: {}, chest: null, lamp: null, ...o })
const on = (spot: Spot): Place => ({ spot, rel: 'on' }), inside: Place = { spot: 'chest', rel: 'in' }, under = (spot: Spot): Place => ({ spot, rel: 'under' })
const GO = 'go to = ir para', OPEN = 'open = abrir', CLOSE = 'close = fechar', TAKE = 'take = pegar', PUT = 'put = pôr', ON = 'turn on = acender', OFF = 'turn off = apagar'
const IN = 'in = dentro', TOP = 'on = em cima', UNDER = 'under = embaixo'

export const MISSIONS: Mission[] = [
  { id: 'r01', day: 1, ask: 'O robô está no quarto. Leve-o para a cozinha.', lang: 'pt-BR', words: [GO, 'the kitchen = a cozinha'], start: house({}), goal: { robot: 'kitchen' }, answer: ['Go to the kitchen.'] },
  { id: 'r02', day: 1, ask: 'A porta vermelha está fechada. Leve o robô até a cozinha.', lang: 'pt-BR', words: [OPEN, GO, 'the red door = a porta vermelha'], start: house({ doors: { 'red door': 'closed' } }), goal: { robot: 'kitchen' }, answer: ['Open the red door.', 'Go to the kitchen.'] },
  { id: 'r03', day: 1, ask: 'A sala está escura. Acenda a luz.', lang: 'pt-BR', words: [ON, 'the lamp = a luminária'], start: house({ robot: 'kitchen', lamp: 'off' }), goal: { lamp: 'on' }, answer: ['Turn on the lamp.'] },
  { id: 'r04', day: 2, ask: 'Faça o robô pegar a chave.', lang: 'pt-BR', words: [TAKE, 'the key = a chave'], start: house({ robot: 'living room', things: { key: on('counter') } }), goal: { things: { key: 'hand' } }, answer: ['Take the key.'] },
  { id: 'r05', day: 2, ask: 'O gato quer dormir. Ponha o gato em cima da cama.', lang: 'pt-BR', words: [PUT, TOP, 'the cat = o gato', 'the bed = a cama'], start: house({ robot: 'kitchen', things: { cat: { floor: 'kitchen' } } }), goal: { things: { cat: on('bed') } }, answer: ['Put the cat on the bed.'] },
  { id: 'r06', day: 3, ask: 'Guarde o livro dentro do baú e feche o baú.', lang: 'pt-BR', words: [PUT, IN, OPEN, CLOSE, 'the chest = o baú', 'the book = o livro'], start: house({ things: { book: on('bed') }, chest: 'closed' }), goal: { things: { book: inside }, chest: 'closed' }, answer: ['Open the chest.', 'Put the book in the chest.', 'Close the chest.'] },
  { id: 'r07', day: 4, ask: 'A xícara está no lugar errado. Ponha a xícara em cima do balcão da cozinha.', lang: 'pt-BR', words: [PUT, TOP, OPEN, 'the cup = a xícara', 'the counter = o balcão'], start: house({ robot: 'living room', things: { cup: { floor: 'living room' } }, doors: { 'blue door': 'closed' } }), goal: { things: { cup: on('counter') } }, answer: ['Open the blue door.', 'Put the cup on the counter.'] },
  { id: 'r08', day: 5, ask: 'O gato tem medo da luz. Apague a luz e ponha o gato embaixo do sofá.', lang: 'pt-BR', words: [OFF, PUT, UNDER, 'the sofa = o sofá'], start: house({ things: { cat: on('bed') }, lamp: 'on' }), goal: { lamp: 'off', things: { cat: under('sofa') } }, answer: ['Turn off the lamp.', 'Put the cat under the sofa.'] },
  { id: 'r09', day: 6, ask: 'A porta azul está trancada. Leve o robô até a sala.', lang: 'pt-BR', words: [TAKE, OPEN, GO, 'the living room = a sala'], start: house({ robot: 'kitchen', things: { key: on('bed') }, doors: { 'blue door': 'locked' } }), goal: { robot: 'living room' }, answer: ['Take the key.', 'Open the blue door.', 'Go to the living room.'] },
  { id: 'r10', day: 7, ask: 'The book is on the sofa. I need it on the bed.', lang: 'en-US', words: [PUT, TOP], start: house({ things: { book: on('sofa') } }), goal: { things: { book: on('bed') } }, answer: ['Put the book on the bed.'] },
  { id: 'r11', day: 8, ask: 'The cat is under the bed and it is hungry. The food is on the kitchen floor: put the cat there.', lang: 'en-US', words: [PUT, OPEN, IN], start: house({ robot: 'kitchen', things: { cat: under('bed') }, doors: { 'red door': 'closed' } }), goal: { things: { cat: { floor: 'kitchen' } } }, answer: ['Open the red door.', 'Put the cat in the kitchen.'] },
  { id: 'r12', day: 9, ask: 'The cup is in the chest, and the chest is locked. I want my coffee on the counter.', lang: 'en-US', words: [TAKE, OPEN, PUT, TOP], start: house({ things: { cup: inside, key: under('bed') }, chest: 'locked' }), goal: { things: { cup: on('counter') } }, answer: ['Take the key.', 'Open the chest.', 'Put the key on the floor.', 'Put the cup on the counter.'] },
  { id: 'r13', day: 14, ask: 'Good night! Turn off the light and close the two doors. The robot sleeps in the bedroom.', lang: 'en-US', words: ['and = e', CLOSE, OFF], start: house({ robot: 'living room', doors: { 'red door': 'open', 'blue door': 'open' }, lamp: 'on' }), goal: { robot: 'bedroom', lamp: 'off', doors: { 'red door': 'closed', 'blue door': 'closed' } }, answer: ['Turn off the lamp and go to the kitchen.', 'Close the blue door and go to the bedroom.', 'Close the red door.'] },
  { id: 'r14', day: 15, ask: 'The cat and the book are both on the sofa. The cat stays there. The book goes in the chest.', lang: 'en-US', words: [OPEN, PUT, IN], start: house({ things: { cat: on('sofa'), book: on('sofa') }, chest: 'closed' }), goal: { things: { cat: on('sofa'), book: inside } }, answer: ['Open the chest.', 'Put the book in the chest.'] },
  { id: 'r15', day: 21, ask: 'Write it all in one message: first the key, then open the chest, and finally the book on the bed. Leave the chest open.', lang: 'en-US', words: ['first = primeiro', 'then = depois', 'finally = por fim'], start: house({ things: { key: on('counter'), book: inside }, chest: 'locked' }), goal: { chest: 'open', things: { book: on('bed') } }, answer: ['First, take the key, then open the chest, put the key on the floor and finally put the book on the bed.'] },
  { id: 'r16', day: 25, ask: 'This robot is polite today: ask with “could you”. It is dark, so it needs the light on. And the cup should be on the counter, not on the bed.', lang: 'en-US', words: ['could you = você poderia'], start: house({ things: { cup: on('bed') }, lamp: 'off' }), goal: { lamp: 'on', things: { cup: on('counter') } }, answer: ['Could you turn on the lamp?', 'Could you put the cup on the counter?'] },
  { id: 'r17', day: 36, ask: 'You can’t see the living room from here. If the light is on, it should be off. The robot must finish in the kitchen.', lang: 'en-US', words: ['if = se', OFF], start: house({ lamp: 'on' }), goal: { lamp: 'off', robot: 'kitchen' }, answer: ['If the lamp is on, turn it off.', 'Go to the kitchen.'] },
  { id: 'r18', day: 38, ask: 'Somebody left the chest open. Before you close it, put the key and the cup inside.', lang: 'en-US', words: ['before = antes de', CLOSE, PUT], start: house({ things: { key: on('bed'), cup: under('sofa') }, chest: 'open' }), goal: { chest: 'closed', things: { key: inside, cup: inside } }, answer: ['Put the key in the chest.', 'Put the cup in the chest.', 'Close the chest.'] },
  { id: 'r19', day: 47, ask: 'The visitors have to wait in the kitchen, so the two doors must be closed. The cat doesn’t like visitors: it has to be in the bedroom, and the robot too.', lang: 'en-US', words: [PUT, CLOSE], start: house({ robot: 'living room', things: { cat: on('counter') }, doors: { 'red door': 'open', 'blue door': 'open' } }), goal: { robot: 'bedroom', doors: { 'red door': 'closed', 'blue door': 'closed' }, things: { cat: { floor: 'bedroom' } } }, answer: ['Go to the kitchen and close the blue door.', 'Put the cat in the bedroom.', 'Close the red door.'] },
  { id: 'r20', day: 58, ask: 'The blue door may be locked. If it is, you need the key. If it isn’t, just open it. I need the book on the counter.', lang: 'en-US', words: ['locked = trancado'], start: house({ robot: 'kitchen', things: { key: on('bed'), book: under('sofa') }, doors: { 'blue door': 'locked' } }), goal: { things: { book: on('counter') } }, answer: ['Take the key and open the blue door.', 'Put the key on the floor.', 'Put the book on the counter.'] },
  { id: 'r21', day: 67, ask: 'Someone set up the living room for a film: the lamp is off and the cat has the sofa. The film is over. Everything goes back: the light on, the cat on the bed, the cup in the kitchen, on the counter.', lang: 'en-US', words: ['turn it on = acenda'], start: house({ things: { cat: on('sofa'), cup: on('sofa') }, lamp: 'off' }), goal: { lamp: 'on', things: { cat: on('bed'), cup: on('counter') } }, answer: ['Turn the lamp on.', 'Put the cat on the bed.', 'Put the cup on the counter.'] },
  { id: 'r22', day: 76, ask: 'Everything on the bed and on the sofa goes in the chest, except the cat. The cat stays on the bed. Don’t leave the chest open unless the cat is inside.', lang: 'en-US', words: ['except = exceto', 'unless = a não ser que'], start: house({ things: { key: on('bed'), book: on('sofa'), cup: on('counter'), cat: on('bed') }, chest: 'closed' }), goal: { chest: 'closed', things: { key: inside, book: inside, cup: on('counter'), cat: on('bed') } }, answer: ['Open the chest.', 'Put the key in the chest.', 'Put the book in the chest.', 'Close the chest.'] },
]

const same = (a: Place | undefined, b: Place) => JSON.stringify(a) === JSON.stringify(b)
export const solved = (h: House, g: Goal) =>
  (g.robot === undefined || h.robot === g.robot) && (g.chest === undefined || (g.chest === 'closed' ? h.chest !== 'open' : h.chest === g.chest)) && (g.lamp === undefined || h.lamp === g.lamp)
  && Object.entries(g.doors ?? {}).every(([d, x]) => x === 'closed' ? h.doors[d as Door] !== 'open' : h.doors[d as Door] === x)
  && Object.entries(g.things ?? {}).every(([t, p]) => same(h.things[t as Thing], p!))

/** Esgotadas as fases escritas, monta outra: casa bagunçada e dois ou três pedidos. Sem nada trancado, sempre tem solução. */
export function extraMission(seed: string, day: number): Mission {
  let n = 0
  for (const c of seed) n = Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0
  const pick = <T>(xs: T[]): T => { n = Math.imul(n ^ (n >>> 15), 2246822519) + 0x9e3779b9 >>> 0; return xs[(n >>> 8) % xs.length]! }
  const places: { at: Place; en: string }[] = [
    { at: on('bed'), en: 'on the bed' }, { at: under('bed'), en: 'under the bed' }, { at: on('counter'), en: 'on the counter' }, { at: on('sofa'), en: 'on the sofa' },
    { at: under('sofa'), en: 'under the sofa' }, { at: inside, en: 'in the chest' }, { at: { floor: 'kitchen' }, en: 'on the kitchen floor' },
  ]
  const a = pick(THINGS), b = pick(THINGS.filter(t => t !== a)), left = [...places]
  const take = (ok: (p: Place) => boolean) => { const p = pick(left.filter(x => ok(x.at))); left.splice(left.indexOf(p), 1); return p }
  const free = (t: Thing) => (p: Place) => t !== 'cat' || p !== inside
  const [fromA, toA, fromB, toB] = [take(free(a)), take(free(a)), take(free(b)), take(free(b))]
  const lamp = pick(['on', 'off'] as const as ('on' | 'off')[]), want = lamp === 'on' ? 'off' : 'on'
  const past = day >= 17, long = day >= 40
  const asks = [
    `${past ? 'I put' : 'You can see'} the ${a} ${fromA.en}, but I want it ${toA.en}.`,
    long ? `The ${b}, which is ${fromB.en}, should be ${toB.en}${pick([' instead', ''])}.` : `The ${b} is ${fromB.en}. I need it ${toB.en}.`,
    long ? `Before you finish, make sure the light is ${want}${toA.at === inside || toB.at === inside ? ' and the chest is closed' : ''}.` : `Turn ${want} the light, too.`,
  ]
  const chest = toA.at === inside || toB.at === inside
  const door = pick(['open', 'closed'] as ('open' | 'closed')[])
  return {
    id: `x-${seed}`, day, lang: 'en-US', ask: asks.join(' '), words: [PUT, want === 'on' ? ON : OFF, OPEN, ...(chest ? [CLOSE] : [])],
    start: house({ robot: pick(ROOMS), things: { [a]: fromA.at, [b]: fromB.at }, doors: { 'red door': 'open', 'blue door': door }, chest: 'closed', lamp }),
    goal: { things: { [a]: toA.at, [b]: toB.at }, lamp: want, ...(chest && long ? { chest: 'closed' as const } : {}) },
    answer: [...(door === 'closed' ? ['Open the blue door.'] : []), 'Open the chest.', `Put the ${a} ${toA.en}.`, `Put the ${b} ${toB.en}.`, `Turn ${want} the lamp.`, 'Close the chest.'],
  }
}
/** A próxima fase ainda não jogada que o dia já permite. */
export const missionFor = (seed: string, day: number, played: string[]): Mission => MISSIONS.find(m => m.day <= day && !played.includes(m.id)) ?? extraMission(seed, day)
export const missionById = (id: string, seed: string, day: number): Mission => MISSIONS.find(m => m.id === id) ?? extraMission(seed, day)
/** A casa depois de um passo, para a tela mostrar um de cada vez. */
export function after(h: House, s: Step): House {
  if (s.do === 'walk') return { ...h, robot: s.to }
  if (s.do === 'take') return { ...h, things: { ...h.things, [s.what]: 'hand' } }
  if (s.do === 'put') return { ...h, things: { ...h.things, [s.what]: s.at } }
  if (s.do === 'lamp') return { ...h, lamp: s.to }
  const now = s.do === 'open' ? 'open' : 'closed'
  return s.what === 'chest' ? { ...h, chest: now } : { ...h, doors: { ...h.doors, [s.what]: now } }
}
