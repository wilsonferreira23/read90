// Explicação visual: quadros de uma frase, com a identidade de cada palavra. Puro: sem tela, sem banco (docs/EXPLICACOES.md).

/** new: o que muda, em azul. why: a pista que decide, sublinhada. here: o trecho em foco; o resto recua. */
export type Mark = 'new' | 'why' | 'here' | null
const PENS = { '{': 'new', '<': 'why', '[': 'here' } as const, SHUT = { new: ['{', '}'], why: ['<', '>'], here: ['[', ']'] } as const
/** `enters`: não existia no quadro anterior. `leaves`: não existe no próximo. */
export type Part = { text: string; mark: Mark; enters: boolean; leaves: boolean }
/** O mesmo `id` em dois quadros é a mesma palavra, mesmo repetida, deslocada ou com outra terminação. `gap`: lacuna. */
export type Token = { id: number; parts: Part[]; gap: boolean }
export type Frame = Token[]
/** Desenho que acompanha a frase: um ponto e um objeto, ou uma linha do tempo com o trecho em azul de 0 a 1. */
export type Place = 'in' | 'on' | 'wall' | 'at' | 'under' | 'between' | 'behind' | 'next to'
export type Drawing = Place | { span?: [number, number]; marks: [at: number, label: string][] }

type Chars = { text: string; marks: Mark[] }
/** `I have a{n} <o>ld phone.` vira palavras com marcas por letra. */
export function parseFrame(source: string): Chars[] {
  const out: Chars[] = []
  let mark: Mark = null, open = false
  for (const ch of source) {
    if (ch in PENS) mark = PENS[ch as keyof typeof PENS]
    else if (/[}>\]]/.test(ch)) mark = null
    else if (/\s/.test(ch)) open = false
    else {
      if (!open) out.push({ text: '', marks: [] })
      open = true
      out.at(-1)!.text += ch
      out.at(-1)!.marks.push(mark)
    }
  }
  return out
}
export const plainFrame = (source: string) => source.replace(/[{}<>[\]]/g, '')
const isGap = (w: Chars) => /^_+[.,!?]?$/.test(w.text)
export const bareWord = (s: string) => s.toLowerCase().replace(/[’‘]/g, "'").replace(/^[^\p{L}\p{N}$]+|[^\p{L}\p{N}%]+$/gu, '')

