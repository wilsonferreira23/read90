// Métricas do §11. Sem denominador, null; quem exibe decide o traço.
import type { Assistance, Modality, Outcome } from './types.ts'

/** Primeiras oportunidades, uma por apresentação. */
export function summarize(xs: readonly Outcome[]): { n: number; successes: number; autonomy: number | null; h0: number | null; pending: number } {
  const confirmed = xs.filter(x => x !== 'pending' && x !== 'invalid')
  const successes = confirmed.filter(x => x === 'pass').length
  const h0 = confirmed.filter(x => x !== 'assisted').length
  return {
    n: confirmed.length, successes, autonomy: confirmed.length ? successes / confirmed.length : null,
    h0: h0 ? successes / h0 : null, pending: xs.filter(x => x === 'pending').length,
  }
}

export type YieldPair = {
  /** habilidade + modalidade + coorte */
  id: string
  initial: Outcome
  after: Outcome | null
  /** Dias corridos entre a primeira falha e o teste. */
  days: number
  sameFamily: boolean
  minutes: number
}
export function delayedYield(pairs: readonly YieldPair[]): { passed: number; eligible: number; observed: number; coverage: number | null; perHour: number | null } {
  const target = [...new Map(pairs.map(p => [p.id, p])).values()].filter(p => p.initial === 'miss' || p.initial === 'assisted')
  const measured = target.filter(p => p.days >= 7 && p.days <= 14 && !p.sameFamily && p.after !== null && p.after !== 'pending' && p.after !== 'invalid')
  const minutes = target.reduce((n, x) => n + x.minutes, 0)
  const passed = measured.filter(p => p.after === 'pass').length
  const coverage = target.length ? measured.length / target.length : null
  return {
    passed, eligible: target.length, observed: measured.length, coverage,
    perHour: minutes > 0 && measured.length >= 10 && (coverage ?? 0) >= 0.8 ? (60 * passed) / minutes : null,
  }
}

export type WeeklyCandidate = {
  attemptId: string
  at: number
  /** Data local. */
  date: string
  modality: Modality
  skillId: string
  goal: string
  /** Tarefas equivalentes têm o mesmo tipo e dificuldade. */
  kind: string
  difficulty: number
  familyId: string
  assistance: Assistance
  prompt: string
  answer: string
  pass: boolean
}
export type WeeklyPair = { goal: string; difference: string; before: WeeklyCandidate; after: WeeklyCandidate }

/** Duas respostas reais equivalentes, de fontes e datas diferentes; null se não houver. */
export function weeklyPair(xs: readonly WeeklyCandidate[]): WeeklyPair | null {
  const sorted = [...xs].filter(x => x.answer.trim()).sort((a, b) => a.at - b.at || (a.attemptId < b.attemptId ? -1 : 1))
  // A resposta mais recente que tenha par; o antecedente é o mais antigo comparável.
  for (const after of sorted.toReversed()) {
    const before = sorted.find(x => x.date < after.date && x.familyId !== after.familyId && x.modality === after.modality && x.skillId === after.skillId
      && x.kind === after.kind && x.difficulty === after.difficulty && x.assistance === after.assistance)
    if (before) return { goal: after.goal, difference: difference(before, after), before, after }
  }
  return null
}

function difference(before: WeeklyCandidate, after: WeeklyCandidate): string {
  if (!before.pass && after.pass) return 'A primeira ainda não cumpria o pedido. A segunda cumpre.'
  if (before.pass && !after.pass) return 'A primeira cumpria o pedido. A segunda ainda não.'
  const words = (s: string) => s.trim().split(/\s+/).length
  const same = after.pass ? 'As duas cumprem o pedido.' : 'Nenhuma das duas cumpre o pedido ainda.'
  return `${same} Extensão: ${words(before.answer)} e ${words(after.answer)} palavras.`
}

export type WeeklyMeasure = {
  key: 'read' | 'accuracy' | 'write'
  /** Índice 0 é a semana dos treinos 1 a 7. Sem dado, null. */
  values: (number | null)[]
  /** As duas últimas semanas com dado não melhoraram sobre a anterior a cada uma. */
  stalled: boolean
}

export type ErrorRate = { /** Uma casa decimal. null: nenhum texto anotado por inteiro. */ rate: number | null; /** Só dos textos anotados por inteiro. */ words: number; annotated: number; texts: number }

/** 100 × soma dos erros ÷ soma das palavras. `errors` null: a anotação não veio completa, e o texto só conta na cobertura. */
export function errorRate(texts: readonly { words: number; errors: number | null }[]): ErrorRate {
  const full = texts.filter(t => t.errors !== null)
  const words = full.reduce((n, t) => n + t.words, 0), errors = full.reduce((n, t) => n + t.errors!, 0)
  return { rate: words ? Math.round(1000 * errors / words) / 10 : null, words, annotated: full.length, texts: texts.length }
}

