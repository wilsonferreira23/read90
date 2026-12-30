// O café: o pedido em inglês é o controle do jogo. Tudo local e determinístico.
export type Rng = { int(n: number): number; pick<T>(a: readonly T[]): T; shuffle<T>(a: readonly T[]): T[] }
export function rng(key: string): Rng {
  let s = 2166136261
  for (let i = 0; i < key.length; i++) s = Math.imul(s ^ key.charCodeAt(i), 16777619)
  const int = (n: number) => { // mulberry32
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * n)
  }
  const shuffle = <T>(a: readonly T[]) => {
    const b = [...a]
    for (let i = b.length - 1; i > 0; i--) { const j = int(i + 1); [b[i], b[j]] = [b[j]!, b[i]!] }
    return b
  }
  return { int, shuffle, pick: <T>(a: readonly T[]) => a[int(a.length)]! }
}
export const band = (day: number): number => day <= 7 ? 1 : day <= 20 ? 2 : day <= 35 ? 3 : day <= 55 ? 4 : 5
/** Até 6 palavras do glossário (na ordem dele) que aparecem nos textos. */
export const glossary = (list: [string, string][], texts: string[]): string[] => {
  const all = texts.join(' ')
  return list.filter(([en]) => new RegExp(`\\b${en}s?\\b`, 'i').test(all)).slice(0, 6).map(([en, pt]) => `${en} = ${pt}`)
}

export type Item = 'black-coffee' | 'milk-coffee' | 'tea' | 'iced-tea' | 'orange-juice' | 'water' | 'chocolate-cake' | 'lemon-cake' | 'cheese-sandwich' | 'ham-sandwich' | 'cookie' | 'apple'
export const ITEMS: { id: Item; en: string; pt: string }[] = [
  { id: 'black-coffee', en: 'black coffee', pt: 'café preto' }, { id: 'milk-coffee', en: 'coffee with milk', pt: 'café com leite' },
  { id: 'tea', en: 'tea', pt: 'chá' }, { id: 'iced-tea', en: 'iced tea', pt: 'chá gelado' },
  { id: 'orange-juice', en: 'orange juice', pt: 'suco de laranja' }, { id: 'water', en: 'water', pt: 'água' },
  { id: 'chocolate-cake', en: 'chocolate cake', pt: 'bolo de chocolate' }, { id: 'lemon-cake', en: 'lemon cake', pt: 'bolo de limão' },
  { id: 'cheese-sandwich', en: 'cheese sandwich', pt: 'sanduíche de queijo' }, { id: 'ham-sandwich', en: 'ham sandwich', pt: 'sanduíche de presunto' },
  { id: 'cookie', en: 'cookie', pt: 'biscoito' }, { id: 'apple', en: 'apple', pt: 'maçã' },
]
export type PersonId = 'red-cap' | 'raincoat' | 'grandpa' | 'red-dress' | 'boy' | 'girl' | 'black-hat' | 'headphones' | 'baker' | 'grandma' | 'guitarist' | 'photographer'
const PERSON_IDS: PersonId[] = ['red-cap', 'raincoat', 'grandpa', 'red-dress', 'boy', 'girl', 'black-hat', 'headphones', 'baker', 'grandma', 'guitarist', 'photographer']
const CHILDREN: PersonId[] = ['boy', 'girl']
export type Order = { person: PersonId; text: string; tray: Partial<Record<Item, number>>; soldOut: Item[] }
export type Cafe = { orders: Order[]; labels: boolean; words: string[] }

