// Como a pessoa escreve em inglês: palavra por palavra, com os erros que gente comete. Só para teste.
//
// Medido em 1.796 pessoas do Duolingo e conferido em 797 que ficaram fora (docs/laboratorio/ALUNO.md): dificuldade de cada tipo e de cada palavra,
// quanto a prática da forma ajuda, erro que se repete, diferença entre pessoas, ponto fraco de cada uma e dia ruim na frase.
// Dos estudos em cerebro.ts: lembrar ou não a palavra. Suposições minhas: RULE, HELP, a parte da correção e PASS.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { type Brain, isName, partsOf, transparent } from './cerebro.ts'
import { type Class, CLASSES, classOf } from './classes.ts'

const g = JSON.parse(readFileSync(join(import.meta.dirname, 'gente.json'), 'utf8')) as { base: number[]; forma: number[]; tipo: number[]; longa: number; cognato: number; erros: number; ultimo: number; tamanho: number; pessoa: number; frase: number; fraco: number; ajuste: number; palavras: Record<string, number> }
/** Suposição: lembrar a regra da aula ajuda nas palavras de gramática. REGRA=0 confere se um ganho depende disso. */
const RULE = Number(process.env.REGRA ?? 0.5)
/** Suposição: segunda tentativa, depois de ver o que errou, ou com pista. */
const HELP = 0.8
/** Montar com as palavras dadas: 4,6% de erro por palavra contra 14,1% digitando. */
const GIVEN = 1.2
/** Erro da frase sobe cerca de 2 pontos depois de 20 minutos seguidos. */
const TIRED = 0.004
/** Viu a resposta há pouco: acerta 62% das vezes no minuto seguinte, 0,72 sem contar o deslize. */
const FRESH = 0.72, MINUTES = 5
/** Passa com até 15% de palavras erradas: um erro em sete. Em frase curta, um erro reprova. */
export const PASS = 0.15
const WORD = /[A-Za-zÀ-ÿ]+(?:['’][A-Za-z]+)?/g
const sig = (x: number) => 1 / (1 + Math.exp(-x))
type Part = { unit: string; c: number; key: string; fix: number }
const parts = new Map<string, Part>()
const partOf = (w: string, before?: string): Part => {
  const at = `${w}|${before ?? ''}`, had = parts.get(at)
  if (had) return had
  const unit = partsOf(w)[0]!, c = CLASSES.indexOf(classOf(w, before)), low = w.toLowerCase()
  const p = { unit, c, key: `${low}/${c}`, fix: (g.palavras[unit + (c > 8 ? `/${c}` : '')] ?? 0) + (w.length > 7 ? g.longa : 0) + (transparent(unit) ? g.cognato : 0) }
  parts.set(at, p)
  return p
}
const SWAP: Partial<Record<Class, Record<string, string>>> = {
  preposição: { in: 'on', on: 'in', at: 'in', to: 'for', from: 'of', for: 'to', with: 'of', of: 'from', by: 'for', about: 'of' },
  possessivo: { his: 'your', her: 'your', their: 'your', your: 'his', my: 'mine', our: 'us' }, pronome: { he: 'she', she: 'he', him: 'he', them: 'they', they: 'he', this: 'that', these: 'this', we: 'us', me: 'I' },
}
/** O erro típico do tipo: some o que o português não tem, cai a terminação, troca a preposição. Vazio = a palavra faltou. */
function slip(w: string, p: Part): string {
  const c = CLASSES[p.c]!, low = w.toLowerCase()
  if (['be', 'auxiliar', 'a/an', 'the', 'ligação'].includes(c)) return /['’]t$/.test(w) ? 'not' : ''
  if (['-s verbo', 'plural', '-ing', '-ed'].includes(c)) return low === 'has' ? 'have' : p.unit !== low ? p.unit : low.replace(/(ing|ed|s)$/, '')
  const swap = SWAP[c]?.[low]
  return swap ?? (c === 'conteúdo' && w.length > 3 ? w.slice(0, -2) + w.at(-1)! + w.at(-2)! : '')
}
export type Wrong = { said: string; right: string; at: number }
export type Try = { text: string; wrong: Wrong[]; words: number }

export class Hand {
  private readonly typed = new Map<string, number>()
  private readonly missed = new Map<string, number>()
  private readonly last = new Map<string, number>()
  private readonly types = new Float64Array(CLASSES.length)
  private readonly able: number
  private readonly fresh = new Map<string, number>()
  private readonly weak: number[]
  private readonly brain: Brain
  private readonly rnd: () => number
  /** `who`: sorteio só do jeito da pessoa, igual em todas as versões do app. */
  constructor(brain: Brain, rnd: () => number, who: () => number) {
    this.brain = brain; this.rnd = rnd
    const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r())
    this.able = gauss(who) * g.pessoa; this.weak = CLASSES.map(() => gauss(who) * g.fraco); this.gauss = () => gauss(rnd)
  }
  private readonly gauss: () => number
  /** Acerto da palavra, já lembrada, antes do dia ruim. */
  private logit(p: Part, words: number, rule: number, extra: number): number {
    const c = p.c
    return g.base[c]! + g.forma[c]! * Math.log1p(this.typed.get(p.key) ?? 0) + g.tipo[c]! * Math.log1p(this.types[c]!) + p.fix + g.erros * Math.log1p(this.missed.get(p.key) ?? 0) + g.ultimo * (this.last.get(p.key) ?? 0)
      + g.tamanho * Math.log(words) + this.able + this.weak[c]! + g.ajuste + (c ? RULE * rule : 0) + extra
  }
  private split(key: string): { w: string; at: number; p: Part }[] {
    const all = [...key.matchAll(WORD)].map(m => ({ w: m[0], at: m.index }))
    return all.map((x, i) => ({ ...x, p: partOf(x.w, all[i - 1]?.w) })).filter(x => !isName(x.w))
  }
  /** A frase certa apareceu na tela. */
  show(text: string, now: number): void { for (const { p } of this.split(text)) this.fresh.set(p.unit, now) }
  /** Escreve a frase. `only`: na escada, reescreve só o que estava errado. `learn`: vê a correção depois. */
  write(key: string, now: number, o: { rule: number; help?: boolean; given?: boolean; only?: Wrong[]; learn: boolean; seen: Set<string> }): Try {
    const all = this.split(key), day = this.gauss() * g.frase, extra = day + (o.help ? HELP : 0) + (o.given ? GIVEN : 0) - TIRED * Math.min(60, this.brain.minutes), wrong: Wrong[] = []
    for (const { w, at, p } of all) {
      if (o.only && !o.only.some(x => x.at === at)) continue
      const knows = o.seen.has(p.unit) || now - (this.fresh.get(p.unit) ?? -Infinity) < MINUTES * 60_000 && this.rnd() < FRESH || this.brain.knows(o.given ? 'rec' : 'prod', p.unit, now), ok = knows && this.rnd() < sig(this.logit(p, all.length, o.rule, extra))
      if (!ok) wrong.push({ at, right: w, said: knows ? slip(w, p) : transparent(p.unit) ? `${w}o` : 'zzz' })
      if (o.given) { if (ok) this.add(p, 0.3); continue }
      if (ok) {
        this.add(p, 1); this.last.set(p.key, 0)
        this.brain.strengthen('prod', p.unit, now, 0.6); this.brain.strengthen('rec', p.unit, now, 0.6)
      } else {
        this.missed.set(p.key, (this.missed.get(p.key) ?? 0) + 1); this.last.set(p.key, 1)
        if (o.learn) this.add(p, 0.5)
        if (knows) this.brain.strengthen('prod', p.unit, now, 0.6); else this.brain.forget('prod', p.unit, now)
      }
    }
    let text = '', from = 0
    for (const x of wrong) { text += key.slice(from, x.at) + x.said; from = x.at + x.right.length }
    const said = (text + key.slice(from)).replace(/\s+/g, ' ').replace(/ ([.,?!])/g, '$1').trim()
    // Faltou tudo: a pessoa ainda escreve alguma coisa, porque o app não aceita resposta vazia.
    return { text: /[A-Za-z]/.test(said) ? said : 'zzz', wrong, words: all.length }
  }
  private add(p: Part, n: number): void { this.typed.set(p.key, (this.typed.get(p.key) ?? 0) + n); this.types[p.c] = this.types[p.c]! + n }
  /** Sem sorteio: parte das palavras certas e chance de a frase passar, sem ajuda e descansado. */
  expect(key: string, now: number, rule: number, seen: Set<string>): { words: number; pass: number } {
    const all = this.split(key)
    if (!all.length) return { words: 1, pass: 1 }
    let words = 0, pass = 0
    // Três dias possíveis, com os pesos de Gauss-Hermite.
    for (const [x, weight] of [[-Math.sqrt(3), 1 / 6], [0, 2 / 3], [Math.sqrt(3), 1 / 6]] as const) {
      let left = [1]
      for (const { p } of all) {
        const ok = (seen.has(p.unit) ? 1 : this.brain.recall('prod', p.unit, now)) * sig(this.logit(p, all.length, rule, x * g.frase))
        words += weight * ok / all.length
        const next = Array<number>(left.length + 1).fill(0)
        left.forEach((v, i) => { next[i] = next[i]! + v * ok; next[i + 1] = next[i + 1]! + v * (1 - ok) })
        left = next
      }
      pass += weight * left.slice(0, Math.floor(PASS * all.length) + 1).reduce((a, b) => a + b, 0)
    }
    return { words, pass }
  }
}
