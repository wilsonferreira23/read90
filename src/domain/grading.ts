// Correção local e aplicação da rubrica (§9). Nunca usa distância ortográfica como veredito.
import type { Item, Score, Verdict } from './types.ts'

export type Locale = 'pt-BR' | 'en-US' | 'value'
/** rubric-2: na escrita livre, fato crítico ausente reprova. Vale a versão gravada na apresentação; as antigas não têm e seguem a primeira. */
export const RUBRIC_VERSION = 'rubric-2'
export const LEGACY_RUBRIC = 'rubric-1'

// ---------- Normalização ----------
const units = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
const tens = ['twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']
const unidades = ['zero', 'um', 'dois', 'tres', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove']
const dezenas = ['vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa']
const en = new Map<string, number>([...units.map((w, i) => [w, i] as const), ...tens.map((w, i) => [w, 20 + 10 * i] as const)])
const pt = new Map<string, number>([...unidades.map((w, i) => [w, i] as const), ...dezenas.map((w, i) => [w, 20 + 10 * i] as const), ['uma', 1], ['duas', 2], ['catorze', 14], ['cem', 100]])

const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').normalize('NFC')

function numbers(s: string, words: Map<string, number>, joiner: string): string {
  const w = [...words.keys()].join('|')
  return s.replace(new RegExp(`(?<![\\p{L}\\p{N}'])(${w})(?:${joiner}(${w}))?(?![\\p{L}\\p{N}'])`, 'gu'), (all, a: string, b?: string) => {
    const x = words.get(a)!
    if (!b) return String(x)
    const y = words.get(b)!
    return x >= 20 && x < 100 && y > 0 && y < 10 ? String(x + y) : all.replace(a, String(x)).replace(new RegExp(b + '$'), String(y))
  })
}

const clock = (h: number, m: number, period: 'am' | 'pm' | null): string => {
  if (period === 'am' && h === 12) h = 0
  if (period === 'pm' && h < 12) h += 12
  const known = period !== null || h > 12 || h === 0
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}${known ? '' : '?'}`
}

/** Horas viram HH:MM; sem manhã/tarde declarada, HH:MM? (o período não é presumido). */
function times(s: string): string {
  const ok = (h: number, m: number) => h <= 24 && m <= 59
  s = s.replace(/\b(noon|midday|meio[- ]dia)( e meia)?\b/g, (_, _w, half) => half ? '12:30 pm' : '12 pm')
    .replace(/\b(midnight|meia[- ]noite)( e meia)?\b/g, (_, _w, half) => half ? '12:30 am' : '12 am')
    .replace(/\bhalf past (\d{1,2})\b/g, '$1:30').replace(/\b(?:a )?quarter past (\d{1,2})\b/g, '$1:15')
    .replace(/\b(?:a )?quarter to (\d{1,2})\b/g, (_, h) => `${(Number(h) + 11) % 12 || 12}:45`)
    .replace(/\b(\d{1,2})( horas?)? e meia\b/g, '$1:30')
    .replace(/\b(\d{1,2}) horas? e (\d{1,2})( minutos)?\b/g, (_, h, m) => `${h}:${m.padStart(2, '0')}`)
  const period = '(?: ?(a\\.?m\\b\\.?|p\\.?m\\b\\.?)| (?:in the|da|de) (morning|manha|madrugada|afternoon|tarde|evening|noite)\\b| at (night)\\b)?'
  return s.replace(new RegExp(`(?<![\\d:.,$])(\\d{1,2})(?::(\\d{2})| ?h(?:rs?)? ?(\\d{2})?(?![\\p{L}\\d])| horas\\b| o'?clock\\b)?${period}(?![\\d:])`, 'gu'),
    (all, h: string, m1?: string, m2?: string, ap?: string, part?: string, night?: string) => {
      const hour = Number(h), min = Number(m1 ?? m2 ?? 0)
      const word = ap ? (ap[0] === 'a' ? 'manha' : 'tarde') : part ?? night
      if (all === h || !ok(hour, min)) return all
      if (hour > 12 || !word) return clock(hour % 24, min, null)
      if (['morning', 'manha', 'madrugada'].includes(word)) return clock(hour, min, 'am')
      return clock(hour, min, hour === 12 && ['noite', 'night'].includes(word) ? 'am' : 'pm')
    })
}

