import type { AssessmentForm, AssessmentItem, CatalogItem, Item, ItemKind } from '../domain/types.ts'
import { make, readHints } from './build.ts'
import { directedCriteria, writingCriteria } from './criteria.ts'
import provas from './data/provas-reservadas.json' with { type: 'json' }
import casos from './data/casos-reservados.json' with { type: 'json' }
import fontes from './data/fontes-externas.json' with { type: 'json' }
import { fail, skillRows } from './import.ts'
import { spareCases, spareCore } from './spare.ts'
import { type Task, TASK_VERSION, tasks } from './tasks.ts'
import { variants } from './util.ts'

export type Marker = number | 'followup'
const dayOf = (m: Marker) => (m === 'followup' ? 90 : m)
const toMarker = (m: number | string): Marker => (typeof m === 'number' ? m : m === 'followup+30' ? 'followup' : fail('provas-reservadas.json', String(m), 'marker', 'desconhecido'))
const NUMBERS: Record<string, string[]> = { 0: ['zero', 'nenhuma', 'nenhum'], 1: ['um', 'uma'], 2: ['dois', 'duas'], 3: ['três'], 4: ['quatro'], 5: ['cinco'], 6: ['seis'], 7: ['sete'], 8: ['oito'], 9: ['nove'], 10: ['dez'], 11: ['onze'], 14: ['catorze', 'quatorze'], 15: ['quinze'], 21: ['vinte e um', 'vinte e uma'], 40: ['quarenta'], 12: ['doze'], 23: ['vinte e três'], 75: ['setenta e cinco'] }
/** Formas equivalentes de um valor: número, por extenso e, para horas, os formatos usuais. */
function valueForms(v: string, question: string): string[] {
  if (v === '16:00') return ['16:00', '16h', '16h00', '16 horas', 'às 16h', 'dezesseis horas', 'às dezesseis horas']
  const w = NUMBERS[v] ?? []
  if (/que horas/i.test(question)) return [v, ...w, `${v}h`, `${v} horas`, `às ${v}`, `às ${v}h`, `${v}:00`, ...w.flatMap((x) => [`às ${x}`, `${x} horas`, `às ${x} horas`])]
  if (/d[óo]lares|valor|tarifa/i.test(question)) return [v, ...w, `$${v}`, `US$ ${v}`, `${v} dólares`, ...w.map((x) => `${x} dólares`)]
  return [v, ...w]
}
// Nó do currículo mais próximo do que cada posição da prova observa.
const SKILL: Record<1 | 2 | 3, Record<string, string>> = {
  1: { read: 'place.locative', transform: 'present.negative', compose: 'be.identity' },
  2: { read: 'time.schedule', transform: 'past.regular', compose: 'request.polite' },
  3: { read: 'modal.scope', transform: 'condition.if', compose: 'choice.conditional' },
}
function reserved(o: { id: string; family: string; day: number; skillId: string; kind: ItemKind; band: number; instruction: string; passage: string | null; stimulus: string | null; examples: string[]; facts: string[]; errors: string[] }): Item {
  const read = o.kind.startsWith('read')
  const rubric = read ? 'facts' : o.kind === 'transform' ? 'directed' : 'writing'
  return {
    version: '1', id: o.id, day: o.day, usage: 'assessment', familyId: o.family, skillId: o.skillId, modality: read ? 'READ' : 'WRITE', difficulty: o.band, kind: o.kind,
    public: { instructionPt: o.instruction, passageEn: o.passage, stimulus: o.stimulus, responseLocale: read ? (o.kind === 'read_fact' ? 'value' : 'pt-BR') : 'en-US', options: [] },
    private: {
      rubric, target: read ? 'Compreender os fatos pedidos.' : rubric === 'directed' ? 'Fazer a transformação pedida sem mudar o sentido.' : 'Cumprir todos os critérios do pedido.',
      examples: [...new Set(o.examples)], facts: o.facts.map((meaningPt, i) => ({ id: `f${i + 1}`, meaningPt, critical: true })), exhaustive: false, hints: [], criticalErrors: o.errors,
    },
  }
}
type Row = { id: string; band: number; kind: string; source: string | null; instruction: string; criticalFacts: string[]; exampleEn: string | null; writing?: string[] }
function coreItem(file: string, r: Row, day: number): AssessmentItem {
  if (![1, 2, 3].includes(r.band)) fail(file, r.id, 'band', `${r.band}`)
  if (!['read_fact', 'read_meaning', 'transform', 'compose'].includes(r.kind)) fail(file, r.id, 'kind', r.kind)
  if (!r.instruction) fail(file, r.id, 'instruction', 'vazia')
  const band = r.band as 1 | 2 | 3, kind = r.kind as ItemKind, read = kind.startsWith('read')
  if (kind !== 'compose' && !r.source) fail(file, r.id, 'source', 'ausente')
  if (read ? !r.criticalFacts.length : !r.exampleEn) fail(file, r.id, read ? 'criticalFacts' : 'exampleEn', 'ausente')
  const facts = read ? r.criticalFacts : kind === 'transform' ? directedCriteria[band] : (r.writing ?? fail(file, r.id, 'critérios de escrita', 'ausentes em criteria.ts'))
  return {
    band, part: 'core', caseId: null, caseTitle: null, source: null, seconds: { read_fact: 100, read_meaning: 150, transform: 120, compose: 230 }[r.kind]!,
    item: reserved({
      id: r.id, family: r.id, day, band, kind, skillId: SKILL[band][read ? 'read' : r.kind]!, instruction: r.instruction, passage: read ? r.source : null, stimulus: read ? null : r.source,
      examples: read ? (kind === 'read_fact' ? valueForms(r.criticalFacts[0]!, r.instruction) : [r.criticalFacts.join('. ')]) : variants(r.exampleEn!), facts,
      errors: read ? ['Afirmar o contrário de um fato', 'Informar valor, hora ou lugar antigo ou errado'] : ['Inverter ou negar o sentido pedido', 'Trocar pessoa, prazo, valor ou opção escolhida'],
    }),
  }
}
const TITLES: Record<string, string> = { agenda: 'Combinar um encontro', suporte: 'Responder a um pedido de ajuda', instrucoes: 'Explicar um procedimento', decisao: 'Escolher e justificar' }
type Case = { id: string; category: string; readPublic: { passage: string; question: string }; writePublic: { task: string }; private: { criticalFacts: string[]; sampleAnswer: string }; writeFacts?: string[] }
function caseItems(c: Case, day: number): AssessmentItem[] {
  const file = 'casos-reservados.json', title = TITLES[c.category] ?? fail(file, c.id, 'category', c.category)
  for (const [f, v] of [['readPublic.passage', c.readPublic.passage], ['readPublic.question', c.readPublic.question], ['writePublic.task', c.writePublic.task], ['private.sampleAnswer', c.private.sampleAnswer]] as const) if (!v) fail(file, c.id, f, 'vazio')
  const common = { family: c.id, day, band: 3, stimulus: null, passage: c.readPublic.passage }
  const meta = { band: 3 as const, caseId: c.id, caseTitle: title, source: null }
  return [
    { ...meta, part: 'case-read', seconds: 240, item: reserved({ ...common, id: `${c.id}-READ`, skillId: 'support.resolution', kind: 'read_meaning', instruction: c.readPublic.question, examples: [c.private.criticalFacts.join('. ')], facts: c.private.criticalFacts, errors: ['Inverter permissão, ordem, horário ou responsável'] }) },
    { ...meta, part: 'case-write', seconds: 300, item: reserved({ ...common, id: `${c.id}-WRITE`, skillId: 'client.followup', kind: 'compose', instruction: `${c.writePublic.task} Escreva em inglês.`, examples: variants(c.private.sampleAnswer), facts: c.writeFacts ?? writingCriteria[c.id] ?? fail(file, c.id, 'critérios de escrita', 'ausentes em criteria.ts'), errors: ['Contradizer um fato crítico do texto', 'Orientar a pessoa a fazer o oposto do pedido'] }) },
  ]
}
type Source = (typeof fontes)[number]
const attribution = (f: Source) => ({ label: f.source, url: f.url })
const srcCriteria = (f: Source) => writingCriteria[f.id] ?? fail('fontes-externas.json', f.id, 'critérios de escrita', 'ausentes em criteria.ts')
for (const f of fontes) for (const k of ['source', 'url', 'passage', 'questionPt', 'taskPt'] as const) if (!f[k]) fail('fontes-externas.json', f.id, k, 'vazio')

