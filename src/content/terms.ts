// Termos de gramática que as correções usam, em palavras comuns. Aparecem sozinhos embaixo da correção.
const TERMS: [RegExp, string, string][] = [
  [/\bartigos?\b/i, 'artigo', 'a palavrinha antes do nome: a ou an (um, uma) e the (o, a)'],
  [/\bpreposiç(ão|ões)\b/i, 'preposição', 'palavra que liga duas outras: in, on, at, to, for'],
  [/\bsujeitos?\b/i, 'sujeito', 'quem faz a ação: I, she, my brother'],
  [/\bauxiliar(es)?\b/i, 'auxiliar', 'verbo de apoio, sem tradução: do e does em perguntas e negações, did no passado'],
  [/\bger[úu]ndio\b|(?<=\s)-ing\b/i, 'gerúndio', 'verbo com -ing: working (trabalhando)'],
  [/\binfinitivo\b|\bforma b[áa]sica\b/i, 'forma básica', 'o verbo como está no dicionário: work, go, be'],
  [/\bparticípio\b/i, 'particípio', 'forma do verbo usada com have: worked, gone, done'],
  [/\bterceira pessoa\b/i, 'terceira pessoa', 'he, she, it ou um nome: he works'],
  [/\bpossessivos?\b/i, 'possessivo', 'diz de quem é: my, your, his, her'],
  [/\bpronomes?\b/i, 'pronome', 'palavra no lugar do nome: I, he, it, them'],
  [/\bsubstantivos?\b/i, 'substantivo', 'nome de pessoa, coisa ou lugar: teacher, book, city'],
  [/\badjetivos?\b/i, 'adjetivo', 'diz como algo é: big, happy, new'],
  [/\badvérbios?\b/i, 'advérbio', 'diz como, quando ou quanto: slowly, now, very'],
  [/\bcomparativos?\b/i, 'comparativo', 'compara duas coisas: bigger, more expensive'],
  [/\bcontraç(ão|ões)\b/i, 'contração', 'duas palavras juntas com apóstrofo: I’m é I am'],
  [/\bcontáve(l|is)\b/i, 'contável', 'o que dá para contar um a um: one book, two books'],
]
/** No máximo dois, na ordem em que aparecem no texto. */
export const termsIn = (text: string): { term: string; meaning: string }[] =>
  TERMS.map(([find, term, meaning]) => ({ at: text.search(find), term, meaning })).filter(t => t.at >= 0).sort((a, b) => a.at - b.at).slice(0, 2).map(({ term, meaning }) => ({ term, meaning }))
