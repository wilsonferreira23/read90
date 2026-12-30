// O detetive: cada pista em inglês é um predicado sobre os atributos desenhados.
import { rng, band, glossary, type PersonId, type Rng } from './cafe.ts'
export type { PersonId }

export type Person = {
  id: PersonId; sex: 'm' | 'f'; age: 'child' | 'adult' | 'old'
  /** Como citar a pessoa numa pista de posição. */
  ref: string
  /** Campo ausente = o desenho não define; pista sobre ele não entra em cena com essa pessoa. */
  hair?: 'none' | { color?: string; length?: 'long' | 'short'; style?: 'curly' | 'ponytail' | 'bun' }
  face: ('beard' | 'mustache' | 'glasses')[]
  clothes: string[]; holds: string[]
}
export const PEOPLE: Person[] = [
  { id: 'red-cap', sex: 'm', age: 'adult', ref: 'the man in the red cap', face: ['beard'], clothes: ['red cap', 'blue shirt'], holds: [] },
  { id: 'raincoat', sex: 'f', age: 'adult', ref: 'the woman in the yellow raincoat', face: [], clothes: ['yellow raincoat'], holds: ['umbrella'] },
  { id: 'grandpa', sex: 'm', age: 'old', ref: 'the man with the newspaper', hair: { color: 'gray' }, face: ['glasses'], clothes: ['green sweater'], holds: ['newspaper'] },
  { id: 'red-dress', sex: 'f', age: 'adult', ref: 'the woman in the red dress', hair: { color: 'black', length: 'long' }, face: [], clothes: ['red dress'], holds: ['handbag'] },
  { id: 'boy', sex: 'm', age: 'child', ref: 'the boy with the ball', face: [], clothes: ['green cap', 'yellow T-shirt'], holds: ['ball'] },
  { id: 'girl', sex: 'f', age: 'child', ref: 'the girl with the book', hair: { color: 'blond', style: 'ponytail' }, face: ['glasses'], clothes: ['blue overalls'], holds: ['book'] },
  { id: 'black-hat', sex: 'm', age: 'adult', ref: 'the man in the black hat', face: [], clothes: ['black hat', 'long black coat'], holds: ['briefcase'] },
  { id: 'headphones', sex: 'f', age: 'adult', ref: 'the woman with the headphones', hair: { color: 'red', length: 'short' }, face: [], clothes: ['green jacket', 'headphones'], holds: [] },
  { id: 'baker', sex: 'm', age: 'adult', ref: 'the man in the white apron', hair: 'none', face: ['mustache'], clothes: ['white apron'], holds: [] },
  { id: 'grandma', sex: 'f', age: 'old', ref: 'the woman with the shopping bag', hair: { color: 'gray', style: 'bun' }, face: ['glasses'], clothes: ['blue cardigan'], holds: ['shopping bag'] },
  { id: 'guitarist', sex: 'm', age: 'adult', ref: 'the man with the guitar', hair: { color: 'brown', style: 'curly' }, face: [], clothes: ['orange shirt'], holds: ['guitar'] },
  { id: 'photographer', sex: 'f', age: 'adult', ref: 'the woman with the camera', hair: { color: 'black', length: 'short', style: 'curly' }, face: [], clothes: ['white shirt'], holds: ['camera'] },
]
const person = (id: PersonId) => PEOPLE.find(p => p.id === id)!

export type Case = { ask: string; askLang: 'pt-BR' | 'en-US'; scene: PersonId[]; clues: string[]; answer: PersonId }
export type Detective = { cases: Case[]; words: string[] }

type Verb = 'have' | 'wear' | 'carry' | 'be'
type Fact = { verb: Verb; obj: string; test: (p: Person) => boolean | null }
const fact = (verb: Verb, obj: string, test: Fact['test']): Fact => ({ verb, obj, test })
const hairIs = (key: 'color' | 'length' | 'style', v: string): Fact['test'] => p =>
  p.hair === 'none' ? (key === 'color' ? null : false) : p.hair?.[key] === v ? true
    // ponytail e coque: só quem os tem no desenho. Cor, comprimento e cacho de quem não foi descrito ficam em aberto.
    : v === 'ponytail' || v === 'bun' ? false : !p.hair || (key !== 'style' && !p.hair[key]) ? null : false