/** Habilidade do trecho quando ela não é a do dia. */
const SOURCE_SKILL: Record<string, number> = { SRC20: 13, SRC36: 8, SRC46: 15, SRC55: 34, SRC67: 49, SRC79: 44 }
export function externalItems(day: number, daySkill: string): CatalogItem[] {
  return fontes.filter((f) => f.usage === 'authentic' && f.day === day).flatMap((f) => {
    const base = { family: `ext.${f.id}`, day, skillId: SOURCE_SKILL[f.id] ? skillRows[SOURCE_SKILL[f.id]! - 1]!.id : daySkill, context: 'texto autêntico', role: 'external' as const, group: `ext.${f.id}`, source: attribution(f), passage: f.passage, explanation: `O trecho diz: “${f.passage}”` }
    return [
      make({ ...base, id: `${f.id}-read`, modality: 'READ', kind: 'read_meaning', seconds: 90, instruction: f.questionPt, locale: 'pt-BR', rubric: 'facts', target: 'Compreender um trecho autêntico.', examples: [f.private.facts.join('. ')], facts: f.private.facts, exhaustive: false, hints: readHints(f.passage, f.passage), micro: 'external.read' }),
      make({ ...base, id: `${f.id}-write`, modality: 'WRITE', kind: 'transfer', seconds: 110, instruction: `${f.taskPt} Escreva em inglês.`, locale: 'en-US', rubric: 'writing', target: 'Transmitir a informação do trecho com palavras próprias.', examples: variants(f.private.sampleAnswer), facts: srcCriteria(f), exhaustive: false, hints: ['Decida primeiro o que o leitor precisa saber. Não é preciso copiar o trecho.', `Você pode começar com “${f.private.sampleAnswer.split(' ')[0]}…”.`, 'Escreva uma frase curta por informação e compare cada uma com o trecho.'], micro: 'external.write' }),
    ]
  })
}
function externalFinal(): AssessmentItem[] {
  const f = fontes.find((s) => s.usage === 'holdout') ?? fail('fontes-externas.json', 'arquivo', 'usage', 'sem fonte reservada')
  const meta = { band: 3 as const, caseId: f.id, caseTitle: 'Documentação real', source: attribution(f) }
  const common = { family: f.id, day: 90, band: 3, stimulus: null, passage: f.passage }
  return [
    { ...meta, part: 'external-read', seconds: 150, item: reserved({ ...common, id: `${f.id}-READ`, skillId: 'support.resolution', kind: 'read_meaning', instruction: f.questionPt, examples: [f.private.facts.join('. ')], facts: f.private.facts, errors: ['Atribuir o código a outra causa'] }) },
    { ...meta, part: 'external-write', seconds: 200, item: reserved({ ...common, id: `${f.id}-WRITE`, skillId: 'client.followup', kind: 'compose', instruction: `${f.taskPt} Escreva em inglês.`, examples: variants(f.private.sampleAnswer), facts: srcCriteria(f), errors: ['Inventar horário de normalização'] }) },
  ]
}

