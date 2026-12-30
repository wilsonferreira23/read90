// Memória de um aluno sintético que começa sem inglês. Só para teste: nada daqui entra no app nem no perfil.
//
// Base em estudos com pessoas:
// - Estudar uma palavra: 60,1% do sentido e 58,5% da forma na hora; 39,4% e 25,1% no teste tardio (Webb, Yanagisawa e Uchihara, 2020).
// - Só ler, sem estudar: 17% na hora e 15% no tardio, em média de vários encontros (Webb, Uchihara e Yanagisawa, 2023).
// - Esquecimento e efeito das revisões: FSRS-6 com os pesos padrão, ajustados em coleções de usuários do Anki.
// Suposições minhas: ganho por encontro isolado, diferença entre os dois alunos, cansaço e curva de compreensão.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { default_w, fsrs } from 'ts-fsrs'
import { inflections } from '../../src/content/vocab/inflect.ts'
import { createVocab } from '../../src/content/vocab/index.ts'
import { ngslLemmas } from './ngsl.ts'

const { model } = fsrs({ enable_fuzz: false, enable_short_term: false })
const advance = (memory: { stability: number; difficulty: number } | null, elapsedDays: number, rating: 1 | 3) => model.step({ memoryState: memory, elapsedDays, rating })
const DECAY = default_w[20]!, FACTOR = 0.9 ** (-1 / DECAY) - 1
const DAY = 86_400_000
/** Escrever de memória some mais rápido que reconhecer: calibrado para 58,5% → perto de 25-30% em duas semanas. */
const FORM_STABILITY = 0.1

export type Person = {
  /** Chance de fixar ao estudar uma vez. Média dos estudos: 0,60. */
  encode: number
  /** Quanto a memória dura em relação à média. */
  lasting: number
  /** Chance de pegar o sentido de palavra desconhecida num único encontro em texto. */
  pickup: number
  /** Chance de perceber uma palavra parecida com o português. */
  cognate: number
  /** Quantas vezes mais rápido a atenção cai no treino. */
  tires?: number
}
type Trace = { s: number; d: number; at: number }
export type Unit = 'rec' | 'prod' | 'skill'

const vocab = createVocab()

/** Só palavras de verdade (v-, g-): bloco pronto (c-) e falso cognato (f-) não mudam a lista, igual em todas as versões; por isso as acrescentadas depois da 2.9 também ficam fora. */
export const plainWords = Array.from({ length: 89 }, (_, i) => vocab.words(i + 1)).flat().filter(w => /^[vg]-/.test(w.id) && w.early !== 'added')

