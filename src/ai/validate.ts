import { Ajv2020 } from 'ajv/dist/2020.js'
import itemSchema from '../../contratos/item.schema.json' with { type: 'json' }
import verdictSchema from '../../contratos/parecer.schema.json' with { type: 'json' }
import { gradeVerdict, looksPortuguese, VerdictError } from '../domain/grading.ts'
import type { GradeRequest, Item, PracticeRequest, TutorPlan, TutorProvider, Verdict } from '../domain/types.ts'

const ajv = new Ajv2020({ allErrors: true, strict: false })
export const isItem = ajv.compile<Item>(itemSchema)
const isVerdict = ajv.compile<Verdict>(verdictSchema)

// A CLI valida com draft-07 e, na 2.1.78, ignora em silêncio um schema com outro $schema. Por isso o cabeçalho sai.
const bare = ({ $schema: _s, $id: _i, ...rest }: Record<string, unknown>) => rest
// O contrato guardado aceita parecer antigo sem a anotação dos erros; o parecer novo é pedido com ela.
export const VERDICT_SCHEMA = { ...bare(verdictSchema), required: [...verdictSchema.required, 'languageErrors'] }
export const ITEMS_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['items'],
  properties: { items: { type: 'array', minItems: 1, maxItems: 3, items: bare(itemSchema) } },
}
export const OK_SCHEMA = { type: 'object', additionalProperties: false, required: ['ok'], properties: { ok: { type: 'boolean' } } }

type Solution = Extract<Awaited<ReturnType<TutorProvider['solveItem']>>, { ok: true }>['value']
const text = { type: 'string' }
export const SOLUTION_SCHEMA = { type: 'object', additionalProperties: false, required: ['answer', 'ambiguous', 'reasonPt'], properties: { answer: text, ambiguous: { type: 'boolean' }, reasonPt: text } }
export const isSolution = ajv.compile<Solution>(SOLUTION_SCHEMA)
// Sem limites de tamanho aqui: um campo longo é descartado sozinho em src/ai/tutor.ts, sem perder o resto do plano.
export const PLAN_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['notes', 'priorities', 'messagePt', 'weeklyPt'],
  properties: {
    notes: text, messagePt: text, weeklyPt: { type: ['string', 'null'] },
    priorities: {
      type: 'array', items: {
        type: 'object', additionalProperties: false, required: ['skillId', 'modality', 'errorCode', 'hypothesisPt', 'strategyPt', 'themePt', 'reasonPt'],
        properties: { skillId: text, modality: { type: 'string', enum: ['READ', 'WRITE'] }, errorCode: { type: ['string', 'null'] }, hypothesisPt: text, strategyPt: text, themePt: text, reasonPt: text },
      },
    },
  },
}
export const isPlan = ajv.compile<TutorPlan>(PLAN_SCHEMA)

// ---------- Pareceres ----------
export type VerdictCheck = { ok: true; value: Verdict } | { ok: false; contradictory: boolean; reason: string }

const literal = (s: string) => s.normalize('NFC').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim()

// Uma letra por letra, sem acento, caixa ou tipo de apóstrofo: a posição no texto continua a mesma.
const soft = (s: string) => [...s.normalize('NFC')].map((c) => (/[´`‘’]/.test(c) ? "'" : c.normalize('NFD')[0]!.toLowerCase()))
/** A citação como está na resposta. O Claude às vezes acentua ou corrige o que cita; vazia quer dizer algo ausente. undefined: não existe na resposta. */
function cited(text: string, quote: string | null): string | null | undefined {
  const q = quote?.trim()
  if (!q) return null
  if (literal(text).includes(literal(q))) return q
  const at = soft(text).join('').indexOf(soft(q).join(''))
  return at < 0 ? undefined : [...text.normalize('NFC')].slice(at, at + soft(q).length).join('')
}

/** Tira marcação repetida ou que não existe na resposta. Sobrou dúvida, a anotação deixa de ser completa: a taxa nunca trata falta de informação como zero erro. */
function annotated(text: string, a: NonNullable<Verdict['languageErrors']>, grammar: number | undefined): Verdict['languageErrors'] {
  const flat = (s: string) => soft(s.replace(/\s+/g, ' ').trim()).join('')
  const seen = new Set<string>()
  let lost = false
  const items = a.items.filter((i) => {
    const q = flat(i.quote)
    const at = q && [...flat(text).matchAll(new RegExp(`(?<![\\p{L}\\p{N}])${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'gu'))][i.occurrence - 1]?.index
    if (typeof at !== 'number') { lost = true; return false }
    const key = `${i.category} ${at} ${q.length}`
    return !seen.has(key) && !!seen.add(key)
  })
  const doubt = lost || (!items.length && grammar !== undefined && grammar <= 2)
  return { coverage: doubt && a.coverage === 'complete' ? 'partial' : a.coverage, items }
}

