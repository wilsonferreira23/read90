import type { ReadingText, VocabStore, VocabWord } from '../../domain/types.ts'
import { chunks } from '../chunks.ts'
import { extraGloss } from '../gloss-more.ts'
import { casual } from './casual.ts'
import cognateRows from './cognates.ts'
import d01 from './d01.ts'
import d16 from './d16.ts'
import d31 from './d31.ts'
import d46 from './d46.ts'
import d61 from './d61.ts'
import d76 from './d76.ts'
import { added, again, DAY_OF } from './early.ts'
import { easy } from './easy/index.ts'
import familyRows from './families.ts'
import falseRows from './false-friends.ts'
import grammar from './grammar.ts'
import { inflections } from './inflect.ts'
import { pairPt } from './pair.ts'
import { readings as written } from './readings.ts'

const PER_DAY = 12
const marked = (s: string): [text: string, form: string] => [s.replace(/[[\]]/g, ''), /\[(.+?)\]/.exec(s)?.[1] ?? '']

const wordOf = (line: string, day: number): VocabWord => {
  const [rank, head, meaningPt, distractors, sentence, sentencePt, recall, recallPt] = line.split('|') as [string, string, string, string, string, string, string, string]
  const lemma = head.replace('*', '')
  const [sentenceEn, form] = marked(sentence), [recallEn, recallForm] = marked(recall)
  return {
    id: `v-${lemma}`, lemma, rank: Number(rank), day, cognate: head.endsWith('*'),
    meaningPt, distractorsPt: distractors.split(';'), sentenceEn, sentencePt, form, recallEn, recallForm, recallPt,
  }
}
const listed = [d01, d16, d31, d46, d61, d76].flatMap(t => t.split('\n')).map((line, i) => wordOf(line, Math.floor(i / PER_DAY) + 1))

/** As gramaticais entram além das 12 do dia, quatro por dia a partir do primeiro; sem segunda frase, porque não têm escrita. */
const GRAMMAR_PER_DAY = 4
const functional: VocabWord[] = grammar.split('\n').map((line, i) => {
  const [rank, lemma, meaningPt, distractors, sentence, sentencePt] = line.split('|') as [string, string, string, string, string, string]
  const [sentenceEn, form] = marked(sentence)
  return {
    id: `g-${lemma.toLowerCase()}`, lemma, rank: Number(rank), day: Math.floor(i / GRAMMAR_PER_DAY) + 1, cognate: false, readOnly: true,
    meaningPt, distractorsPt: distractors.split(';'), sentenceEn, sentencePt, form, recallEn: sentenceEn, recallForm: form, recallPt: sentencePt,
  }
})
/** Contada antes de antecipar palavras, para os blocos e falsos cognatos não mudarem de lugar. */
const ranks = Array.from({ length: 90 }, (_, d) => listed.filter(w => w.day === d + 1).map(w => w.rank).sort((a, b) => a - b)[PER_DAY / 2] ?? 1)
const words = [...listed.map((w): VocabWord => DAY_OF[w.id] ? { ...w, day: DAY_OF[w.id]!, early: 'moved' } : w), ...added.split('\n').map((line): VocabWord => { const w = wordOf(line, 0); return { ...w, day: DAY_OF[w.id]!, early: 'added' } })]
const every = [...functional, ...words]