/** Forma regular → lema; forma irregular ou com sentido próprio (building = prédio) é outra unidade, que precisa ser aprendida. */
const lemmas = [...new Set([...plainWords.map(w => w.lemma), ...ngslLemmas])]
const base = new Map<string, string>(lemmas.map(l => [l, l]))
/** De close se deduz closed; de build não se deduz o prédio. */
const opaque = (f: string) => /(ing|s)$/.test(f) || ['pleased', 'united', 'later'].includes(f)
const regular = (l: string, f: string) => f.startsWith(l.slice(0, Math.max(2, l.length - 1))) && /(s|ing|ed|d|er|est)$/.test(f) && (vocab.gloss(f) === vocab.gloss(l) || !opaque(f))
for (const l of lemmas) for (const f of inflections(l)) if (!base.has(f)) base.set(f, regular(l, f) ? l : f)
/** Unidade de uma palavra sem apóstrofo. */
export const unitOf = (raw: string): string => {
  const w = raw.toLowerCase(), known = base.get(w), sense = vocab.gloss(w)
  if (known) return known
  for (const [end, put] of [['ies', 'y'], ['es', ''], ['s', ''], ['ied', 'y'], ['ed', ''], ['ed', 'e'], ['ing', ''], ['ing', 'e'], ['ly', '']] as const) {
    const stem = w.slice(0, -end.length) + put
    // Sentido diferente = outra palavra: his não é hi + s.
    if (w.length > end.length + 2 && w.endsWith(end) && !w.endsWith('ss') && (sense ? vocab.gloss(stem) === sense : base.has(stem))) return base.get(stem) ?? stem
  }
  return w
}
/** Contração = palavra + terminação, cada uma aprendida uma vez: quem sabe you e 'll lê you'll. */
export const partsOf = (raw: string): string[] => {
  const w = raw.toLowerCase().replaceAll('’', "'"), m = /^(?!(?:won't|let's|o'clock)$)(.+?)(n't|'[a-z]+)$/.exec(w)
  return m ? [unitOf(w === "can't" ? 'can' : m[1]!), m[2]!] : [w.includes("'") ? w : unitOf(w)]
}
export const SUFFIX: Record<string, string> = { "n't": 'não', "'s": 'é, está; ou de (posse)', "'m": 'sou, estou', "'re": 'é, são, está, estão', "'ll": 'futuro (vou, vai)', "'ve": 'auxiliar have (tenho feito)', "'d": 'faria, gostaria; ou tinha', "let's": 'vamos', "won't": 'não vai', "o'clock": 'horas em ponto' }
export const tokens = (text: string): string[] => text.match(/[A-Za-zÀ-ÿ]+(?:['’][A-Za-z]+)?/g) ?? []
/** Maiúscula no meio da frase e fora do dicionário: nome próprio. */
export const isName = (t: string): boolean => /^[A-Z]/.test(t) && t !== 'I' && !base.has(t.toLowerCase()) && !vocab.gloss(t)
export const units = (text: string): string[] => tokens(text).filter(t => !isName(t)).flatMap(partsOf)

/**
 * Parecida com o português: marcada no acervo ou com pelo menos 75% das letras iguais ao sentido.
 * A lista foi tirada da versão base e vale para todas: quem percebe "importance" não depende de o app ter explicado a palavra.
 */
const alike = new Set(JSON.parse(readFileSync(join(import.meta.dirname, 'transparentes.json'), 'utf8')) as string[])
export const transparent = (u: string): boolean => alike.has(u)

export class Brain {
  readonly p: Person
  private readonly rnd: () => number
  readonly traces: Record<Unit, Map<string, Trace>> = { rec: new Map(), prod: new Map(), skill: new Map() }
  /** Quem percebe um cognato percebe sempre: não se sorteia de novo a cada frase. */
  private readonly sees = new Map<string, boolean>()
  /** Uma leitura de passagem por palavra e por data já fez o que podia fazer. */
  private seenToday = new Set<string>()
  minutes = 0
  constructor(p: Person, rnd: () => number) { this.p = p; this.rnd = rnd }
  newDay(): void { this.seenToday = new Set(); this.minutes = 0 }

  recall(kind: Unit, u: string, now: number): number {
    const t = this.traces[kind].get(u)
    const r = t ? (1 + FACTOR * Math.max(0, now - t.at) / DAY / t.s) ** -DECAY : 0
    return kind === 'rec' && this.cognate(u) ? 1 : r
  }
  cognate(u: string): boolean {
    if (!transparent(u)) return false
    if (!this.sees.has(u)) this.sees.set(u, this.rnd() < this.p.cognate)
    return this.sees.get(u)!
  }
  knows(kind: Unit, u: string, now: number): boolean { return this.rnd() < this.recall(kind, u, now) }
  /** Atenção cai ao longo do treino: perto de 30% a menos depois de 95 min. */
  private focus(): number { return Math.max(0.6, 1 - this.minutes * 0.003 * (this.p.tires ?? 1)) }

  /** Tenta gravar algo novo ou esquecido. Quem já soube reaprende com mais facilidade. */
  study(kind: Unit, u: string, now: number, chance = this.p.encode): boolean {
    const had = this.traces[kind].get(u)
    if (this.rnd() >= Math.min(0.95, chance * this.focus() * (had ? 1.3 : 1))) return false
    const first = advance(null, 0, 3), s = first.stability * this.p.lasting * (kind === 'prod' ? FORM_STABILITY : 1)
    this.traces[kind].set(u, had ? { s: Math.max(s, had.s * 0.5), d: had.d, at: now } : { s, d: first.difficulty, at: now })
    return true
  }
  /** Lembrou: a memória fica mais forte, e mais ainda se já estava quase esquecida. `weight` < 1 = só reconheceu ao ler. */
  strengthen(kind: Unit, u: string, now: number, weight = 1): void {
    const t = this.traces[kind].get(u)
    if (!t) return
    const days = (now - t.at) / DAY
    if (days >= 0.5) {
      const next = advance({ stability: t.s, difficulty: t.d }, days, 3)
      t.s += Math.max(0, next.stability - t.s) * weight * Math.min(1.2, this.p.lasting)
      t.d = next.difficulty
    }
    t.at = now
  }
  forget(kind: Unit, u: string, now: number): void {
    const t = this.traces[kind].get(u)
    if (!t) return
    const next = advance({ stability: t.s, difficulty: t.d }, Math.max(0, (now - t.at) / DAY), 1)
    t.s = Math.min(t.s, next.stability)
    t.d = next.difficulty
  }

  /** Lê um texto. Devolve a parte das palavras que entendeu. */
  read(text: string, now: number, chance = this.p.pickup): number {
    const all = units(text)
    let hit = 0
    for (const u of all) {
      const known = this.knows('rec', u, now)
      if (known) hit++
      if (this.seenToday.has(u)) continue
      this.seenToday.add(u)
      if (known) this.strengthen('rec', u, now, 0.3)
      else this.study('rec', u, now, chance)
    }
    return all.length ? hit / all.length : 1
  }
  /** Modelo ou correção com a tradução ao lado: atenção na frase inteira, menos que no estudo de uma palavra só. */
  explain(text: string, now: number): void {
    for (const u of new Set(units(text))) {
      if (this.knows('rec', u, now)) this.strengthen('rec', u, now, 0.3)
      else this.study('rec', u, now, this.p.encode * 0.4)
      if (!this.knows('prod', u, now)) this.study('prod', u, now, this.p.encode * 0.25)
    }
  }
}

/** Chance de entender um pedido conforme as palavras conhecidas; quase linear, sem salto (Schmitt, Jiang e Grabe, 2011). */
export function comprehension(cover: number): number {
  const points = [[0, 0.05], [0.5, 0.2], [0.8, 0.45], [0.9, 0.6], [0.95, 0.72], [1, 0.9]] as const
  const i = Math.max(1, points.findIndex(([x]) => cover <= x)), [x0, y0] = points[i - 1]!, [x1, y1] = points[i]!
  return y0 + (y1 - y0) * (cover - x0) / (x1 - x0)
}