/** Contrato + invariantes que o schema não expressa. `contradictory` pede segunda análise; o resto é resposta malformada. */
export function checkVerdict(raw: unknown, req: GradeRequest): VerdictCheck {
  const bad = (reason: string, contradictory = false): VerdictCheck => ({ ok: false, contradictory, reason })
  if (!isVerdict(raw)) return bad('contrato')
  const { item } = req
  const quotes = raw.issues.map((i) => cited(req.text, i.quote))
  if (quotes.includes(undefined)) return bad('trecho inexistente', true)
  // Níveis só pesam na escrita livre. Nos outros exercícios sobram, e sobrar não pode custar a correção.
  const value: Verdict = {
    ...raw, criticalError: raw.criticalError?.trim() || null, levels: item.private.rubric === 'writing' ? raw.levels : null,
    issues: raw.issues.map((i, n) => ({ ...i, quote: quotes[n]! })),
    ...(raw.languageErrors ? { languageErrors: annotated(req.text, raw.languageErrors, item.private.rubric === 'writing' ? raw.levels?.grammar : undefined) } : {}),
  }
  try {
    gradeVerdict(item, value, req)
  } catch (e) {
    if (e instanceof VerdictError) return bad(`invariante: ${e.message}`)
    throw e
  }
  if (value.status === 'inconclusive') return { ok: true, value }

  const critical = new Set(item.private.facts.filter((f) => f.critical).map((f) => f.id))
  const allMet = value.factResults.every((f) => f.result === 'met')
  const inverted = value.factResults.some((f) => f.result === 'contradicted' && critical.has(f.id))
  if (value.meaningPreserved && (inverted || value.criticalError)) return bad('sentido preservado com contradição crítica', true)
  if (value.meaningPreserved === false && allMet) return bad('sentido perdido sem fato afetado', true)
  if (value.criticalError && allMet) return bad('erro crítico com todos os fatos atendidos', true)
  if (value.levels && value.levels.task >= 3 && (inverted || value.criticalError)) return bad('nível alto com contradição crítica', true)
  return { ok: true, value }
}

/** Parecer válido que ainda não decide: precisa de uma segunda leitura antes de virar inconclusivo. */
export const undecided = (item: Item, v: Verdict, req?: GradeRequest): boolean => gradeVerdict(item, v, req).score === null

// ---------- Itens gerados ----------
export type ItemCheck = { status: 'ready' | 'quarantine' | 'rejected'; reason: string | null }