const face = (v: Person['face'][number]): Fact['test'] => p =>
  p.face.includes(v) ? true : v === 'mustache' && p.face.includes('beard') ? null : false
const clothed = (v: string): Fact['test'] => p => p.clothes.some(c => c === v || c.endsWith(` ${v}`))
const holds = (v: string): Fact['test'] => p => p.holds.includes(v)

const FACTS: Fact[] = [
  fact('have', 'a beard', face('beard')), fact('have', 'a mustache', face('mustache')), fact('wear', 'glasses', face('glasses')),
  ...['gray', 'black', 'blond', 'red', 'brown'].map(c => fact('have', `${c} hair`, hairIs('color', c))),
  fact('have', 'long hair', hairIs('length', 'long')), fact('have', 'short hair', hairIs('length', 'short')), fact('have', 'curly hair', hairIs('style', 'curly')),
  fact('have', 'a ponytail', hairIs('style', 'ponytail')), fact('have', 'a bun', hairIs('style', 'bun')),
  fact('be', 'bald', p => p.hair === 'none' ? true : p.id === 'grandpa' ? null : false), fact('be', 'old', p => p.age === 'old'), fact('be', 'a child', p => p.age === 'child'),
  fact('wear', 'a cap', clothed('cap')), ...['a red cap', 'a green cap', 'a black hat', 'a yellow raincoat', 'a red dress', 'a blue shirt', 'a white shirt', 'an orange shirt',
    'a yellow T-shirt', 'a green sweater', 'a green jacket', 'a white apron', 'a blue cardigan', 'a long black coat'].map(o => fact('wear', o, clothed(o.replace(/^an? /, '')))),
  fact('wear', 'blue overalls', clothed('blue overalls')), fact('wear', 'headphones', clothed('headphones')),
  fact('carry', 'an umbrella', holds('umbrella')), fact('carry', 'a briefcase', holds('briefcase')), fact('carry', 'a guitar', holds('guitar')), fact('carry', 'a camera', holds('camera')),
  fact('carry', 'a handbag', holds('handbag')), fact('carry', 'a shopping bag', holds('shopping bag')),
  // pasta pode ou não ser lida como bolsa
  fact('carry', 'a bag', p => p.holds.includes('briefcase') ? null : p.holds.some(h => h.endsWith('bag'))),
  fact('have', 'a ball', holds('ball')), fact('have', 'a book', holds('book')), fact('have', 'a newspaper', holds('newspaper')),
]

type Clue = { key: string; text: string; test: (i: number, scene: Person[]) => boolean | null }
const AFF: Record<Verb, [string, string][]> = { // [presente, passado]
  have: [['has', 'had'], ['doesn’t have', 'didn’t have']], wear: [['wears', 'was wearing'], ['doesn’t wear', 'wasn’t wearing']],
  carry: [['carries', 'was carrying'], ['doesn’t carry', 'wasn’t carrying']], be: [['is', 'was'], ['isn’t', 'wasn’t']],
}
const NOW: Record<Verb, string> = { have: 'has', wear: 'is wearing', carry: 'is carrying', be: 'is' }
const not = (v: boolean | null) => v === null ? null : !v
const and = (...v: (boolean | null)[]) => v.includes(false) ? false : v.includes(null) ? null : true
const AGE = { child: 0, adult: 1, old: 2 }