/** Blocos e falsos cognatos entram com a frequência do meio das palavras do dia, para passar à frente das mais raras. */
const middle = (day: number) => ranks[day - 1]!
/** Três sentidos de outras linhas da mesma lista, sempre os mesmos. */
const others = (meanings: string[], i: number, n: number) => [7, 19, 31].slice(0, n).map(k => meanings[(i + k) % meanings.length]!)
const chunkForm = (en: string, sentence: string) => { const f = en.replace(/…?\??$/, ''), at = sentence.toLowerCase().indexOf(f.toLowerCase()); return sentence.slice(at, at + f.length) }
const blocks: VocabWord[] = chunks.map((c, i) => ({
  id: c.id, lemma: c.en, rank: middle(c.day), day: c.day, cognate: false, ...c.en.includes('…') ? { readOnly: true as const } : {},
  meaningPt: c.meaningPt, distractorsPt: others(chunks.map(x => x.meaningPt), i, 3), sentenceEn: c.sentenceEn, sentencePt: c.sentencePt, form: chunkForm(c.en, c.sentenceEn),
  recallEn: c.recallEn, recallForm: chunkForm(c.en, c.recallEn), recallPt: c.recallPt,
}))
const readOnly = (id: string, lemma: string, rank: number, day: number, cognate: boolean, meaningPt: string, distractorsPt: string[], sentence: string, sentencePt: string): VocabWord => {
  const [sentenceEn, form] = marked(sentence)
  return { id, lemma, rank, day, cognate, readOnly: true, meaningPt, distractorsPt, sentenceEn, sentencePt, form, recallEn: sentenceEn, recallForm: form, recallPt: sentencePt }
}
const falseSplit = falseRows.split('\n').map(l => l.split('|') as [string, string, string, string, string])
/** Um a cada dois dias, a partir do 5. O sentido enganoso está sempre entre as opções. */
const falseFriends = falseSplit.map(([lemma, meaningPt, trap, sentence, pt], i): VocabWord => {
  const id = `f-${lemma}`, day = DAY_OF[id] ?? 5 + 2 * i
  return { ...readOnly(id, lemma, middle(day), day, false, meaningPt, [trap, ...others(falseSplit.map(x => x[1]), i, 2)], sentence, pt), ...DAY_OF[id] ? { early: 'moved' as const } : {} }
})
const COGNATES_PER_DAY = 7
/** Do dia 5 ao 89, sem os de prova. */
const cognateDays = Array.from({ length: 85 }, (_, i) => i + 5).filter(d => d % 30)
const cognateSplit = cognateRows.split('\n').map(l => l.split('|') as [string, string, string, string])
const cognates = cognateSplit.map(([lemma, meaningPt, sentence, pt], i) =>
  readOnly(`k-${lemma}`, lemma, i + 1, cognateDays[Math.floor(i / COGNATES_PER_DAY)]!, true, meaningPt, others(cognateSplit.map(x => x[1]), i, 3), sentence, pt))
const extras = [...blocks, ...falseFriends]

for (const w of [...every, ...extras, ...cognates]) { w.formPt = pairPt(`${w.id}:sentence`, w.meaningPt, w.sentencePt); w.recallFormPt = pairPt(`${w.id}:recall`, w.meaningPt, w.recallPt) }

for (const line of again.split('\n')) {
  const [lemma, sentence, pt] = line.split('|') as [string, string, string], w = words.find(x => x.lemma === lemma)!, [en, form] = marked(sentence)
  w.again = { en, form, pt, formPt: pairPt(`${w.id}:again`, w.meaningPt, pt) }
}

for (const l of familyRows.split('\n')) {
  const [form, origin, meaningPt] = l.split('|') as [string, string, string], w = words.find(x => x.lemma === origin) ?? every.find(x => x.lemma === origin)
  if (w) (w.family ??= []).push({ form, meaningPt })
}