const plain = (s: string) => s.normalize('NFKC').replace(/[‘’]/g, "'").toLowerCase().replace(/[^\p{L}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').trim()
const tokens = (s: string) => plain(s).split(' ').filter(Boolean)
const contains = (where: string | null | undefined, what: string) => !!where && !!plain(what) && ` ${plain(where)} `.includes(` ${plain(what)} `)

/** Nomes próprios e números viram marcadores: trocar só o nome não cria um item novo. */
export function fingerprint(item: Item): string {
  const p = item.public
  return plain([p.stimulus ?? (p.passageEn ? null : p.instructionPt), p.passageEn, ...p.options].filter(Boolean).join(' . ')
    .replace(/(?<![.!?:]\s|^)\b\p{Lu}[\p{L}']+/gu, 'NOME').replace(/\d+/g, '0'))
}
function similar(a: string, b: string): boolean {
  if (a === b) return true
  const x = new Set(a.split(' ')); const y = new Set(b.split(' '))
  let both = 0
  for (const t of x) if (y.has(t)) both++
  return both / (x.size + y.size - both) >= 0.85
}

export const PRIVATE_DATA = /[\w.+-]+@[\w-]+\.\w+|https?:\/\/|www\.|\b\d{3}\.\d{3}\.\d{3}-\d{2}\b|(?:\+?\d[\s().-]?){10,}/
// Palavras inglesas que também são portuguesas: aparecer na pista não revela nada.
const SHARED = new Set('use come sale data era some more base normal hotel email internet para uma que and the for you not with'.split(' '))

export function checkItem(item: Item, req: PracticeRequest, prior: string[], nearReserved: (text: string) => boolean): ItemCheck {
  const no = (reason: string): ItemCheck => ({ status: 'rejected', reason })
  if (!isItem(item)) return no('contrato')
  const slot = req.slots.find((s) => s.id === item.id)
  const p = item.public; const k = item.private
  if (!slot || item.usage !== 'practice' || item.day !== req.day || item.familyId !== slot.familyId || item.kind !== slot.kind) return no('identidade')
  if (item.skillId !== req.skillId || item.modality !== req.modality || item.difficulty !== req.difficulty) return no('alvo')

  const read = item.modality === 'READ'
  if (read ? !p.passageEn?.trim() || p.responseLocale === 'en-US' || k.rubric === 'writing' : p.responseLocale !== 'en-US' || k.rubric === 'facts') return no('formato incompatível com a modalidade')
  if (new Set(k.facts.map((f) => f.id)).size !== k.facts.length || !k.facts.some((f) => f.critical)) return no('fato decisivo ausente')
  if (k.rubric === 'facts' && k.facts.some((f) => !f.critical)) return no('fato opcional pesa na nota')
  if (read && req.difficulty <= 2 && /o que no texto|o que mostra|como voc[eê] sabe|justifique|qual [ée] o papel|\?[^?]*\?|\be (?:por ?qu[eê]|como|quando|onde|quem|quanto)\b/i.test(p.instructionPt)) return no('pedido duplo ou abstrato para iniciante')
  if (!k.hints.length) return no('sem pista')

  if (looksPortuguese(p.instructionPt) === 'en') return no('instrução fora do português')
  if (p.passageEn && looksPortuguese(p.passageEn) === 'pt') return no('passagem fora do inglês')
  if (!read && k.examples.some((e) => looksPortuguese(e) === 'pt')) return no('exemplo fora do inglês')

  const all = [p.instructionPt, p.passageEn, p.stimulus, ...p.options, ...k.examples, ...k.hints].filter((s): s is string => !!s)
  if (all.some((s) => PRIVATE_DATA.test(s))) return no('dado pessoal ou endereço')
  if (all.some(nearReserved)) return no('próximo da reserva')

  if (p.options.length) {
    const right = p.options.filter((o) => k.examples.some((e) => plain(e) === plain(o)))
    if (p.options.length < 2 || new Set(p.options.map(plain)).size !== p.options.length || right.length !== 1) return no('alternativas ambíguas')
  }
  // Leitura de valor (horário, número) tem a resposta no texto por definição; nos demais casos, não.
  const visible = [p.instructionPt, p.stimulus, k.hints[0], ...(read ? [] : [p.passageEn])]
  if (k.examples.some((e) => visible.some((v) => contains(v, e)))) return no('resposta revelada')
  if (!read) {
    const shown = new Set(tokens(`${p.instructionPt} ${p.stimulus ?? ''}`))
    const answer = tokens(k.examples[0]!).filter((t) => t.length >= 3 && !SHARED.has(t) && !shown.has(t) && k.examples.every((e) => tokens(e).includes(t)))
    const hint = new Set(tokens(k.hints[0]!))
    if (answer.some((t) => hint.has(t))) return no('resposta revelada')
  }
  const print = fingerprint(item)
  if (prior.some((x) => similar(x, print))) return no('repetido')

  const doubt = (reason: string): ItemCheck => ({ status: 'quarantine', reason })
  if (k.exhaustive && !p.options.length) return doubt('lista de respostas dada como completa')
  if (looksPortuguese(p.instructionPt) === 'unknown') return doubt('idioma da instrução incerto')
  if (p.passageEn && /[ãõç]/i.test(p.passageEn)) return doubt('passagem com trecho em português')
  const negative = (e: string) => /n't\b|\b(not|never|no|nobody|nothing|não|nunca|nem|ninguém|nada)\b/iu.test(e.replace(/’/g, "'"))
  if (new Set(k.examples.map(negative)).size > 1) return doubt('exemplos com sentidos opostos')
  if (!read) {
    const [a, b] = [p.stimulus, k.examples[0]!].map((s) => s ? /\?\s*$/.test(s) : null)
    if (item.kind === 'translate' && (a === null || a !== b)) return doubt('estímulo e gabarito de tipos diferentes')
  }
  if (read) {
    // shortcut: só confere algarismos; conferir o sentido dos fatos exigiria outra inferência.
    const inText = new Set(p.passageEn!.match(/\d+/g) ?? [])
    const loose = k.facts.flatMap((f) => f.meaningPt.match(/\d+/g) ?? []).filter((n) => !inText.has(n) && !inText.has(String(Number(n) - 12)))
    if (loose.length) return doubt('número sem apoio no texto')
  }
  return { status: 'ready', reason: null }
}
