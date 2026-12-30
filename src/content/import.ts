import habilidades from './data/habilidades.json' with { type: 'json' }
import { curriculumCsv, sensesCsv } from './data/csv.ts'
import type { CurriculumDay, Skill } from '../domain/types.ts'
import { difficultyOf, type SkillSource } from './build.ts'

export const fail = (file: string, id: string, field: string, why: string): never => { throw new Error(`${file} · ${id} · ${field}: ${why}`) }

/** CSV com BOM, aspas duplas e aspas escapadas. */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [[]]
  let cell = '', quoted = false
  const src = text.replace(/^\uFEFF/, '')
  for (let i = 0; i < src.length; i++) {
    const c = src[i]!
    if (quoted) { if (c !== '"') cell += c; else if (src[i + 1] === '"') { cell += '"'; i++ } else quoted = false }
    else if (c === '"') quoted = true
    else if (c === ',' || c === '\n') { rows.at(-1)!.push(cell.replace(/\r$/, '')); cell = ''; if (c === '\n') rows.push([]) }
    else cell += c
  }
  if (quoted) throw new Error('CSV · aspas não fechadas')
  if (cell || rows.at(-1)!.length) rows.at(-1)!.push(cell.replace(/\r$/, ''))
  const [head, ...body] = rows.filter((r) => r.length > 0 && !(r.length === 1 && r[0] === ''))
  return body.map((r, i) => {
    if (r.length !== head!.length) throw new Error(`CSV · linha ${i + 2}: ${r.length} campos, esperados ${head!.length}`)
    return Object.fromEntries(head!.map((h, j) => [h, r[j]!]))
  })
}

export const skillRows = habilidades as (SkillSource & { goal: string; prerequisites: string[]; pattern: string })[]

// Rótulos curtos para Evolução e para o cabeçalho da questão, um por dia.
const LABELS = 'Apresentar-se|Pessoas e pronomes|A, an e plurais|Posse com my e your|Estados com be|Lugar com in, on e at|Quem é e onde está|Rotina no presente|He works, I work|Negar no presente|Perguntar no presente|Who, where e when|Horários e datas|Juntar frases|Instruções simples|Passado regular|Went, saw e had|Negar no passado|Perguntar com did|Was e were|Ordem dos fatos|Rotina e agora|Planos com going to|Oferecer ajuda|Pedir com educação|Motivo com because|Resultado com so|Contraste com but|Preços e quantidades|Feito e próximo passo|There is e there are|Much, many e enough|Obrigação com have to|Proibido ou opcional|Conselho com should|Condição com if|Exceção com unless|Before e after|Comparar com than|For e since|Experiência e data|Already, yet e still|Although e however|Who e that|Decisão com condição|Objetivo do e-mail|Pedido com prazo|Confirmar entendimento|Pré-requisitos|Obrigatório e opcional|Esperado e observado|Voz passiva em avisos|Permissão e acesso|Pedido com restrições|Progresso e bloqueio|Hipóteses com might|Perguntas de diagnóstico|Caminho alternativo|Ação, pessoa e prazo|Resposta de suporte|Tom da mensagem|Pedido indireto|Referência clara|Inferir com pistas|Falsos cognatos|Find out e give up|Turn on e set up|Hipótese com would|Preferência e concessão|Alegação e evidência|Resumir uma fonte|Comparar fontes|Opinião com motivo|Responder a objeção|Mudar o registro|Detalhe decisivo|Forma após did|Preço com condição|Alcance de only e not all|Cronologia|Ensinar passo a passo|Pedido com critérios|Propor nova data|Prazo e exceção|Informação que falta|Recomendar com fatos|Revisar com precisão|Responder a um cliente|Sequência em nova tarefa|Autonomia final'.split('|')
const FAMILY: [RegExp, string][] = [
  [/^(be|subject|noun|possessive|place|identify|existence|reference|relative)\./, 'identidade e referência'], [/^(present\.(habit|agreement|ongoing)|imperative)/, 'ação e objeto'],
  [/^(present\.(negative|question)|question|modal|obligation|permission|scope)/, 'negação, pergunta e regra'], [/^(past|sequence\.past|experience|duration|status|timeline|passive|review\.form)/, 'tempo passado'],
  [/^(future|time|report|reschedule|handoff)/, 'futuro e planos'], [/^(cause|contrast|compare|quantity|condition|concession|sentence|sequence|choice|preference|conditional|prerequisite|exception)/, 'relações de ideias'],
  [/^(inference|claim|summary|sources|policy|pricing|review\.detail|meaning|phrasal|field)/, 'leitura'], [/^(opinion|objection|register|revise|decision|spec|instruction|procedural|client|review\.sequence|final)/, 'escrita'],
  [/./, 'função comunicativa'],
]