const NUM = ['zero', 'one', 'two', 'three', 'four']
const cake = (i: Item) => i.endsWith('cake')
const countable = (i: Item) => i.endsWith('sandwich') || i === 'cookie' || i === 'apple'
const nm = (i: Item) => ITEMS.find(x => x.id === i)!.en
const plural = (i: Item) => i === 'milk-coffee' ? 'coffees with milk' : i.endsWith('sandwich') ? `${nm(i)}es` : `${nm(i)}s`
/** "a black coffee", "an apple", "a slice of lemon cake" */
const a = (i: Item) => cake(i) ? `a slice of ${nm(i)}` : `${/^[aeio]/.test(nm(i)) ? 'an' : 'a'} ${nm(i)}`
/** "two teas", "one slice of lemon cake" */
const q = (i: Item, n: number) => `${NUM[n]} ${cake(i) ? `slice${n > 1 ? 's' : ''} of ${nm(i)}` : n > 1 ? plural(i) : nm(i)}`
/** Sentido genérico: "apples", "lemon cake", "tea". */
const gen = (i: Item) => countable(i) ? plural(i) : nm(i)
const isOut = (i: Item) => `the ${gen(i)} ${countable(i) ? 'are' : 'is'}`
const they = (i: Item) => countable(i) ? 'they’re' : 'it’s'
const them = (i: Item) => countable(i) ? 'them' : 'it'
const one = (i: Item) => cake(i) ? 'a slice' : 'one'
const Up = (s: string) => s[0]!.toUpperCase() + s.slice(1)

/** d: uma bebida de cada família; f: comidas; c: bolos; s: sanduíches. Todos embaralhados. */
type G = { d: Item[]; f: Item[]; c: Item[]; s: Item[]; n: number; out: boolean; r: Rng }
type Res = [text: string, tray: [Item, number][], soldOut?: Item[]]
type Model = (g: G) => Res

const pair = (say: (x: string, y: string) => string): Model => ({ d, f }) => [say(a(d[0]!), a(f[0]!)), [[d[0]!, 1], [f[0]!, 1]]]
const hot = (i: Item) => i.endsWith('coffee') ? 'coffee' : 'tea'
const isHot = (i: Item) => i.endsWith('coffee') || i.endsWith('tea')