export function contractions(s: string): string {
  return s.replace(/\bcan't\b/g, 'can not').replace(/\bcannot\b/g, 'can not').replace(/\bwon't\b/g, 'will not').replace(/\bshan't\b/g, 'shall not')
    .replace(/n't\b/g, ' not').replace(/\blet's\b/g, 'let us').replace(/\bi'm\b/g, 'i am')
    .replace(/'re\b/g, ' are').replace(/'ve\b/g, ' have').replace(/'ll\b/g, ' will')
    // 's e 'd são ambíguos (is/has, had/would): só pronomes viram "is"; se era "has", a igualdade falha e vai para julgamento.
    .replace(/\b(it|he|she|that|what|where|who|there|here)'s\b/g, '$1 is')
}

/**
 * Forma canônica para igualdade. Preserva negação, números, tempo, vírgulas com função e interrogação.
 * Em português e em valores, acentos não distinguem respostas.
 */
export function normalize(text: string, locale: Locale): string {
  let s = text.normalize('NFKC').toLowerCase().replace(/[‘’‛`´]/g, "'").replace(/[“”„«»"]/g, '').replace(/[‐‑‒–—]/g, '-').replace(/\s+/g, ' ').trim()
  if (locale !== 'en-US') s = fold(s)
  if (locale !== 'pt-BR') s = numbers(s, en, '[- ]')
  if (locale !== 'en-US') s = numbers(s, pt, ' e ')
  s = times(s)
  if (locale !== 'pt-BR') s = contractions(s)
  return s.replace(/^(yesterday|today|tomorrow|last \w+|ontem|hoje|amanha),/, '$1')
    .replace(/[.!…]+(?=\s|$)/g, '.').replace(/\.(?=\s*$)/, '').replace(/\s+([,.?;:])/g, '$1').replace(/\s+/g, ' ').trim()
}

// ---------- Valores ----------
type Value = { n: number; minute: number; time: boolean; known: boolean }
// Sem o inglês "no": em português, "no portão 12" é só preposição.
const negation = /(?<!\p{L})(nao|not|never|nunca|nem|sem|without|except|exceto|ou|or|n't)(?!\p{L})/u
const filler = new Set('a o as os ao aos e é eh sao da de do das dos na no nas nos em para pra pro as the is are it at in on to for by of its will be das ate he'.split(' '))

function values(normalized: string): { found: Value[]; rest: string[] } {
  const found: Value[] = []
  const rest = normalized.replace(/(\d{2}):(\d{2})(\?)?|\d+(?:[.,]\d+)*/g, (all, h?: string, m?: string, q?: string) => {
    if (h) found.push({ n: Number(h), minute: Number(m), time: true, known: !q })
    else {
      const raw = all.replace(/[^\d.,]/g, '')
      const plain = /^[1-9]\d{0,2}([.,]\d{3})+$/.test(raw) ? raw.replace(/[.,]/g, '') : raw.replace(',', '.')
      found.push({ n: Number(plain), minute: 0, time: false, known: false })
    }
    return ' '
  })
  return { found, rest: rest.split(/[^\p{L}%]+/u).filter(w => w && !filler.has(w) && w !== 'r') }
}

/** null = o período do dia ficou ambíguo. */
function sameValue(a: Value, b: Value): boolean | null {
  if (a.n === b.n && a.minute === b.minute) return true
  if (!(a.time || b.time) || a.minute !== b.minute || a.n % 12 !== b.n % 12) return false
  // "às 4" para 16:00 é natural em português; "21h" para um texto que só diz "nine" não é decidível aqui.
  const [key, answer] = [a, b]
  return key.known && !answer.known ? true : key.known && answer.known ? false : null
}

function gradeValue(item: Item, text: string): Score | null {
  const answer = normalize(text, 'value')
  if (negation.test(answer)) return null
  const { found, rest } = values(answer)
  const keys = [...item.private.examples, ...(item.private.examples.length ? [] : item.private.facts.map(f => f.meaningPt))].map(k => values(normalize(k, 'value')))
    // Chaves como "nenhuma" ou "950 dólares" valem por igualdade; a comparação de valor usa as numéricas puras.
    .filter(k => k.found.length === 1 && !k.rest.length)
  if (found.length !== 1 || !keys.length) return null
  // Palavras fora da pergunta ("semanas" para "quantos dias") podem mudar o sentido.
  const context = new Set(normalize([item.public.instructionPt, item.public.passageEn, item.public.stimulus].join(' '), 'value').split(/[^\p{L}%]+/u))
  if (rest.some(w => !context.has(w))) return null
  const verdicts = keys.map(k => sameValue(k.found[0]!, found[0]!))
  if (verdicts.includes(true)) return full
  return verdicts.includes(null) ? null : miss(item)
}

// ---------- Correção fechada ----------
const full: Score = Object.freeze({ score: 100, pass: true, targetObserved: true, critical: false })
const zero: Score = Object.freeze({ score: 0, pass: false, targetObserved: false, critical: false })
const miss = (item: Item): Score => ({ ...zero, critical: item.private.facts.some(f => f.critical) })

/** "Ainda não sei" e desistência: vale zero, sem contradição. */
export const unknownScore = (): Score => ({ ...zero })

/** null = precisa de julgamento semântico. */
export function gradeClosed(item: Item, text: string): Score | null {
  if (!text.trim()) return null
  const { responseLocale: locale, options, stimulus } = item.public
  const { examples, exhaustive, target } = item.private
  // Quando a forma escrita é o próprio alvo, caixa e pontuação contam.
  if (/mai[uú]scul|pontua[cç]/i.test(target)) return examples.some(e => e.trim() === text.trim()) ? { ...full } : null
  const answer = normalize(text, locale)
  const keys = examples.map(e => normalize(e, locale))
  // Igual ao exemplo cumpre o pedido; se usou a forma opcional do dia, só a leitura do texto diz.
  if (keys.includes(answer)) return { ...full, targetObserved: item.private.rubric === 'writing' ? null : true }

  if (options.length) {
    if (options.some(o => normalize(o, locale) === answer)) return miss(item)
    return null
  }
  if (locale === 'value') return gradeValue(item, text)
  if (locale === 'en-US' && looksPortuguese(text) === 'pt') return { ...zero }
  const gap = /_{2,}|\[\.\.\.\]/
  if (stimulus && gap.test(stimulus)) {
    // A frase inteira com a lacuna preenchida vale tanto quanto o termo sozinho.
    if (examples.some(e => normalize(stimulus.replace(gap, e), locale) === answer)) return { ...full }
    if (answer.split(' ').length > Math.max(0, ...keys.map(k => k.split(' ').length)) + 1) return null
  }
  return exhaustive && examples.length ? { ...zero } : null
}

// ---------- Parecer ----------
const weights = { task: 35, clarity: 25, grammar: 20, vocabulary: 10, register: 10 } as const
export class VerdictError extends Error {}
const must = (ok: boolean, why: string) => { if (!ok) throw new VerdictError(why) }
const plain = (s: string) => s.normalize('NFC').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ')

const criticals = (item: Item, v: Verdict, result: Verdict['factResults'][number]['result']) =>
  item.private.facts.filter(f => f.critical && v.factResults.some(r => r.id === f.id && r.result === result)).map(f => f.meaningPt)
/** Partes obrigatórias que a resposta não trouxe. */
export const omissions = (item: Item, v: Verdict): string[] => criticals(item, v, 'missing')
/** Partes obrigatórias que a resposta disse ao contrário. */
export const contradictions = (item: Item, v: Verdict): string[] => v.criticalError ? [v.criticalError] : criticals(item, v, 'contradicted')

/**
 * Aplica §9.2/§9.3. Lança VerdictError se o parecer violar o contrato.
 * Com `against`, confere também a tentativa e a citação literal; passe sempre que a resposta estiver à mão.
 * `rubricVersion` é a da apresentação; sem ela, vale a atual.
 * `score: null` = inconclusivo (inclusive quando um fato incerto muda a decisão): pedir segunda análise.
 */
export function gradeVerdict(item: Item, v: Verdict, against?: { attemptId: string; text: string; rubricVersion?: string }): Score {
  must(v.version === '1' && v.itemId === item.id, 'O parecer é de outro item.')
  if (against) {
    must(v.attemptId === against.attemptId, 'O parecer é de outra tentativa.')
    for (const i of v.issues) must(i.quote == null || (!!i.quote.trim() && plain(against.text).includes(plain(i.quote))), 'O trecho citado não existe na resposta.')
  }
  must(v.issues.length <= 2, 'Mais de duas prioridades.')
  const ids = new Set(item.private.facts.map(f => f.id))
  const seen = new Set(v.factResults.map(f => f.id))
  must(seen.size === v.factResults.length && [...seen].every(id => ids.has(id)), 'Fato repetido ou fora da chave.')
  const { rubric } = item.private
  must(v.levels === null || rubric === 'writing', 'Níveis só valem para escrita livre.')
  const undecided: Score = { score: null, pass: false, targetObserved: null, critical: false }
  if (v.status === 'inconclusive') return undecided
  must(seen.size === ids.size, 'Falta o resultado de um fato da chave.')

  const critical = new Set(item.private.facts.filter(f => f.critical).map(f => f.id))
  const is = (r: string) => v.factResults.filter(f => f.result === r)
  const contradiction = v.criticalError !== null || is('contradicted').some(f => critical.has(f.id))
  const uncertain = is('uncertain')
  const done = (score: number, pass: boolean): Score => ({ score, pass: pass && !contradiction, targetObserved: v.targetObserved, critical: contradiction })

  if (rubric === 'writing') {
    must(v.levels !== null, 'Faltam os cinco níveis da escrita.')
    const levels = v.levels!
    must(Object.keys(weights).every(k => { const n = levels[k as keyof typeof weights]; return Number.isInteger(n) && n >= 0 && n <= 4 }), 'Nível fora de 0 a 4.')
    const score = (Object.keys(weights) as (keyof typeof weights)[]).reduce((n, k) => n + weights[k] * levels[k], 0) / 4
    const omitted = against?.rubricVersion !== LEGACY_RUBRIC && is('missing').some(f => critical.has(f.id))
    const pass = score >= 75 && levels.task >= 3 && levels.clarity >= 3 && v.meaningPreserved !== false && !omitted
    if (pass && !contradiction && uncertain.some(f => critical.has(f.id))) return undecided
    return done(score, pass)
  }

  if (rubric === 'directed') {
    const failed = contradiction || v.meaningPreserved === false || v.targetObserved === false || is('missing').length > 0 || is('contradicted').length > 0
    if (!failed && (uncertain.length || v.meaningPreserved === null || v.targetObserved === null)) return undecided
    return done(failed ? 0 : 100, !failed)
  }

  must(ids.size > 0, 'O item não tem fatos na chave.')
  const decide = (assumeMet: boolean) => {
    const met = v.factResults.filter(f => f.result === 'met' || (assumeMet && f.result === 'uncertain'))
    const score = (100 * met.length) / ids.size
    const pass = score >= 75 && [...critical].every(id => met.some(f => f.id === id)) && !is('contradicted').length && v.meaningPreserved !== false && !contradiction
    return { score, pass }
  }
  const low = decide(false)
  if (uncertain.length && low.pass !== decide(true).pass) return undecided
  return done(low.score, low.pass)
}

// ---------- Idioma provável ----------
const ptWords = new Set(('eu voce voces nos ele ela eles elas nao sim que para pra com uma um os da das dos na nas nos foi fui era sou esta estou estao sao tem tenho temos ontem hoje amanha '
  + 'preciso precisa quero quer posso pode vou vai vamos meu minha seu sua isso esse essa este isto aqui onde quando porque por mais muito tambem mas como obrigado obrigada ola bom boa dia '
  + 'moro trabalho gosto reuniao escritorio casa enviei enviar ja ainda depois antes ao pelo pela se ou e fiz fazer favor cliente ajuda sei o faz toda todo todos gosta gosto mora trabalha estuda').split(' '))
const enWords = new Set(('i you he she it we they the is are was were am not and to of in on at my your his her our their this that these those do does did have has had will would can could should '
  + "didn't don't doesn't isn't can't won't i'm it's go went going with from what where when who how please yes there here be been or if but an by get need want").split(' '))
const loan = new Set(['café', 'cafés', 'résumé', 'naïve', 'fiancé', 'fiancée', 'cliché', 'exposé'])
/** Começam frase em português e não são nome de ninguém. */
const openers = new Set(['até', 'só', 'três', 'lê', 'vão', 'às', 'há', 'água', 'ninguém', 'alguém', 'último', 'última', 'sábado', 'terça'])

/** Sinal, não veredito sobre qualidade. Nomes próprios no meio da frase, siglas e código não contam. */
export function looksPortuguese(text: string): 'pt' | 'mixed' | 'en' | 'unknown' {
  let ptHits = 0, enHits = 0
  for (const [i, raw] of (text.normalize('NFC').replace(/[‘’]/g, "'").match(/[\p{L}']+(?:-[\p{L}']+)*/gu) ?? []).entries()) {
    const capital = /^\p{Lu}/u.test(raw)
    if (i > 0 && raw !== 'I' && capital) continue
    const w = raw.toLowerCase()
    if (enWords.has(w)) enHits++
    // Acento na primeira palavra pode ser só um nome: “Flávio studies math.”
    else if (ptWords.has(fold(w)) || (/[ãõçáâêéíóôú]/.test(w) && (capital ? openers.has(w) : !loan.has(w)))) ptHits++
  }
  if (ptHits && enHits) return 'mixed'
  return enHits ? 'en' : ptHits ? 'pt' : 'unknown'
}
