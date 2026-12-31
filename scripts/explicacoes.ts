// Inventário e conferência das explicações visuais: `node scripts/explicacoes.ts`. Sem rede, sem provas e sem dado de aluno.
import { buildFrames, plainFrame, type Frame } from '../src/domain/explain.ts'
import type { CatalogItem } from '../src/domain/types.ts'
import { concepts, conceptsOf, dayScenes, explain, explainParts, homeNote, lastOf, type Case } from '../src/content/explain/index.ts'
import { pieces } from '../src/content/explain/pieces.ts'
import { createContent } from '../src/content/index.ts'
import { days } from '../src/content/days/index.ts'

const MAX_WORDS = 15
const count = (s: string) => s.replaceAll('`', '').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length
const text = (f: Frame) => f.map((t) => t.parts.map((p) => p.text).join('')).join(' ')
const marks = /[{}<>]/g

/** O que está declarado: formato, tamanho e se o conceito reconhece a própria frase. */
export function checkConcepts(): string[] {
  const out: string[] = [], bad = (id: string, why: string) => { out.push(`explicação ${id}: ${why}`) }
  for (const c of concepts) {
    if (concepts.filter((x) => x.id === c.id).length > 1) bad(c.id, 'identificador repetido')
    for (const [field, s] of [['note', homeNote(c)], ['again', c.again], ['ask', c.ask]] as const) {
      if (count(s) > MAX_WORDS) bad(c.id, `${field} com ${count(s)} palavras: ${s}`)
      if (s.split('`').length % 2 === 0) bad(c.id, `${field} com crase sem par`)
      if (/\$[tcb]|undefined/.test(s)) bad(c.id, `${field} com variável sem valor: ${s}`)
    }
    for (const l of c.lines) if (!/\S = \S/.test(l)) bad(c.id, `linha sem tradução: ${l}`)
    for (const s of [...c.show ?? [], ...c.lines]) if (!/^(?:[^{}<>]|\{[^{}<>]*\}|<[^{}<>]*>)*$/.test(s)) bad(c.id, `marca aberta: ${s}`)
    const last = plainFrame(lastOf(c))
    if (!new RegExp(c.when.source, 'd').test(last)) bad(c.id, `não reconhece o próprio exemplo: ${last}`)
    if (!c.show) continue
    if (c.show.length < 2) bad(c.id, 'cena com um quadro só')
    const frames = buildFrames(c.show)
    if (/_/.test(last)) bad(c.id, 'a cena termina com lacuna')
    if (!marks.test(c.show.at(-1)!)) bad(c.id, 'o último quadro não marca nada')
    marks.lastIndex = 0
    frames.forEach((f, i) => {
      if (text(f) !== plainFrame(c.show![i]!)) bad(c.id, `quadro ${i + 1} mudou o texto`)
      if (new Set(f.map((t) => t.id)).size !== f.length) bad(c.id, `quadro ${i + 1} repete identidade`)
      if (i && !f.some((t) => frames[i - 1]!.some((o) => o.id === t.id))) bad(c.id, `quadro ${i + 1} não continua o anterior`)
    })
  }
  return out
}

/** Toda questão dirigida tem três pistas, e as duas primeiras não trazem a resposta. */
function checkHints(): string[] {
  const content = createContent(), out: string[] = [], word = (h: string, w: string) => new RegExp(`(?<![\\p{L}'’-])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}'’])`, 'iu').test(h)
  for (let day = 1; day <= 90; day++) for (const c of content.practice(day, 'inventario') as CatalogItem[]) {
    const { public: q, private: key } = c.item, right = key.examples[0]!.replace(/[.!?]$/, '')
    if (c.item.modality !== 'WRITE' || key.rubric !== 'directed' || c.role === 'demo') continue
    if (key.hints.length < 3 || key.hints.some((h) => !h.trim())) out.push(`questão ${c.item.id}: falta pista`)
    // Citar todas as opções não entrega nenhuma.
    for (const h of key.hints.slice(0, 2)) if (word(h, right) && !(q.options.length && q.options.every((o) => word(h, o)))) out.push(`questão ${c.item.id}: a pista traz a resposta: ${h}`)
  }
  return out
}

type Row = { day: number; id: string; k: Case }
/** Cada frase dirigida de escrita do acervo, com a opção errada ou a frase de partida. */
function cases(): Row[] {
  const content = createContent(), out: Row[] = []
  for (let day = 1; day <= 90; day++) for (const c of content.practice(day, 'inventario') as CatalogItem[]) {
    const { public: q, private: key } = c.item
    if (c.item.modality !== 'WRITE' || key.rubric !== 'directed' || c.role === 'demo') continue
    const right = key.examples[0]!, blank = !!q.stimulus?.includes('___'), base = { day: c.item.day }
    if (blank) for (const wrong of q.options.filter((o) => o !== right)) out.push({ day, id: c.item.id, k: { ...base, from: q.stimulus, right: q.stimulus!.replace('___', right), rivals: [wrong, ...q.options.filter((o) => o !== right && o !== wrong)] } })
    else out.push({ day, id: c.item.id, k: { ...base, from: c.item.kind === 'correct' ? q.stimulus : null, right } })
  }
  return out
}

