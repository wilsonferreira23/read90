// Tipo de cada palavra digitada, só pelo texto: é o que decide onde a pessoa costuma errar. Conferido contra as etiquetas do Duolingo (docs/laboratorio/ALUNO.md).
import { createVocab } from '../../src/content/vocab/index.ts'
import { unitOf } from './cerebro.ts'

export const CLASSES = ['conteúdo', 'be', 'auxiliar', 'a/an', 'the', 'preposição', 'possessivo', 'pronome', 'ligação', '-s verbo', 'plural', '-ing', '-ed'] as const
export type Class = (typeof CLASSES)[number]
const closed = new Map<string, Class>(Object.entries({
  be: "am is are was were be been 'm 're", auxiliar: "do does did can could will would should must may might not n't 'll 'd 've",
  'a/an': 'a an', the: 'the', preposição: 'in on at to from for with of by about into over under after before between during without near behind up down out off',
  possessivo: "my your his her its our their 's", pronome: 'i you he she it we they me him us them this that these those who what which', ligação: 'and or but because if when so than while although',
} satisfies Partial<Record<Class, string>>).flatMap(([c, l]) => l.split(' ').map(x => [x, c as Class] as const)))
const vocab = createVocab(), verbs = new Map<string, boolean>()
/** Verbo quando o sentido em português começa por um infinitivo. */
const verb = (u: string) => { let v = verbs.get(u); if (v === undefined) verbs.set(u, v = /^[a-zà-ÿ-]+([aei]r|ôr)(-se)?\b/i.test(vocab.gloss(u) ?? '')); return v }
const DET = new Set('a an the my your his its our their these those some many two three four five six seven eight nine ten all no'.split(' '))
const LONE = new Set('morning evening nothing something anything everything building spring string wedding during ceiling'.split(' '))
export function classOf(raw: string, before?: string): Class {
  const w = raw.toLowerCase().replaceAll('’', "'"), fixed = closed.get(w)
  if (fixed) return fixed
  const u = unitOf(w)
  if (w === 'has') return '-s verbo'
  if (w.length > 5 && w.endsWith('ing') && !LONE.has(w)) return '-ing'
  if (u === w) return 'conteúdo'
  if (w.endsWith('ed')) return '-ed'
  if (!w.endsWith('s')) return 'conteúdo'
  return verb(u) && !(before && DET.has(before.toLowerCase())) ? '-s verbo' : 'plural'
}
