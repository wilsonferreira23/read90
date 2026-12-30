// Liga o sentido da palavra à forma que está na frase em português: "ir" é o "vou" de "Eu vou para o trabalho".
// Na dúvida não liga nada: marca errada ensina errado.

import rows from './pairs.ts'

const checked = new Map(rows.split('\n').map(l => l.split('|') as [string, string]))

/** Verbos que mudam de raiz. Os outros saem do infinitivo. */
const IRREGULAR: Record<string, string> = {
  ser: 'sou é somos são era eram foi foram fui seja sejam será serão seria', ir: 'vou vai vamos vão ia iam foi foram fui fomos vá irá indo', estar: 'estou está estamos estão estava estavam esteve estive esteja',
  ter: 'tenho tem temos têm tinha tinham teve tive tiveram tenha terá', ver: 'vejo vê vemos veem via viu vi viram veja vejam visto', vir: 'venho vem vimos vêm vinha veio vieram vim venha venham vindo',
  fazer: 'faço faz fazem fez fiz fizeram faça façam feito fará', dizer: 'digo diz dizem disse disseram diga digam dito dirá', poder: 'posso pode podem podemos pôde pude puderam possa podia poderia', querer: 'quero quer querem quis queria queira',
  saber: 'sei sabe sabem soube saiba sabia', dar: 'dou dá damos dão deu dei deram dê dava', trazer: 'trago traz trazem trouxe trouxeram traga tragam', pôr: 'ponho põe põem pôs pus ponha', pedir: 'peço pede pedem pediu pedi peça peçam',
  perder: 'perco perde perdem perdeu perdi perca percam', ouvir: 'ouço ouve ouvem ouviu ouvi ouça ouçam', dormir: 'durmo dorme dormem dormiu dormi durma', sentir: 'sinto sente sentem sentiu senti sinta', servir: 'sirvo serve servem serviu sirva',
  seguir: 'sigo segue seguem seguiu siga sigam', conseguir: 'consigo consegue conseguem conseguiu consegui consiga', preferir: 'prefiro prefere preferem preferiu prefira', subir: 'subo sobe sobem subiu suba', sair: 'saio sai saem saiu saí saíram saia saiam',
  cair: 'caio cai caem caiu caí caíram caia', ler: 'leio lê leem lia leu li leram leia leiam', crer: 'creio crê', haver: 'há houve havia', manter: 'mantenho mantém mantêm manteve mantenha mantenham', repetir: 'repito repete repetem repetiu repita', mentir: 'minto mente mentem mentiu',
}
const ENDINGS = {
  ar: 'o a amos am ei ou aram ava avam ando ado ada ados adas e em emos ará arei aria',
  er: 'o e emos em i eu eram ia iam endo ido ida idos idas a am amos erá erei eria',
  ir: 'o e imos em i iu iram ia iam indo ido ida idos idas a am amos irá irei iria',
}
const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')

function forms(sense: string): Set<string> {
  const word = sense.split(' ')[0]!, irregular = IRREGULAR[word]
  if (irregular) return new Set(irregular.split(' '))
  const end = word.slice(-2) as keyof typeof ENDINGS
  if (word.length > 4 && end in ENDINGS) {
    const stem = word.slice(0, -2), tail = stem.at(-1)!
    // A letra final da raiz muda para manter o som: buscar, busque; pagar, pague; dançar, dance; conhecer, conheço.
    const soft = end === 'ar' ? { c: 'qu', g: 'gu', ç: 'c' }[tail] : { c: 'ç', g: 'j' }[tail]
    return new Set(ENDINGS[end].split(' ').flatMap(e => [stem + e, ...(soft ? [stem.slice(0, -1) + soft + e] : [])]))
  }
  // Nome ou adjetivo: só muda gênero e número.
  if (sense.includes(' ') || word.length < 4) return new Set()
  const base = word.replace(/[ao]$/, '')
  return new Set([word, `${word}s`, `${word}es`, ...(base === word ? [] : [`${base}a`, `${base}o`, `${base}as`, `${base}os`]),
    ...(word.endsWith('ão') ? [`${word.slice(0, -2)}ões`] : []), ...(word.endsWith('l') ? [`${word.slice(0, -1)}is`] : []), ...(word.endsWith('m') ? [`${word.slice(0, -1)}ns`] : [])])
}

/** Trecho da frase que traz o sentido; null quando não há um só candidato. As linhas conferidas à mão vencem a regra. */
export function pairPt(key: string, meaningPt: string, sentencePt: string): string | null {
  const known = checked.get(key)
  if (known !== undefined) return known || null
  const text = sentencePt.replace(/ \((?:começa com|use|três palavras)[^)]*\)$/, '')
  const only = (found: RegExpMatchArray[]) => (found.length === 1 ? found[0]![0] : null)
  const senses = meaningPt.replace(/\([^)]*\)/g, '').split(/[,;/]/).map(s => s.replace(/[….?!]+/g, '').trim().toLowerCase()).filter(Boolean)
  for (const s of senses) {
    const hit = only([...text.matchAll(new RegExp(`(?<![\\p{L}-])${s.replace(/[*+^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}-])`, 'giu'))])
    if (hit) return hit
  }
  for (const s of senses) {
    const all = forms(s), bare = new Set([...all].filter(f => f.length > 4).map(plain))
    const hit = only([...text.matchAll(/\p{L}+/gu)].filter(m => all.has(m[0].toLowerCase()) || bare.has(plain(m[0]))))
    if (hit) return hit
  }
  return null
}
