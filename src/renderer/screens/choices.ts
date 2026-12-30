import type { ReadingChoice } from '../../shared/api.ts'

const NEWS_SHOWN = 4
/** Só as notícias têm limite: texto do aluno precisa poder ser lido e apagado, e o do app nunca some. */
export function shownChoices(list: ReadingChoice[]): ReadingChoice[] {
  let news = 0
  return list.filter((c) => c.origin !== 'news' || ++news <= NEWS_SHOWN)
}