const MODELS: Model[][] = [
  [ // 1-7: dois itens
    pair((x, y) => `${Up(x)} and ${y}, please.`),
    pair((x, y) => `Can I have ${x} and ${y}, please?`),
    pair((x, y) => `Hello. ${Up(x)} and ${y} for me, please.`),
    pair((x, y) => `I’d like ${x} and ${y}, please.`),
    pair((x, y) => `My order is ${x} and ${y}.`),
    pair((x, y) => `${Up(x)}, please. And ${y} too.`),
    pair((x, y) => `Hi. Can I get ${y} and ${x}?`),
    pair((x, y) => `For me, ${x} and ${y}, please.`),
    pair((x, y) => `Good morning. ${Up(x)} and ${y}, please.`),
    pair((x, y) => `${Up(x)} for me and ${y} for my friend, please.`),
    pair((x, y) => `I am hungry and thirsty. ${Up(y)} and ${x}, please.`),
    pair((x, y) => `${Up(y)} and ${x}. Thank you.`),
    pair((x, y) => `My friend is here too. ${Up(x)} for my friend and ${y} for me.`),
    ({ d, f }) => [`${Up(q(d[0]!, 1))} and ${q(f[0]!, 1)}, please.`, [[d[0]!, 1], [f[0]!, 1]]],
  ],
  [ // 8-20: quantidades e negação
    ({ d, n }) => { const x = d.find(isHot)!, y = d.find(i => !isHot(i) || hot(i) !== hot(x))!; return [`I don’t drink ${hot(x)}. ${Up(q(y, n))}, please.`, [[y, n]]] },
    ({ d, n }) => [`No ${nm(d[0]!)} for me, thanks. ${Up(q(d[1]!, n))}, please.`, [[d[1]!, n]]],
    ({ c, n }) => [`I don’t like ${nm(c[0]!)}. ${Up(q(c[1]!, n))}, please.`, [[c[1]!, n]]],
    ({ d, n }) => [`We don’t want ${nm(d[0]!)}. We want ${q(d[1]!, n)}.`, [[d[1]!, n]]],
    ({ d, f, n }) => [`${Up(q(f[0]!, n))}, please, but no ${nm(d[0]!)}.`, [[f[0]!, n]]],
    ({ d }) => { const x = d.find(isHot)!, [y, z] = d.filter(i => i !== x && !(isHot(i) && hot(i) === hot(x))) as [Item, Item]; return [`My friend doesn’t drink ${hot(x)}. ${Up(a(y))} for my friend and ${a(z)} for me, please.`, [[y, 1], [z, 1]]] },
    ({ f, n }) => [`Please don’t give me ${a(f[0]!)}. I want ${q(f[1]!, n)}.`, [[f[1]!, n]]],
    ({ f, d, n }) => [`Can I have ${q(d[0]!, n)}? No ${gen(f[0]!)} today, thanks.`, [[d[0]!, n]]],
    ({ d, n }) => [`${Up(q(d[0]!, n))}, please. We don’t want any food.`, [[d[0]!, n]]],
    ({ d, n }) => [`I like ${nm(d[0]!)}, but I don’t want it now. ${Up(q(d[1]!, n))}, please.`, [[d[1]!, n]]],
    ({ d, f, n }) => [`Don’t bring ${gen(f[0]!)}. Bring ${q(f[1]!, n)} and ${a(d[0]!)}.`, [[f[1]!, n], [d[0]!, 1]]],
    ({ f, n }) => [`Don’t put ${a(f[0]!)} on my tray. Put ${q(f[1]!, n)} there, please.`, [[f[1]!, n]]],
    ({ f, n }) => [`My children don’t like ${gen(f[0]!)}. ${Up(q(f[1]!, n))} for them, please.`, [[f[1]!, n]]],
    ({ d, n }) => [`I usually drink ${nm(d[0]!)}, but not today. ${Up(q(d[1]!, n))}, please.`, [[d[1]!, n]]],
    ({ d, f, n }) => [`${Up(q(d[0]!, n))} and ${q(f[0]!, 1)}, please. I don’t need anything else.`, [[d[0]!, n], [f[0]!, 1]]],
  ],
  [ // 21-35: passado, motivo, planos, com distração
    ({ c }) => [`Yesterday I had the ${nm(c[0]!)}. Today I want the ${nm(c[1]!).split(' ')[0]} one.`, [[c[1]!, 1]]],
    ({ d }) => [`I had ${a(d[0]!)} this morning, so now I want ${a(d[1]!)}.`, [[d[1]!, 1]]],
    ({ s }) => [`Last week I tried the ${nm(s[0]!)}, but today I’m going to have the ${nm(s[1]!).split(' ')[0]} one.`, [[s[1]!, 1]]],
    ({ d, n }) => { const x = d.find(isHot)!, y = d.includes('water') ? 'water' as Item : 'orange-juice' as Item; return [`I drank too much ${hot(x)} yesterday, so today I only want ${q(y, n)}.`, [[y, n]]] },
    ({ r }) => { const [x, y] = r.pick([['tea', 'iced-tea'], ['black-coffee', 'water'], ['milk-coffee', 'orange-juice'], ['tea', 'water']] as [Item, Item][]); return [`It’s very hot today, so I’m not going to have ${a(x)}. ${Up(a(y))}, please.`, [[y, 1]]] },
    ({ f }) => [`I was going to order ${a(f[0]!)}, but I changed my mind. Can I have ${a(f[1]!)}?`, [[f[1]!, 1]]],
    ({ f, n }) => [`We bought ${gen(f[0]!)} here on Monday. Today we’re going to try something different: ${q(f[1]!, n)}.`, [[f[1]!, n]]],
    ({ d }) => [`I can’t eat ham sandwiches because I don’t eat meat. Can I have a cheese sandwich and ${a(d[0]!)}?`, [['cheese-sandwich', 1], [d[0]!, 1]]],
    ({ f }) => [`Yesterday my order was wrong. You gave me ${a(f[0]!)}, but I asked for ${a(f[1]!)}. Can I have the right one now?`, [[f[1]!, 1]]],
    ({ d, r }) => { const k = 1 + r.int(3); return [`${k === 1 ? 'A friend is' : `${Up(NUM[k]!)} friends are`} coming, so I need ${q(d[0]!, k + 1)}. ${k === 1 ? 'We both' : 'We all'} drink the same thing.`, [[d[0]!, k + 1]]] },
    ({ d, s }) => [`I ate ${a(s[0]!)} an hour ago, so now I only need something to drink. ${Up(a(d[0]!))}, please.`, [[d[0]!, 1]]],
    ({ d }) => [`My boss had ${a(d[0]!)} at the last meeting and didn’t like it, so this time I’m going to take ${a(d[1]!)} to the office.`, [[d[1]!, 1]]],
    ({ d, n }) => { const y = d.includes('water') ? 'water' as Item : 'orange-juice' as Item; return [`I can’t drink coffee at night because I can’t sleep after it. ${Up(q(y, n))}, please.`, [[y, n]]] },
    ({ f, n }) => [`Last time I ordered ${q(f[0]!, n)}. This time I only need ${q(f[1]!, 1)} and ${q(f[2]!, 1)}.`, [[f[1]!, 1], [f[2]!, 1]]],
  ],
  [ // 36-55: condição com item esgotado
    ({ f: [x, y], out }) => [`If you still have ${gen(x!)}, I’ll take ${one(x!)}. If not, ${a(y!)} is fine.`, [[out ? y! : x!, 1]], out ? [x!] : []],
    ({ f: [x, y], out }) => [`I’d like ${a(x!)} unless ${they(x!)} sold out. In that case, give me ${a(y!)}.`, [[out ? y! : x!, 1]], out ? [x!] : []],
    ({ f: [x, y], n, out }) => [`Can I have ${q(x!, n)}? If you don’t have ${them(x!)}, I’ll take ${q(y!, n)} instead.`, [[out ? y! : x!, n]], out ? [x!] : []],
    ({ f: [x, y], out }) => [`If ${isOut(x!)} sold out, I’d like ${a(y!)}. Otherwise, ${a(x!)}, please.`, [[out ? y! : x!, 1]], out ? [x!] : []],
    ({ f: [x, y], out }) => [`My friend says I should try the ${nm(x!)}. If ${isOut(x!)} sold out, ${a(y!)} will do.`, [[out ? y! : x!, 1]], out ? [x!] : []],
    ({ d: [x], f: [y], out }) => [`${Up(a(x!))}, please. Add ${a(y!)} if you still have ${cake(y!) ? 'some' : 'one'}.`, out ? [[x!, 1]] : [[x!, 1], [y!, 1]], out ? [y!] : []],
    ({ f: [x, y], out }) => [`I have to choose between the ${nm(x!)} and the ${nm(y!)}. If you still have the ${nm(x!)}, I want that. Otherwise, I’ll have the other one.`, [[out ? y! : x!, 1]], out ? [x!] : []],
    ({ d, s: [x], f }) => [`Although I love ${gen(f.find(cake)!)}, I haven’t had lunch yet, so I want ${a(x!)} and ${a(d[0]!)}.`, [[x!, 1], [d[0]!, 1]]],
    ({ f: [x, y], out }) => [`Don’t give me ${a(y!)} if you still have ${gen(x!)}. If ${isOut(x!)} sold out, ${a(y!)} is OK.`, [[out ? y! : x!, 1]], out ? [x!] : []],
    ({ d: [z], f: [x], out }) => [`${Up(a(z!))} for me. If you still have ${gen(x!)}, I’ll have ${one(x!)} with it. If you don’t, I won’t buy any food.`, out ? [[z!, 1]] : [[z!, 1], [x!, 1]], out ? [x!] : []],
    ({ d: [z], f: [x, y], out }) => [`I’ll have ${a(z!)}. I should eat something, so add ${a(x!)}, or ${a(y!)} if ${isOut(x!)} gone.`, [[z!, 1], [out ? y! : x!, 1]], out ? [x!] : []],
    ({ f: [x, y], n, out }) => [`Do you have ${gen(x!)}? If you do, ${q(x!, n)}, please. If you don’t, we’ll have ${q(y!, n)}.`, [[out ? y! : x!, n]], out ? [x!] : []],
    ({ d: [x, y], out }) => [`I’d rather have ${a(x!)} than ${a(y!)}, but ${a(y!)} is fine if you have no ${nm(x!)}.`, [[out ? y! : x!, 1]], out ? [x!] : []],
    ({ f: [x, y], out }) => [`Before I pay, is there any problem with the ${nm(x!)}? If you have run out, change my order to ${a(y!)}. If not, keep the ${nm(x!)}.`, [[out ? y! : x!, 1]], out ? [x!] : []],
  ],
  [ // 56-90: pedido maior com inferência
    ({ d: [x, y, z], n }) => [`There are ${NUM[n + 1]} of us. Everyone wants ${a(x!)} except me. I’d like ${a(y!)}, not ${a(z!)}.`, [[x!, n], [y!, 1]]],
    ({ d }) => { const x = d.find(i => i.endsWith('coffee')) ?? 'black-coffee' as Item, y = d.find(i => !isHot(i))!; const z = d.find(i => !isHot(i) && i !== y)!; return [`There are three of us. The two who drink coffee want ${a(x)} each. The one who doesn’t wants ${a(y)}, not ${a(z)}.`, [[x, 2], [y, 1]]] },
    ({ d: [x, y] }) => [`I usually have ${a(x!)}, but today I’ll have ${a(y!)} instead. My colleague wants the drink that I usually have.`, [[x!, 1], [y!, 1]]],
    ({ c: [x] }) => [`My son asked for ${a(x!)}, a cookie and an apple. He can only have the one that grows on a tree.`, [['apple', 1]]],
    ({ d: [x], f: [y, z] }) => [`${Up(a(x!))} and ${a(y!)} for me. My sister wants the same, except that she’d like ${a(z!)} instead of the ${nm(y!)}.`, [[x!, 2], [y!, 1], [z!, 1]]],
    ({ d: [x, y, z] }) => [`There are four of us. Two of us want ${a(x!)}, one wants ${a(y!)}, and the last one wants whatever the first two are having. Nobody wants ${nm(z!)}.`, [[x!, 3], [y!, 1]]],
    ({ n }) => [`I’d like ${NUM[n]} sandwiches without any meat, and a drink that is made from oranges.`, [['cheese-sandwich', n], ['orange-juice', 1]]],
    ({ d: [x, z], f: [y] }) => [`The person who is waiting outside asked for ${a(z!)}, but now wants ${a(x!)} instead. I need ${a(y!)} too, so please bring both.`, [[x!, 1], [y!, 1]]],
    ({ f: [x, y, z] }) => [`I ordered ${q(x!, 2)} and ${a(z!)} on the phone. The ${nm(z!)} was for a friend who can’t come, so please cancel it and add ${a(y!)}.`, [[x!, 2], [y!, 1]]],
    ({ d: [x], f: [y, z] }) => [`My usual order is ${a(x!)} and ${a(y!)}. Today, keep everything except the ${nm(y!)}, and give me ${a(z!)} instead.`, [[x!, 1], [z!, 1]]],
    ({ d: [x], c: [y], s: [z] }) => [`In my family, only people who don’t have a sandwich get cake. I’m having ${a(z!)}, but my brother isn’t, so he gets ${a(y!)}. We both want ${a(x!)}.`, [[z!, 1], [y!, 1], [x!, 2]]],
    ({ d: [x, y] }) => [`Not all of us want ${nm(x!)}. There are four of us, and only one does. The others would like ${a(y!)} each.`, [[x!, 1], [y!, 3]]],
    ({ n }) => [`We’d like ${NUM[n]} coffees, but we can’t have any milk. I’d also like an apple.`, [['black-coffee', n], ['apple', 1]]],
    ({ d: [x], f: [y], n }) => [`${Up(q(x!, n + 1))}, please. Actually, make that ${NUM[n]}, and use the extra money for ${a(y!)}.`, [[x!, n], [y!, 1]]],
    ({ d: [x, z], f: [y] }) => [`My team already has drinks, so you only need to bring one for me: ${a(x!)}, not ${a(z!)}. Also, bring ${q(y!, 2)} that we can share.`, [[x!, 1], [y!, 2]]],
  ],
]