/** Todas as pistas possíveis de uma faixa para um pronome. */
function cluesFor(level: number, sex: 'm' | 'f', scene: Person[]): Clue[] {
  const He = sex === 'm' ? 'He' : 'She', he = He.toLowerCase(), him = sex === 'm' ? 'him' : 'her', his = sex === 'm' ? 'His' : 'Her'
  const out: Clue[] = []
  const add = (key: string, text: string, test: Clue['test']) =>
    out.push({ key, text, test: (i, s) => and(s[i]!.sex === sex, test(i, s)) })
  const own = (key: string, text: string, f: Fact, yes = true) => add(key, text, (i, s) => yes ? f.test(s[i]!) : not(f.test(s[i]!)))
  const sides = (i: number, s: Person[]) => [s[i - 1], s[i + 1]].filter(p => p !== undefined)
  const refs = scene.map(p => [p, p.ref] as const)
  // Só se fala do que alguém daquele sexo pode ter: nada de "She doesn't have a mustache".
  const facts = FACTS.filter(f => PEOPLE.some(p => p.sex === sex && f.test(p) === true))

  if (level === 1) for (const f of facts) {
    own(f.obj, `${He} ${f.verb === 'be' ? 'is' : 'has'} ${f.obj}.`, f)
    const color = /^(?:an? )?(?:long )?(red|green|black|yellow|blue|white|orange|gray|brown|blond) (cap|hat|raincoat|dress|shirt|T-shirt|sweater|jacket|apron|cardigan|overalls|coat|hair)$/.exec(f.obj)
    if (color) own(f.obj, `${his} ${color[2]} ${color[2] === 'overalls' ? 'are' : 'is'} ${color[1]}.`, f)
  }
  if (level === 2) for (const f of facts) {
    own(f.obj, `${He} ${AFF[f.verb][0]![0]} ${f.obj}.`, f)
    own(f.obj, `${He} ${AFF[f.verb][1]![0]} ${f.obj}.`, f, false)
  }
  if (level === 3) for (const f of facts) if (f.verb !== 'be') {
    own(f.obj, `${He} ${AFF[f.verb][0]![1]} ${f.obj}.`, f)
    own(f.obj, `${He} ${AFF[f.verb][1]![1]} ${f.obj}.`, f, false)
  }
  // Posição: passado na faixa 3, presente depois.
  if (level >= 3) {
    const was = level === 3 ? 'was' : 'is'
    for (const [p, ref] of refs) {
      const at = (s: Person[]) => s.findIndex(x => x.id === p.id)
      add(`pos`, `${He} ${was} standing next to ${ref}.`, (i, s) => Math.abs(i - at(s)) === 1)
      add(`pos`, `${He} ${was}n’t standing next to ${ref}.`, (i, s) => i !== at(s) && Math.abs(i - at(s)) !== 1)
      add(`pos`, `${He} ${was} somewhere to the left of ${ref}.`, (i, s) => i < at(s))
      add(`pos`, `${He} ${was} somewhere to the right of ${ref}.`, (i, s) => i > at(s))
      if (level === 3) for (const [p2, ref2] of refs) if (p.id < p2.id)
        add('pos', `${He} was between ${ref} and ${ref2}.`, (i, s) => { const [a, b] = [at(s), s.findIndex(x => x.id === p2.id)]; return i > Math.min(a, b) && i < Math.max(a, b) })
    }
  }
  if (level === 4) {
    const old = FACTS.find(f => f.obj === 'old')!
    add('a child', `${He} isn’t a child, because the children were at school all day.`, (i, s) => s[i]!.age !== 'child')
    for (const [p, ref] of refs) {
      add('age', `${He} is older than ${ref}.`, (i, s) => s[i]!.id === p.id ? false : AGE[s[i]!.age] === AGE[p.age] ? (p.age === 'old' ? false : null) : AGE[s[i]!.age] > AGE[p.age])
      add('age', `${He} is younger than ${ref}.`, (i, s) => s[i]!.id === p.id ? false : AGE[s[i]!.age] === AGE[p.age] ? (p.age === 'child' ? false : null) : AGE[s[i]!.age] < AGE[p.age])
    }
    for (const f of facts) if (f.verb !== 'be') {
      const [yes, no] = [AFF[f.verb][0]![0], AFF[f.verb][1]![0]]
      own(f.obj, `${He} is someone who ${yes} ${f.obj}.`, f)
      own(f.obj, `${He} is someone that ${no} ${f.obj}.`, f, false)
      if (f.obj === 'glasses') add(f.obj, `Although ${he} isn’t old, ${he} ${yes} ${f.obj}.`, (i, s) => and(not(old.test(s[i]!)), f.test(s[i]!)))
      add(f.obj, `Although someone next to ${him} ${yes} ${f.obj}, ${he} doesn’t.`, (i, s) => and(sides(i, s).some(p => f.test(p) === true), not(f.test(s[i]!))))
      add(f.obj, `${He} is standing next to someone who ${yes} ${f.obj}.`, (i, s) => sides(i, s).map(f.test).includes(true) ? true : sides(i, s).map(f.test).includes(null) ? null : false)
    }
  }
  if (level === 5) for (const f of facts) if (f.verb !== 'be') {
    const yes = AFF[f.verb][0]![0]
    add(f.obj, `${He} isn’t the only one here who ${yes} ${f.obj}.`, (i, s) => and(f.test(s[i]!), s.some((p, j) => j !== i && f.test(p) === true)))
    const beside = (i: number, s: Person[]) => sides(i, s).map(f.test)
    add(f.obj, `Neither of the two people beside ${him} ${yes} ${f.obj}.`, (i, s) => sides(i, s).length < 2 ? false : and(...beside(i, s).map(not)))
    add(f.obj, `Nobody standing next to ${him} ${yes} ${f.obj}.`, (i, s) => and(...beside(i, s).map(not)))
    for (const g of facts) if (g.verb === f.verb && g !== f && !f.obj.endsWith(g.obj.replace(/^an? /, '')) && !g.obj.endsWith(f.obj.replace(/^an? /, ''))) {
      const both = `${f.obj}+${g.obj}`
      if (f.obj < g.obj) add(both, `${He} ${NOW[f.verb]} neither ${f.obj} nor ${g.obj}.`, (i, s) => and(not(f.test(s[i]!)), not(g.test(s[i]!))))
      add(both, `${He} ${NOW[f.verb]} ${f.obj}, but not ${g.obj}.`, (i, s) => and(f.test(s[i]!), not(g.test(s[i]!))))
      if (f.verb === 'carry') add(both, `${He} is carrying ${f.obj} instead of ${g.obj}.`, (i, s) => and(f.test(s[i]!), not(g.test(s[i]!))))
    }
  }
  return out
}