export function skillsFrom(rows = skillRows, labels = LABELS): Skill[] {
  const file = 'habilidades.json'
  if (rows.length !== 90) fail(file, 'arquivo', 'length', `${rows.length} nós, esperados 90`)
  const seen = new Map<string, number>()
  return rows.map((r, i) => {
    for (const f of ['id', 'goal', 'pattern'] as const) if (typeof r[f] !== 'string' || !r[f]) fail(file, r.id ?? `linha ${i + 1}`, f, 'ausente')
    if (r.day !== i + 1) fail(file, r.id, 'day', `${r.day}, esperado ${i + 1}`)
    if (seen.has(r.id)) fail(file, r.id, 'id', 'repetido')
    // Pré-requisito sempre anterior garante grafo sem ciclos.
    for (const p of r.prerequisites) if (!seen.has(p)) fail(file, r.id, 'prerequisites', `“${p}” não existe antes do dia ${r.day}`)
    if (r.day < 90) for (const f of ['model', 'instructionPt', 'exampleEn', 'explanationPt'] as const) if (!r.practice?.[f]) fail(file, r.id, `practice.${f}`, 'ausente')
    seen.set(r.id, r.day)
    return { id: r.id, day: r.day, goal: r.goal, pattern: r.pattern, label: labels[i]!, family: FAMILY.find(([re]) => re.test(r.id))![1], sense: null, difficulty: difficultyOf(r.day), prerequisites: r.prerequisites }
  })
}
export function curriculumFrom(csv = curriculumCsv): CurriculumDay[] {
  const file = 'curriculo-90-dias.csv', rows = parseCsv(csv)
  if (rows.length !== 90) fail(file, 'arquivo', 'linhas', `${rows.length}, esperadas 90`)
  return rows.map((r, i) => {
    const id = `dia ${r.dia}`
    if (Number(r.dia) !== i + 1) fail(file, id, 'dia', `esperado ${i + 1}`)
    if (!/^[DATF]$/.test(r.tipo ?? '')) fail(file, id, 'tipo', `“${r.tipo}” inválido`)
    for (const f of ['objetivo', 'contexto', 'producao', 'transferencia']) if (!r[f]) fail(file, id, f, 'vazio')
    return { ordinal: i + 1, type: r.tipo as CurriculumDay['type'], goal: r.objetivo!, context: r.contexto!, production: r.producao!, transfer: r.transferencia!, skillId: skillRows[i]!.id }
  })
}
export function sensesFrom(csv = sensesCsv): { id: string; use: string; meaning: string; example: string }[] {
  const seen = new Set<string>()
  return parseCsv(csv).map((r) => {
    if (!r.id || seen.has(r.id)) fail('sentidos.csv', r.id || '?', 'id', 'vazio ou repetido')
    seen.add(r.id!)
    for (const f of ['uso', 'significado', 'exemplo']) if (!r[f]) fail('sentidos.csv', r.id!, f, 'vazio')
    return { id: r.id!, use: r.uso!, meaning: r.significado!, example: r.exemplo! }
  })
}