export function makeCafe(seed: string, day: number): Cafe {
  const r = rng(`cafe|${seed}|${day}`)
  const models = r.shuffle(MODELS[band(day) - 1]!).slice(0, 4)
  const people = r.shuffle(PERSON_IDS), spare = people.slice(4).filter(p => !CHILDREN.includes(p))
  const orders = models.map((model, i): Order => {
    const d = r.shuffle<Item>([r.pick<Item>(['black-coffee', 'milk-coffee']), r.pick<Item>(['tea', 'iced-tea']), 'orange-juice', 'water'])
    const g: G = {
      d, r, n: 2 + r.int(2), out: r.int(3) > 0,
      f: r.shuffle<Item>(['chocolate-cake', 'lemon-cake', 'cheese-sandwich', 'ham-sandwich', 'cookie', 'apple']),
      c: r.shuffle<Item>(['chocolate-cake', 'lemon-cake']), s: r.shuffle<Item>(['cheese-sandwich', 'ham-sandwich']),
    }
    const [text, tray, soldOut = []] = model(g)
    // Criança não fala de chefe, filhos ou equipe: troca por um adulto que sobrou.
    let person = people[i]!
    if (CHILDREN.includes(person) && /my (boss|children|son|family|team|colleague|usual)|office/i.test(text)) person = spare.shift()!
    return { person, text, tray: Object.fromEntries(tray), soldOut }
  })
  return { orders, labels: day <= 20, words: glossary(WORDS, orders.map(o => o.text)) }
}