const STORIES: [string, string][] = [
  ['Quem perdeu a chave?', 'Who lost the key?'], ['Quem comeu o último bolo?', 'Who ate the last cake?'],
  ['Quem o gato seguiu?', 'Who did the cat follow?'], ['Quem é o dono da bicicleta?', 'Who owns the bike?'],
  ['Quem ganhou o concurso de tortas?', 'Who won the pie contest?'], ['Quem deixou um bilhete na praça?', 'Who left a note in the square?'],
  ['Quem esqueceu as luvas no banco?', 'Who left the gloves on the bench?'], ['Quem achou uma carteira e devolveu?', 'Who found a wallet and returned it?'],
  ['Quem plantou as flores novas?', 'Who planted the new flowers?'], ['Quem está procurando o cachorro?', 'Who is looking for the dog?'],
  ['Quem tocou o sino?', 'Who rang the bell?'], ['Quem tem o bilhete premiado?', 'Who has the winning ticket?'],
  ['Quem soltou o balão?', 'Who let go of the balloon?'],
]

function solve(r: Rng, level: number, answer: Person): { scene: PersonId[]; clues: string[] } {
  for (let attempt = 0; attempt < 300; attempt++) {
    const scene = r.shuffle([answer, ...r.shuffle(PEOPLE.filter(p => p !== answer)).slice(0, 4 + r.int(3))])
    const at = scene.indexOf(answer)
    // Só entram pistas verdadeiras para a resposta e decidíveis para todos da cena.
    const pool = r.shuffle(cluesFor(level, answer.sex, scene).filter(c => c.test(at, scene) === true && scene.every((_, i) => c.test(i, scene) !== null)))
    // Sorteia primeiro o tipo de pista (posição, idade, frase) para nenhum tipo dominar.
    const kind = (c: Clue) => c.key === 'pos' || c.key === 'age' ? c.key : c.text.replace(/(?<=who|that|wearing|carrying) .*/, '').split(' ').slice(1, 4).join(' ')
    const kinds = new Map<string, Clue[]>()
    for (const c of pool) kinds.set(kind(c), [...kinds.get(kind(c)) ?? [], c])
    let chosen: Clue[] = [], left = scene.map((_, i) => i)
    const used = new Set<string>()
    for (let turn = 0; turn < 60 && (left.length > 1 || chosen.length < 2) && chosen.length < 4; turn++) {
      const c = r.pick([...kinds.values()].length ? r.pick([...kinds.values()]) : pool)
      const keys = c.key.split('+').map(k => k.split(' ').at(-1)!)
      if (keys.some(k => used.has(k) && k !== 'pos')) continue
      const next = left.filter(i => c.test(i, scene))
      // Na faixa 1 uma pista pode bastar; a segunda entra só para confirmar.
      if ((next.length === left.length && !(level === 1 && left.length === 1)) || (level > 1 && scene.filter((_, i) => c.test(i, scene)).length < 2)) continue
      chosen.push(c); left = next; keys.forEach(k => used.add(k))
    }
    const rich = (list: Clue[]) => level < 4 || list.some(c => c.key !== 'pos')
    if (left.length !== 1 || !rich(chosen)) continue
    // Tira pista que ficou sobrando.
    for (const c of chosen) {
      const rest = chosen.filter(x => x !== c)
      if (rest.length >= 2 && rich(rest) && scene.filter((_, i) => rest.every(x => x.test(i, scene))).length === 1) chosen = rest
    }
    if (chosen.length >= 2) return { scene: scene.map(p => p.id), clues: chosen.map(c => c.text) }
  }
  throw new Error(`sem caso para ${answer.id} na faixa ${level}`)
}

