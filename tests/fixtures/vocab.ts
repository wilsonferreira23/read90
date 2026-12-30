import type { ReadingText, VocabStore, VocabWord } from '../../src/domain/types.ts'

export const CHECK_DAYS = [2, 32, 62, 89]
const name = (n: number) => `w${String.fromCharCode(97 + Math.floor(n / 26) % 26, 97 + n % 26)}${'x'.repeat(1 + Math.floor(n / 676))}`

/** Acervo sintético: 12 palavras por dia; a sexta de cada dia é cognata. */
export function fakeVocab(): VocabStore {
  const make = (day: number, i: number): VocabWord => {
    const rank = (day - 1) * 12 + i, lemma = name(rank)
    return {
      id: `v${rank}`, lemma, rank, day, cognate: i === 5, meaningPt: `sentido ${rank}`, distractorsPt: ['a', 'b', 'c'].map(x => `outro ${x}${rank}`),
      sentenceEn: `They ${lemma} it today.`, sentencePt: `Tradução ${rank}.`, form: lemma, recallEn: `We ${lemma}s it at home.`, recallForm: `${lemma}s`, recallPt: `Em casa ${rank}.`,
    }
  }
  const word = (id: string) => { const n = Number(id.slice(1)); return make(Math.floor(n / 12) + 1, n % 12) }
  const reading = (day: number): ReadingText | null => day > 89 ? null : {
    id: `r${day}`, day, kind: CHECK_DAYS.includes(day) ? 'check' : 'daily', title: `Texto ${day}`, paragraphs: ['A quiet street.', 'The shop opens early.'], source: null,
    questions: CHECK_DAYS.includes(day) ? Array.from({ length: 6 }, (_, i) => ({ id: `q${i}`, promptPt: `Pergunta ${i}?`, options: ['um', 'dois', 'três'], answer: i % 3, critical: i === 0 })) : [],
  }
  return {
    words: day => Array.from({ length: 12 }, (_, i) => make(day, i)), word, reading, readingById: id => reading(Number(id.slice(1))), casual: () => [], find: () => null,
    gloss: w => w === 'street' ? 'rua' : null,
  }
}