/** Pares [i, j] da maior sequência comum. */
export function common(a: string[], b: string[]): [number, number][] {
  const t = Array.from({ length: a.length + 1 }, () => Array.from({ length: b.length + 1 }, (): number => 0))
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) t[i]![j] = a[i] && a[i] === b[j] ? t[i + 1]![j + 1]! + 1 : Math.max(t[i + 1]![j]!, t[i]![j + 1]!)
  const out: [number, number][] = []
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i] && a[i] === b[j] && t[i]![j] === t[i + 1]![j + 1]! + 1) out.push([i++, j++])
    else if (t[i + 1]![j]! >= t[i]![j + 1]!) i++
    else j++
  }
  return out
}
/** Letras iguais no começo e no fim, sem se cruzarem. */
function edges(a: string, b: string): [head: number, tail: number] {
  const max = Math.min(a.length, b.length)
  let head = 0, tail = 0
  while (head < max && a[head] === b[head]) head++
  while (tail < max - head && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail++
  return [head, tail]
}

/** As mesmas pontas, só quando é a mesma palavra em outra forma: `call` e `called`, mas não `in` e `on`. */
function kin(a: string, b: string): [head: number, tail: number] {
  const [head, tail] = edges(a, b), [x, y] = [a, b].map((w) => w.replace(/_/g, '')) as [string, string], short = Math.min(x.length, y.length)
  // De uma letra só, valem `a` e `an`, `I` e `I'm`. O I de `It` é outra palavra.
  if (short === 1 && x !== y && !/^(?:an?|.'.+)$/i.test(x.length > y.length ? x : y)) return [0, 0]
  return head + tail >= short - 1 && head + tail > short / 2 ? [head, tail] : [0, 0]
}

/** Qual palavra de `a` cada palavra de `b` continua: a mesma, a que mudou de lugar, a lacuna que ela preenche ou a que ela substitui. */
function follow(a: Chars[], b: Chars[]): Map<number, number> {
  const ka = a.map((w) => isGap(w) ? '' : bareWord(w.text)), kb = b.map((w) => isGap(w) ? '' : bareWord(w.text))
  const from = new Map<number, number>(common(ka, kb).map(([i, j]) => [j, i])), used = new Set(from.values())
  const link = (j: number, i: number) => { from.set(j, i); used.add(i) }
  kb.forEach((w, j) => { if (!from.has(j) && w) { const i = ka.findIndex((x, k) => x === w && !used.has(k)); if (i >= 0) link(j, i) } })
  // Sobras do mesmo trecho: a lacuna primeiro, depois a palavra de mesmo começo, depois a ordem.
  const stretch = (j: number) => { let p = j; while (p >= 0 && !from.has(p)) p--; let n = j; while (n < b.length && !from.has(n)) n++; return [p < 0 ? -1 : from.get(p)!, n >= b.length ? a.length : from.get(n)!] as const }
  for (const fits of [
    (i: number) => isGap(a[i]!),
    (i: number, j: number) => !!ka[i] && !!kb[j] && ka[i]![0] === kb[j]![0],
    (i: number, j: number) => isGap(b[j]!) || !isGap(a[i]!),
  ]) for (let j = 0; j < b.length; j++) {
    if (from.has(j)) continue
    const [lo, hi] = stretch(j)
    for (let i = lo + 1; i < hi; i++) if (!used.has(i) && fits(i, j)) { link(j, i); break }
  }
  return from
}

/** Quadros com identidade: cada um continua o anterior. */
export function buildFrames(sources: string[]): Frame[] {
  let next = 0
  const frames: { words: Chars[]; ids: number[]; from: Map<number, number> }[] = []
  for (const s of sources) {
    const words = parseFrame(s), last = frames.at(-1), from = last ? follow(last.words, words) : new Map<number, number>()
    frames.push({ words, from, ids: words.map((_, j) => from.has(j) ? last!.ids[from.get(j)!]! : next++) })
  }
  return frames.map((f, n) => {
    const after = frames[n + 1], back = new Map([...after?.from ?? []].map(([j, i]) => [i, j]))
    return f.words.map((w, j): Token => {
      const before = n && f.from.has(j) ? frames[n - 1]!.words[f.from.get(j)!]!.text : null, then = back.has(j) ? after!.words[back.get(j)!]!.text : null
      const [h1, t1] = before === null ? [0, 0] : kin(before, w.text), [h2, t2] = then === null ? [0, 0] : kin(w.text, then)
      const parts: Part[] = []
      w.text.split('').forEach((ch, k) => {
        const part: Part = { text: ch, mark: w.marks[k]!, enters: n > 0 && !(k < h1 || k >= w.text.length - t1), leaves: !!after && !(k < h2 || k >= w.text.length - t2) }
        const p = parts.at(-1)
        // Onde algo entrou ou saiu no meio da palavra, as duas pontas andam separadas: `ha|ve|d` e `ha|d`.
        if (p && k !== h1 && k !== h2 && p.mark === part.mark && p.enters === part.enters && p.leaves === part.leaves) p.text += ch
        else parts.push(part)
      })
      return { id: f.ids[j]!, parts, gap: isGap(w) }
    })
  })
}

/** Trecho em que duas frases diferem. `said`: o que estava lá; `at`: posição do que ficou no lugar, na frase certa. */
export type Change = { said: string; at: [number, number]; kind: 'swap' | 'missing' | 'extra' | 'moved' }
const spans = (s: string) => [...s.matchAll(/\S+/g)].map((m) => ({ text: m[0], at: m.index, bare: bareWord(m[0]) })).filter((w) => w.bare)
export function changes(from: string, to: string): Change[] {
  const a = spans(from), b = spans(to), pairs = [...common(a.map((w) => w.bare), b.map((w) => w.bare)), [a.length, b.length] as [number, number]]
  const out: Change[] = []
  let i = 0, j = 0
  for (const [x, y] of pairs) {
    if (x > i || y > j) {
      const said = a.slice(i, x).map((w) => w.bare).join(' '), here = b.slice(j, y)
      // Palavra que sobrou: o alvo é a vizinhança dela, porque nada ficou no lugar.
      const first = here[0] ?? b[Math.max(0, j - 1)], last = here.at(-1) ?? b[Math.min(b.length - 1, y)]
      if (first && last) out.push({ said, at: [first.at, last.at + last.text.length], kind: !here.length ? 'extra' : said ? 'swap' : 'missing' })
    }
    i = x + 1; j = y + 1
  }
  const lost = new Set(out.flatMap((c) => c.kind === 'extra' ? c.said.split(' ') : []))
  return out.map((c) => c.kind === 'missing' && spans(to.slice(...c.at)).some((w) => lost.has(w.bare)) ? { ...c, kind: 'moved' as const } : c)
}

/** Marca na frase o que mudou e o porquê; em palavra da mesma família, só as letras novas. */
export function markSentence(sentence: string, news: { at: [number, number]; from: string }[], why: [number, number] | null, here: [number, number] | null = null): string {
  const marks = Array.from({ length: sentence.length }, (): Mark => null)
  if (here) marks.fill('here', ...here)
  if (why) for (let i = why[0]; i < why[1]; i++) if (/[\p{L}\p{N}' $:-]/u.test(sentence[i]!)) marks[i] = 'why'
  for (const { at: [s, e], from } of news) {
    const text = sentence.slice(s, e), clean = text.replace(/[.,!?;:]+$/, ''), [head, tail] = from && !clean.includes(' ') && clean.length > from.length ? kin(from.toLowerCase(), clean.toLowerCase()) : [0, 0]
    for (let i = s + head; i < s + clean.length - tail; i++) marks[i] = 'new'
  }
  let out = '', now: Mark = null
  for (let i = 0; i <= sentence.length; i++) {
    const m = marks[i] ?? null
    if (m !== now) { out += (now ? SHUT[now][1] : '') + (m ? SHUT[m][0] : ''); now = m }
    out += sentence[i] ?? ''
  }
  return out
}

/** Metade das palavras é igual: dá para mostrar uma frase virando a outra. */
export const alike = (a: string, b: string) => { const x = spans(a).map((w) => w.bare), y = spans(b).map((w) => w.bare); return common(x, y).length >= Math.max(x.length, y.length) / 2 }
/** Uma frase virando a outra, com o que mudou em azul. */
export const pairFrames = (from: string, to: string): Frame[] => buildFrames([from, markSentence(to, changes(from, to).filter((e) => e.kind !== 'extra').map((e) => ({ at: e.at, from: e.said })), null)])

// ---------- Quanto explicar ----------
export type Level = 0 | 1 | 2 | 3
/** Uma prática anterior do mesmo conceito, da mais antiga para a mais nova. */
export type Past = {
  /** null: só viu o exemplo, sem responder. */
  pass: boolean | null
  /** Sem pista, sem dúvida e na primeira tentativa. */
  alone: boolean
  familyId: string
  level: Level | null
  /** Pediu outra explicação ou perguntou ao professor. */
  lost: boolean
  daysAgo: number
}
/** Depois deste intervalo sem praticar, quem erra revê a demonstração inteira, mesmo tendo dominado. */
const FADED = 14
/**
 * 0: só confirma. 1: destaque e uma frase. 2: demonstração inteira. 3: outra abordagem.
 * Ver a explicação nunca conta como acerto: só `pass` e `alone` contam.
 */
export function levelFor(past: Past[], now: { pass: boolean; alone: boolean }): Level {
  const tried = past.filter((p) => p.pass !== null), last = tried.at(-1)
  const mastered = new Set(tried.filter((p) => p.pass && p.alone).map((p) => p.familyId)).size >= 2 && !!last?.pass
  if (now.pass) return mastered && now.alone ? 0 : past.length ? 1 : 2
  if (mastered) return last!.daysAgo < FADED ? 1 : 2
  const recent = past.slice(-4)
  // Já viu a demonstração e errou de novo, ou pediu outra: repetir o mesmo não ajuda.
  return recent.some((p) => (p.level ?? 0) >= 2) && (recent.filter((p) => p.pass === false).length >= 2 || recent.some((p) => p.lost)) ? 3 : 2
}
