// O que uma tarefa dirigida exige que o aluno escreva, palavra por palavra (docs/VOCABULARIO.md).
import type { CatalogItem, Item } from '../domain/types.ts'
import { extraGloss } from './gloss-more.ts'
import { words } from './util.ts'
import { createVocab, familyOf } from './vocab/index.ts'
import { inflections } from './vocab/inflect.ts'

const vocab = createVocab()
/** Só recebem outra palavra: a tela já dá todas as da resposta, ou pede para escolher. */
const GIVEN = new Set(['cloze', 'reconstruct'])
const bare = (text: string) => words(text.replace(/[’‘]/g, "'")).filter(w => /^[a-z]+(?:-[a-z]+)*$/i.test(w))
/** Forma do dicionário: “swam” não ajuda quem ainda não conhece “swim”, e entregaria o passado pedido. */
function lemmaOf(w: string): string {
  const f = familyOf(w)
  if (f && vocab.gloss(w) === f.meaningPt) return f.lemma
  for (const cut of [w.slice(0, -1), w.slice(0, -2), w.slice(0, -3), `${w.slice(0, -3)}e`, `${w.slice(0, -3)}y`, w.slice(0, -4)]) if (cut.length > 2 && inflections(cut).includes(w) && extraGloss(cut)) return cut
  return w
}

/** `only`: nenhuma resposta aceita foge da palavra. `id`: cartão do acervo, quando existe. */
export type Need = { id: string | null; en: string; pt: string; only: boolean }

/** Palavras da resposta que o enunciado não mostra. Vazio fora das frases dirigidas da prática. */
export function needsOf(item: Item): Need[] {
  const { public: p, private: k } = item
  if (item.usage !== 'practice' || item.modality !== 'WRITE' || k.rubric !== 'directed' || p.responseLocale !== 'en-US' || p.options.length || GIVEN.has(item.kind)) return []
  const root = (w: string) => familyOf(w)?.lemma ?? lemmaOf(w)
  const shown = new Set(bare(`${p.instructionPt} ${p.stimulus ?? ''}`).map(w => root(w.toLowerCase())))
  const rest = k.examples.slice(1).map(x => new Set(bare(x).map(w => root(w.toLowerCase()))))
  const out = new Map<string, Need>()
  for (const raw of bare(k.examples[0]!)) {
    const w = raw.toLowerCase(), en = lemmaOf(w), pt = vocab.gloss(en)
    // Maiúscula sem sentido no glossário é nome próprio.
    if (!pt || shown.has(root(w))) continue
    out.set(root(w), { id: familyOf(w)?.id ?? null, en, pt, only: rest.every(x => x.has(root(w))) })
  }
  return [...out.values()]
}

const LIST = 'Palavras: '
/** Quanto uma tarefa pede do que ainda não foi ensinado. Gramatical que as pistas do dia já mostram é o alvo da lição, não falta. */
export function missing(item: Item, taught: (id: string) => boolean): Need[] {
  const shown = new Set(bare(item.private.hints.join(' ')).map(w => w.toLowerCase()))
  return needsOf(item).filter(n => !(n.id && taught(n.id)) && !(n.id?.startsWith('g-') && shown.has(n.en.toLowerCase())))
}
/** Apoio antes do cartão: a primeira pista traz o sentido. Pedir a pista já tira o crédito de independência; quem sabe a palavra não perde nada. */
export function withWords<T extends { item: Item }>(body: T, taught: (id: string) => boolean): T {
  const { item } = body, [first, ...rest] = item.private.hints
  // Medição e prova não têm pista nenhuma. A escada já mostra parte das palavras ao lado.
  const beside = new Set((body as Partial<CatalogItem>).ladder?.gloss.map(g => g.en.toLowerCase()))
  const list = !first || first.startsWith(LIST) ? [] : missing(item, taught).filter(n => !beside.has(n.en.toLowerCase()))
  if (!list.length) return body
  return { ...body, item: { ...item, private: { ...item.private, hints: [`${LIST}${list.map(n => `${n.en} = ${n.pt}`).join('; ')}. ${first}`, ...rest] } } }
}