/** Lema vence forma usada, que vence flexão; no empate, a palavra mais frequente. */
const senses = new Map<string, string>(), families = new Map<string, VocabWord>()
const add = (form: string, w: VocabWord) => { const k = form.toLowerCase(); if (!senses.has(k)) senses.set(k, w.meaningPt); if (!families.has(k)) families.set(k, w) }
for (const w of every) add(w.lemma, w)
// Formas cujo sentido não é o do lema, e o calendário, que a NGSL deixa fora da lista.
const OWN = `united=unido;born=nascido;glasses=óculos;building=prédio, construção;meeting=reunião;training=treinamento;pleased=contente;interested=interessado;interesting=interessante;painting=quadro, pintura;
feeling=sentimento, sensação;worried=preocupado;surprised=surpreso;surprising=surpreendente;opening=abertura;used=usado, usou; costumava (used to);married=casado;beginning=começo;ending=fim, final;writing=escrita, escrever;
reading=leitura, ler;drawing=desenho;broken=quebrado;lost=perdido, perdeu;closed=fechado, fechou;missing=que falta, desaparecido;following=seguinte;including=incluindo;lighting=iluminação;means=significa;housing=moradia;
clothing=roupas;shopping=compras;parking=estacionamento;related=relacionado;limited=limitado;concerned=preocupado;advanced=avançado;relaxed=relaxado;relaxing=relaxante;exciting=empolgante;higher=mais alto;lower=mais baixo, baixar;
savings=economias;earnings=ganhos;belongings=pertences;goods=mercadorias;thanks=obrigado, obrigada;stuck=preso, emperrado;known=conhecido;given=dado (de dar);best=o melhor;better=melhor;worst=o pior;worse=pior;later=mais tarde, depois;
latest=o mais recente;farther=mais longe;warning=aviso, alerta;recording=gravação;setting=configuração;monday=segunda-feira;tuesday=terça-feira;wednesday=quarta-feira;thursday=quinta-feira;friday=sexta-feira;saturday=sábado;sunday=domingo;
january=janeiro;february=fevereiro;march=março;april=abril;may=pode ser que; maio (May);june=junho;july=julho;august=agosto;september=setembro;october=outubro;november=novembro;december=dezembro;
earth=terra, a Terra;permanent=permanente;lazy=preguiçoso;disability=deficiência;recovery=recuperação;sixth=sexto;seventy=setenta;interpreter=intérprete;underground=subterrâneo, metrô;differently=de outro jeito;oh=ah, oh;ok=tudo bem;tv=TV;mr=senhor (antes do nome);
christmas=Natal;easter=Páscoa;english=inglês;portuguese=português;spanish=espanhol;french=francês;british=britânico;greek=grego;russian=russo;roman=romano;arabic=árabe;hungarian=húngaro;norwegian=norueguês;ukrainian=ucraniano;iranian=iraniano;mandarin=mandarim;
europe=Europa;africa=África;brazil=Brasil;mexico=México;london=Londres;japan=Japão;turkey=Turquia, peru (ave)`
for (const e of OWN.split(/;\n?(?=[a-z]+=)/)) { const [form, sense] = e.trim().split('=') as [string, string]; senses.set(form, sense) }
for (const w of words) { add(w.form, w); add(w.recallForm, w) }
for (const w of words) for (const f of inflections(w.lemma)) add(f, w)

/** Último recurso do glossário: palavras que só têm cartão de leitura. */
const cards = new Map([...falseFriends, ...cognates].flatMap(w => [w.lemma, w.form, ...inflections(w.lemma)].map(f => [f.toLowerCase(), w.meaningPt] as const)).reverse())

/** Palavra do acervo a que a forma pertence, mesmo quando a forma tem sentido próprio. */
export const familyOf = (form: string): VocabWord | null => families.get(form.toLowerCase()) ?? null

export function createVocab(readings: ReadingText[] = written): VocabStore {
  return {
    words: day => [...every, ...extras].filter(w => w.day === day),
    cognates: day => cognates.filter(w => w.day === day),
    word: id => [...every, ...extras, ...cognates].find(w => w.id === id) ?? null,
    reading: day => readings.find(r => r.day === day) ?? null,
    readingById: id => [...readings, ...easy, ...casual].find(r => r.id === id) ?? null,
    easyReads: day => easy.filter(r => r.day === day),
    casual: () => casual,
    // Forma com sentido próprio (building, meeting) não é a palavra do acervo: revisar "construir" não ensinaria "prédio".
    find: form => { const w = familyOf(form); return w && senses.get(form.toLowerCase()) === w.meaningPt ? w : null },
    // Contrações (it's, can't) têm entrada própria no complemento; sem o final, o sentido seria outro.
    gloss: word => (/['’]/.test(word) ? extraGloss(word) : null) ?? senses.get(word.toLowerCase().replace(/[’']s?$/, '')) ?? extraGloss(word) ?? cards.get(word.toLowerCase().replace(/[’']s?$/, '')) ?? null,
  }
}