export function inventory(): { problems: string[]; lines: string[] } {
  const problems = [...checkConcepts(), ...checkHints()], all = cases(), used = new Set<string>(), covered = new Set<number>()
  let own = 0, generic = 0, staged = 0
  const none: string[] = []
  for (const { day, id, k } of all) {
    const e = explain(k, () => 2)
    if (!e) { none.push(id); continue }
    if (text(e.frames.at(-1)!) !== e.after) problems.push(`explicação ${id}: a cena não termina na frase certa`)
    const note = e.note.map((p) => p.text).join('')
    if (count(note) > MAX_WORDS) problems.push(`explicação ${id}: ${count(note)} palavras: ${note}`)
    if (e.frames.length > 1) staged++
    if (e.concept) { own++; used.add(e.concept); covered.add(day) } else generic++
  }
  // Escritas livres com mais de uma parte: a resposta se monta pelo pedido.
  const content = createContent(), free = new Map<string, CatalogItem['item']>()
  for (let day = 1; day <= 90; day++) for (const c of content.practice(day, 'inventario') as CatalogItem[]) if (c.item.modality === 'WRITE' && c.item.private.rubric === 'writing' && c.item.private.facts.length > 1) free.set(c.item.id, c.item)
  let parts = 0, built = 0, side = 0, rules = 0
  for (const i of free.values()) {
    const right = i.private.examples[0]!, e = explainParts({ day: i.day, id: i.id, right, asks: i.private.facts.map((f) => f.meaningPt) }, () => 2)
    parts += i.private.facts.length
    if (conceptsOf(i.day).filter((c) => c.when.test(right)).length > 1) rules++
    if (!e) { if ((pieces[i.id] ?? '').split(' | ').filter((p) => p !== '-' && right.includes(p)).length !== 1) problems.push(`escrita ${i.id}: sem os trechos de cada parte do pedido`); continue }
    if (e.frames.length) { built++; if (text(e.frames.at(-1)!) !== right) problems.push(`escrita ${i.id}: a cena não termina na resposta`) } else side++
    if (count(e.note.map((p) => p.text).join('')) > MAX_WORDS) problems.push(`escrita ${i.id}: nota longa`)
  }
  const taught = Array.from({ length: 90 }, (_, i) => i + 1).filter((d) => dayScenes(d).length), moving = concepts.filter((c) => c.show)
  const missing = days.map((d) => d.d).filter((d) => !taught.includes(d))
  if (missing.length) problems.push(`dias com treino e sem explicação: ${missing.join(', ')}`)
  const drawn = concepts.filter((c) => c.draw || c.id.startsWith('place.')), still = concepts.filter((c) => !c.show)
  const sizes = concepts.map((c) => count(homeNote(c))).sort((a, b) => a - b)
  return { problems, lines: [
    `Conceitos: ${concepts.length}. Com demonstração própria: ${moving.length}. Sem: ${still.length}. Com desenho: ${drawn.length}.`,
    `Palavras por explicação: mediana ${sizes[sizes.length >> 1]}, máximo ${sizes.at(-1)}.`,
    `Dias com cena antes da prática: ${taught.length} de 90. Sem cena: ${Array.from({ length: 90 }, (_, i) => i + 1).filter((d) => !taught.includes(d)).join(', ') || 'nenhum'}.`,
    `Casos de escrita dirigida: ${all.length}, em ${covered.size} dias com conceito próprio na correção.`,
    `Explicados por conceito: ${own}. Só pela diferença entre as frases: ${generic}. Sem explicação: ${none.length}. Em cena, na própria frase: ${staged}.`,
    `Escritas livres com mais de uma parte: ${free.size}, com ${parts} partes; ${rules} usam mais de uma regra do dia. Montadas em cena: ${built}. Lado a lado, paradas: ${side}.`,
    `Conceitos que a escrita dirigida aciona: ${used.size}. Os outros ${concepts.length - used.size} aparecem no exemplo do dia ou na correção de texto livre.`,
    `Sem demonstração própria: ${still.map((c) => c.id).join(', ')}.`,
    `Conceitos por dia, no máximo: ${Math.max(...Array.from({ length: 90 }, (_, i) => conceptsOf(i + 1).length))}.`,
  ] }
}

if (import.meta.main) {
  const { problems, lines } = inventory()
  console.log(lines.join('\n'))
  for (const p of problems) console.log(p)
  if (problems.length) { console.log(`${problems.length} problemas`); process.exitCode = 1 }
}