/** Leitura: mediana de palavras por minuto. Acerto: porcentagem. Escrita: conselhos mostrados a cada 100 palavras; são no máximo dois por texto, então texto maior dá taxa menor e a série não conclui nada. */
export function weeklyMeasures(o: {
  reads: readonly { ordinal: number; words: number; ms: number }[]
  answers: readonly { ordinal: number; pass: boolean }[]
  drafts: readonly { ordinal: number; words: number; issues: number }[]
}): WeeklyMeasure[] {
  const week = (x: { ordinal: number }) => Math.floor((x.ordinal - 1) / 7)
  const weeks = Math.max(0, ...[...o.reads, ...o.answers, ...o.drafts].map(x => week(x) + 1))
  const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0)
  function measure<T extends { ordinal: number }>(key: WeeklyMeasure['key'], xs: readonly T[], of: (own: T[]) => number, decimals: number, better: 1 | -1, best: number | null): WeeklyMeasure {
    const by = Map.groupBy(xs, week)
    // Arredonda antes de comparar: a frase concorda com o que a tela mostra.
    const values = Array.from({ length: weeks }, (_, i) => { const own = by.get(i); return own ? Math.round(of(own) * 10 ** decimals) / 10 ** decimals : null })
    const [a, b, c] = values.filter(v => v !== null).slice(-3)
    // No melhor valor possível não há o que melhorar, e a frase não aparece.
    return { key, values, stalled: best !== null && c !== undefined && c !== best && (b! - a!) * better <= 0 && (c - b!) * better <= 0 }
  }
  return [
    measure('read', o.reads.filter(r => r.ms > 0 && r.words > 0), own => median(own.map(r => r.words / (r.ms / 60_000)))!, 0, 1, Infinity),
    measure('accuracy', o.answers, own => 100 * own.filter(a => a.pass).length / own.length, 0, 1, 100),
    measure('write', o.drafts.filter(d => d.words > 0), own => 100 * sum(own.map(d => d.issues)) / sum(own.map(d => d.words)), 1, -1, null),
  ]
}

/** Palavras que demonstram extensão: frase repetida conta uma vez, e trecho de sete palavras seguidas do texto lido não conta. */
export function ownLength(text: string, source: string): number {
  const flat = (s: string) => s.toLowerCase().split(/\s+/).map(w => w.replace(/[^\p{L}\p{N}']/gu, '')).filter(Boolean)
  const from = ` ${flat(source).join(' ')} `
  const sentences = new Map(text.split(/(?<=[.!?])\s+|\n+/).map(s => { const ws = flat(s); return [ws.join(' '), ws] as const }))
  return [...sentences.values()].reduce((n, ws) => {
    const copied = new Set<number>()
    for (let i = 0; i + 7 <= ws.length; i++) if (from.includes(` ${ws.slice(i, i + 7).join(' ')} `)) for (let k = i; k < i + 7; k++) copied.add(k)
    return n + ws.length - copied.size
  }, 0)
}

export type SpeedObservation = {
  at: number
  modality: Modality
  /** Leitura: palavras da passagem. Escrita: palavras da entrega. */
  words: number
  activeMs: number
  band: number
  genre: string
  /** Leitura: `readingIsValid`. Escrita: primeira entrega funcional sem ajuda nem colagem. */
  valid: boolean
}

export function readingIsValid(r: { reopened: boolean; assisted: boolean; correct: number; criticalCorrect: boolean }): boolean {
  return !r.reopened && !r.assisted && r.correct >= 3 && r.criticalCorrect
}

/** Leitura em palavras por minuto; escrita em segundos até a primeira entrega. Só com três comparáveis à mais recente. */
export function speedMedian(xs: readonly SpeedObservation[], modality: Modality): { median: number | null; n: number } {
  const valid = xs.filter(x => x.modality === modality && x.valid && x.activeMs > 0 && x.words > 0).sort((a, b) => a.at - b.at)
  const ref = valid.at(-1)
  if (!ref) return { median: null, n: 0 }
  const same = valid.filter(x => x.band === ref.band && x.genre === ref.genre && Math.abs(x.words - ref.words) <= 0.2 * Math.max(x.words, ref.words))
  if (same.length < 3) return { median: null, n: same.length }
  return { median: median(same.map(x => modality === 'READ' ? x.words / (x.activeMs / 60_000) : x.activeMs / 1000)), n: same.length }
}

export function median(xs: readonly number[]): number | null {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2
}