/** Segundos previstos: texto e ideia central, detalhe, inferência e escrita. Saem do saldo que a prova já tinha. */
const TASK_SECONDS: Record<keyof typeof tasks, [number, number, number, number]> = { 30: [150, 90, 90, 480], 60: [180, 90, 120, 600], 90: [240, 120, 120, 780], followup: [240, 120, 120, 780] }
function taskItems(ordinal: Marker, attempt: 0 | 1): AssessmentItem[] {
  if (!(ordinal in tasks)) return []
  const marker = ordinal as keyof typeof tasks, t: Task = tasks[marker][attempt], seconds = TASK_SECONDS[marker]
  const common = { family: t.id, day: dayOf(ordinal), band: 3, stimulus: null, passage: t.passage }
  const meta = { band: 3 as const, caseId: t.id, caseTitle: t.title, source: null, task: { version: TASK_VERSION, words: t.words } }
  return [
    ...t.read.map(([instruction, facts], i): AssessmentItem => ({ ...meta, part: 'task-read', seconds: seconds[i]!, item: reserved({
      ...common, id: `${t.id}-READ${i + 1}`, skillId: 'support.resolution', kind: i === 2 ? 'read_infer' : 'read_meaning', instruction, examples: [facts.join('. ')], facts, errors: ['Inverter permissão, ordem, horário, valor ou responsável'],
    }) })),
    { ...meta, part: 'task-write', seconds: seconds[3], item: reserved({
      ...common, id: `${t.id}-WRITE`, skillId: 'client.followup', kind: 'compose', instruction: [`${t.to} em inglês, de ${t.words[0]} a ${t.words[1]} palavras.`, ...t.write].join('\n'), examples: variants(t.sample), facts: t.facts,
      errors: ['Contradizer um fato do texto', 'Inverter ou negar uma condição do texto', 'Trocar dia, horário, valor ou pessoa'],
    }) },
  ]
}

