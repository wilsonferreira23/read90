// Escada de Frases e medição semanal (docs/ESCADA.md).
import type { CatalogItem, Ladder } from '../../domain/types.ts'
import { make } from '../build.ts'
import { variants, words } from '../util.ts'
import checks from './checks.ts'
import l01 from './l01.ts'

/** [a/b] vira uma frase por alternativa; ` | ` separa frases inteiras. A primeira é o modelo. */
export function spread(pattern: string): string[] {
  return pattern.split(' | ').flatMap((p) => {
    const m = /\[([^\]]*)\]/.exec(p)
    return m ? m[1]!.split('/').flatMap((x) => spread(p.replace(m[0], () => x))) : [p.replace(/\s+/g, ' ').trim()]
  })
}
const ended = (s: string) => /[.?!]$/.test(s) ? s : `${s}.`
type Line = { pt: string; en: string[] }
const line = (l: string): Line => {
  const at = l.indexOf(' = ')
  if (at < 0) throw new Error(`escada · linha sem “ = ”: “${l}”`)
  return { pt: ended(l.slice(0, at)), en: spread(l.slice(at + 3)).map(ended) }
}
const blocksOf = (text: string) => text.trim().split(/\n(?=@)/).map((b) => b.trim().split('\n'))
/** `finish` vale para finished. */
const has = (en: string, w: string) => new RegExp(`(?<![\\p{L}'])${w}(?:s|es|d|ed)?(?![\\p{L}])`, 'iu').test(en)

const TARGET = 'Escrever em inglês o sentido completo da frase em português. Outra forma natural e correta também vale.'
const translate = (o: { id: string; family: string; day: number; skillId: string; seconds: number; hints: string[]; micro: string }, x: Line): CatalogItem => make({
  ...o, modality: 'WRITE', kind: 'translate', role: 'write', context: 'escada de frases', instruction: 'Escreva em inglês.', stimulus: x.pt, locale: 'en-US', rubric: 'directed',
  // Montar a frase é o objetivo, e outra forma também vale: não prova a forma do dia.
  evidence: 'general', target: TARGET, examples: x.en.flatMap(variants), facts: [x.pt], exhaustive: false, explanation: '',
})

const ladders = blocksOf(l01).map(([head, ...rest]) => {
  const m = /^@(\d+)([a-z])$/.exec(head!), of = (mark: string) => rest.filter((l) => l.startsWith(mark)).map((l) => l.slice(2))
  const steps = rest.filter((l) => l && !/^[~+] /.test(l)).map(line)
  if (!m || steps.length !== 3 || of('~').length !== 1) throw new Error(`escada · bloco inválido: “${head}”`)
  const gloss = (of('+')[0] ?? '').split('; ').filter(Boolean).map((g) => g.split(' = ') as [string, string]).map(([en, pt]) => ({ en, pt }))
  return { day: Number(m[1]), key: `${m[1]}${m[2]}`, steps, week: line(of('~')[0]!), gloss }
})

/** Escadas do dia: três degraus, a volta do dia seguinte e a frase da semana seguinte. */
export function laddersOf(day: number, skillId: string): Ladder[] {
  return ladders.filter((l) => l.day === day).map((l) => {
    const family = `escada.${l.key}`, seen: string[] = []
    const item = (name: string, x: Line, before: string | null, rung: number): CatalogItem => {
      const en = x.en[0]!, start = en.split(' ').slice(0, 2).join(' ')
      const gloss = l.gloss.filter((g) => has(en, g.en) && !seen.some((s) => has(s, g.en)))
      seen.push(en)
      const c = translate({
        id: `esc${l.key}-${name}`, family, day, skillId, seconds: 60 + words(en).length * 4, micro: `escada.${l.key}`,
        hints: [`Começa com “${start}…”.`, `Palavras da frase, fora de ordem: ${en.replace(/[.,?!]/g, '').split(' ').sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase())).join(', ')}.`],
      }, x)
      return { ...c, ladder: { rung, before, gloss } }
    }
    const rungs = l.steps.map((x, i) => item(String(i + 1), x, l.steps[i - 1]?.pt ?? null, i + 1))
    return { family, rungs, back: item('volta', l.steps[2]!, null, 0), week: item('semana', l.week, null, 0) }
  })
}

export const CHECK_WORDS = [5, 7, 9, 11, 14]
const forms = blocksOf(checks).map(([head, ...rest]) => {
  const lines = rest.filter((l) => l && !l.startsWith('> ')).map(line), text = rest.find((l) => l.startsWith('> '))
  if (!/^@\d+$/.test(head!) || lines.length !== CHECK_WORDS.length || !text) throw new Error(`medição · bloco inválido: “${head}”`)
  return { n: Number(head!.slice(1)), lines, text: { pt: text.slice(2, text.indexOf(' = ')), en: [text.slice(text.indexOf(' = ') + 3)] } }
})
export const CHECKS = forms.length

/** Forma `n` (de 1 a 13) da medição semanal: cinco frases e um texto. */
export function checkOf(n: number, day: number, skillId: string): CatalogItem[] {
  const f = forms.find((x) => x.n === n)
  if (!f) return []
  const base = { day, skillId, hints: [] as string[] }
  return [
    ...f.lines.map((x, i) => translate({ ...base, id: `med${n}-${i + 1}`, family: `medida.${n}.${i + 1}`, seconds: 60 + CHECK_WORDS[i]! * 4, micro: `medida.${i + 1}` }, x)),
    make({
      ...base, id: `med${n}-6`, family: `medida.${n}.6`, modality: 'WRITE', kind: 'compose', role: 'write', seconds: 180, context: 'medição da semana', locale: 'en-US', rubric: 'writing', micro: 'medida.6', evidence: 'general',
      instruction: `Escreva em inglês sobre ${f.text.pt}: o que aconteceu, o que você achou e o que pretende fazer depois. Use uns três minutos e escreva o que conseguir.`,
      target: 'Contar um fato passado, dar uma opinião e dizer um plano, com clareza.', examples: f.text.en,
      facts: ['O que aconteceu', 'O que a pessoa achou', 'O que pretende fazer depois'], critical: false, exhaustive: false, explanation: '',
    }),
  ]
}