export function makeDetective(seed: string, day: number): Detective {
  const r = rng(`detective|${seed}|${day}`)
  const answers = r.shuffle(PEOPLE), stories = r.shuffle(STORIES)
  const askLang = day <= 6 ? 'pt-BR' : 'en-US'
  const cases = [0, 1, 2].map((n): Case => ({ ask: stories[n]![askLang === 'pt-BR' ? 0 : 1], askLang, ...solve(r, band(day), answers[n]!), answer: answers[n]!.id }))
  return { cases, words: glossary(WORDS, cases.flatMap(c => c.clues)) }
}

const WORDS: [string, string][] = [
  ['neither', 'nem um nem outro'], ['nor', 'nem'], ['instead of', 'em vez de'], ['although', 'embora'], ['nobody', 'ninguém'], ['beside', 'ao lado de'],
  ['the only one', 'o único'], ['because', 'porque'], ['younger', 'mais novo'], ['older', 'mais velho'], ['between', 'entre'], ['next to', 'ao lado de'],
  ['bald', 'careca'], ['mustache', 'bigode'], ['beard', 'barba'], ['ponytail', 'rabo de cavalo'], ['bun', 'coque'], ['briefcase', 'pasta de trabalho'],
  ['apron', 'avental'], ['overalls', 'macacão'], ['cardigan', 'cardigã'], ['raincoat', 'capa de chuva'], ['umbrella', 'guarda-chuva'], ['sweater', 'suéter'],
  ['newspaper', 'jornal'], ['handbag', 'bolsa de mão'], ['curly', 'cacheado'], ['blond', 'loiro'], ['gray', 'grisalho'], ['glasses', 'óculos'], ['left', 'esquerda'], ['right', 'direita'],
  ['coat', 'casaco'], ['cap', 'boné'], ['hat', 'chapéu'], ['dress', 'vestido'], ['shirt', 'camisa'], ['hair', 'cabelo'], ['old', 'idoso'], ['child', 'criança'],
]

export function wrongPick(c: Case, pick: PersonId): string {
  const scene = c.scene.map(person), i = c.scene.indexOf(pick)
  const all = [1, 2, 3, 4, 5].flatMap(l => [...cluesFor(l, 'm', scene), ...cluesFor(l, 'f', scene)])
  const bad = c.clues.find(text => { const same = all.filter(x => x.text === text); return same.length > 0 && !same.some(x => x.test(i, scene) === true) })
  return bad ? `Não bate com “${bad}”` : ''
}