function build(): Map<Marker, AssessmentForm> {
  const file = 'provas-reservadas.json', out = new Map<Marker, AssessmentForm>()
  if (provas.length !== 10) fail(file, 'arquivo', 'length', `${provas.length} formulários, esperados 10`)
  for (const p of provas) {
    const ordinal = toMarker(p.marker), day = dayOf(ordinal)
    if (p.items.length !== 12) fail(file, String(p.marker), 'items', `${p.items.length}, esperados 12`)
    const core = p.items.map((i) => {
      const item = coreItem(file, { id: i.id, band: i.band, kind: i.kind, source: i.public.source, instruction: i.public.instruction, criticalFacts: i.private.criticalFacts, exampleEn: i.private.exampleEn, writing: writingCriteria[i.id] }, day)
      if (item.item.modality !== i.modality) fail(file, i.id, 'modality', `${i.modality} não combina com ${i.kind}`)
      return item
    })
    const cases = casos.filter((c) => c.marker === p.marker)
    if (![0, 4].includes(cases.length)) fail('casos-reservados.json', String(p.marker), 'marker', `${cases.length} casos, esperados 4`)
    out.set(ordinal, { id: `${p.version}:${p.marker}`, ordinal, core, extended: [...cases.flatMap((c) => caseItems(c, day)), ...(ordinal === 90 ? externalFinal() : [])], task: taskItems(ordinal, 0) })
  }
  return out
}
let forms: Map<Marker, AssessmentForm> | undefined
/** attempt 1 = formulário de reposição para falha técnica, com o mesmo desenho. Não há segunda reposição. */
export function assessmentForm(ordinal: Marker, attempt = 0): AssessmentForm | null {
  forms ??= build()
  const form = forms.get(ordinal)
  if (!form || attempt === 0) return form ?? null
  if (attempt > 1) return null
  const day = dayOf(ordinal), spare = spareCore[ordinal !== 'followup' && ordinal < 45 ? 0 : 1]!
  return {
    id: `spare.1:${ordinal}`, ordinal,
    core: spare.map((i) => coreItem('spare.ts', { id: i.id, band: i.band, kind: i.kind, source: i.source, instruction: i.instruction, criticalFacts: i.facts, exampleEn: i.exampleEn, writing: i.facts }, day)),
    extended: form.extended.length ? [...spareCases.flatMap((c) => caseItems(c, day)), ...form.extended.filter((e) => e.part.startsWith('external'))] : [],
    task: taskItems(ordinal, 1),
  }
}