const WORDS: [string, string][] = [
  ['unless', 'a menos que'], ['otherwise', 'caso contrário'], ['instead', 'em vez disso'], ['except', 'exceto'], ['although', 'embora'], ['whatever', 'o que quer que'],
  ['rather', 'preferir'], ['run out', 'acabar o estoque'], ['without', 'sem'], ['either', 'qualquer um'], ['each', 'cada um'], ['both', 'os dois'], ['share', 'dividir'],
  ['actually', 'na verdade'], ['changed my mind', 'mudei de ideia'], ['sold out', 'esgotado'], ['still', 'ainda'], ['yet', 'ainda'], ['gone', 'acabado'],
  ['anything else', 'mais nada'], ['only', 'só'], ['slice', 'fatia'], ['usually', 'normalmente'], ['because', 'porque'], ['meat', 'carne'],
  ['ago', 'atrás'], ['yesterday', 'ontem'], ['bring', 'traga'], ['hungry', 'com fome'], ['thirsty', 'com sede'],
]

export function checkTray(order: Order, tray: Partial<Record<Item, number>>): { ok: boolean; note: string } {
  const ids = (t: Partial<Record<Item, number>>) => ITEMS.map(x => x.id).filter(id => (t[id] ?? 0) > 0)
  const have = ids(tray), want = ids(order.tray)
  const extra = have.some(i => !want.includes(i)), missing = want.some(i => !have.includes(i))
  const note = have.some(i => order.soldOut.includes(i)) ? 'Há um item esgotado na bandeja.'
    : extra && missing ? 'Tem item trocado na bandeja.'
    : extra ? 'Há um item a mais na bandeja.'
    : missing ? 'Falta alguma coisa.'
    : want.some(i => tray[i] !== order.tray[i]) ? 'Confira a quantidade.' : ''
  return note ? { ok: false, note } : { ok: true, note: 'Pedido certo.' }
}
