import type { AssessmentForm, CatalogItem, ContentStore, Ladder, Modality } from '../domain/types.ts'
import { assessmentForm, externalItems } from './assess.ts'
import { arrange, authored, generatedRead, generatedWrite, timedItems, type DayCtx } from './build.ts'
import { days } from './days/index.ts'
import { evidenceOf, measures, moldEvidence } from './evidence.ts'
import { gloss } from './gloss.ts'
import { curriculumFrom, skillsFrom, skillRows } from './import.ts'
import { checkOf, laddersOf } from './ladders/index.ts'
import { longReads } from './long/index.ts'
import { message } from './messages.ts'
import { nearReserved } from './near.ts'
import { methodPairs } from './pairs.ts'
import { senseItem, senseOf, sensesOn, senseSkills } from './senses.ts'
import { timed } from './timed.ts'

export const CONTENT_VERSION = 'read90-content.2.6.0'
/** Variações que já entram na prática do dia, por modalidade. `extra` começa depois delas. */
const IN_PRACTICE = 4
const PER_EXTRA = 3

// As fontes externas espelham material/ e também alimentam a prova; o acerto de redação vale só no treino.
const SOURCE_FIX: Record<string, { instruction?: string; facts?: string[] }> = {
  'SRC12-read': { instruction: 'A instituição garante resposta em cinco dias corridos? Explique o que o trecho diz sobre o prazo e sobre o compromisso.' },
  'SRC27-read': { facts: ['O Sol aquece a água dos oceanos, ou move o ciclo da água'] },
  'SRC46-write': { instruction: 'Escreva uma instrução para fazer o botão de envio se destacar dos outros botões da página. Escreva em inglês.' },
  'SRC55-read': { instruction: 'O passe é obrigatório em todos os locais? Explique o que o trecho diz sobre a entrada.' },
}
const templateOf = (p: string) => new RegExp(`^${p.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{\w+\}/g, '.+')}$`, 'is')
function external(day: number, daySkill: string): CatalogItem[] {
  return externalItems(day, daySkill).map((c) => {
    const { item } = c, fix = SOURCE_FIX[item.id]
    const instructionPt = (fix?.instruction ?? item.public.instructionPt).replace(/(em inglês.*) Escreva em inglês\.$/s, '$1')
    const facts = fix?.facts?.map((meaningPt, i) => ({ id: `f${i + 1}`, meaningPt, critical: true })) ?? item.private.facts
    return { ...c, item: { ...item, public: { ...item.public, instructionPt }, private: { ...item.private, facts } } }
  })
}

export function createContent(): ContentStore {
  const curriculum = curriculumFrom()
  const nodes = skillsFrom()
  const ctx = new Map<number, DayCtx>()
  const climbs = new Map<number, Ladder[]>()
  for (const day of days) ctx.set(day.d, { day, skill: nodes[day.d - 1]!, practice: skillRows[day.d - 1]!.practice! })
  const bySkill = new Map([...ctx.values()].map((x) => [x.skill.id, x]))

  const orders = new Map<string, (n: number) => number>()
  const variation = (x: DayCtx, modality: Modality, key: string, n: number, role: CatalogItem['role'], only = false): CatalogItem => {
    const id = `${key}/${x.day.d}/${modality}${only ? '/alvo' : ''}`
    let at = orders.get(id)
    if (!at) { if (orders.size > 400) orders.clear(); orders.set(id, at = modality === 'READ' ? arrange(x.day.r, id, measures(x.day.d), only) : arrange(x.day.g, id)) }
    const index = at(n)
    return modality === 'READ' ? generatedRead(x, index, role) : generatedWrite(x, index, role)
  }

  return {
    version: CONTENT_VERSION,
    curriculum,
    skills: [...nodes, ...senseSkills],
    practice(day, seed) {
      const x = ctx.get(day)
      if (!x) return []
      const t = timed.find((e) => e.d === day)
      const more = Array.from({ length: IN_PRACTICE }, (_, i) => [variation(x, 'READ', seed, i, 'read'), variation(x, 'WRITE', seed, i, 'write')]).flat()
      return [...authored(x), ...more, ...(t ? timedItems(x, t) : []), ...external(day, x.skill.id), ...sensesOn(day)]
    },
    extra(day, skillId, modality, seed, n) {
      if (senseOf(skillId)) return [0, 1].map((i) => senseItem(skillId, modality, n * 2 + i))
      const x = bySkill.get(skillId) ?? ctx.get(day)
      if (!x) return []
      return Array.from({ length: PER_EXTRA }, (_, i) => variation(x, modality, seed, IN_PRACTICE + n * PER_EXTRA + i, modality === 'READ' ? 'read' : 'write'))
    },
    review(skillId, modality, seed, n) {
      if (senseOf(skillId)) return senseItem(skillId, modality, n)
      const x = bySkill.get(skillId)
      // Pergunta que não mede a habilidade não mexe no cartão: a revisão vencida voltaria todo dia.
      return x ? variation(x, modality, `${seed}/review`, n, 'review', true) : null
    },
    longReads: (day) => { const x = ctx.get(day); return x ? longReads(x) : null },
    message: (day) => { const x = ctx.get(day); return x ? message(x) : null },
    ladders: (day) => {
      const x = ctx.get(day)
      if (x && !climbs.has(day)) climbs.set(day, laddersOf(day, x.skill.id, x.skill.pattern))
      return climbs.get(day) ?? []
    },
    check: (n, day) => checkOf(n, day, ctx.get(day)!.skill.id),
    evidenceOf({ item, microTarget }) {
      const { id, day, skillId, modality, public: p } = item, x = ctx.get(day)
      if (/^(?:erro\/|esc\d|med\d)|\/em-ingles$/.test(id)) return 'general'
      if (modality === 'WRITE') return evidenceOf(id, item.private.rubric, '')
      if (senseOf(skillId)) return 'specific'
      if (id.startsWith('mp-R-')) return skillId === nodes[52]!.id ? 'specific' : 'general'
      const mold = /^g\d+-r(\d+)-/.exec(id), gi = Number(mold?.[1]), g = x?.day.r[gi]
      // O número só vale se a pergunta ainda é a mesma: o conteúdo pode ter mudado desde aquela resposta.
      if (mold) return g && templateOf(g.p).test(p.passageEn ?? '') ? moldEvidence(day, gi, microTarget.split('.').at(-1)!) : undefined
      const now = x && [...authored(x), ...timed.filter((t) => t.d === day).flatMap((t) => timedItems(x, t)), ...external(day, x.skill.id), ...(longReads(x)?.main.flat() ?? []), ...(longReads(x)?.easy.flat() ?? [])].find((c) => c.item.id === id)
      return now?.item.public.instructionPt === p.instructionPt && now.item.public.passageEn === p.passageEn ? now.evidence : undefined
    },
    assessment: (ordinal, attempt = 0): AssessmentForm | null => assessmentForm(ordinal, attempt),
    methodPairs,
    gloss,
    nearReserved,
  }
}
