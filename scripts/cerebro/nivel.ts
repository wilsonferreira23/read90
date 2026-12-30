// Prova por nível (A2, B1, B2), com perguntas abertas. Caderno igual ao de prova.ts, que está congelado e por isso não é compartilhado.
// Uso: node scripts/cerebro/nivel.ts montar|juntar|cego <prova-nivel.json> <pasta dos cadernos> [pasta das jornadas] [pessoas...]
// montar: um caderno por pessoa, só com o que ela lembra no dia 90. juntar: folhas de resposta sem pessoa nem versão, para o avaliador; a chave fica em chave.json.
// cego: as perguntas sem os textos, para ver o que se acerta só por palpite. O arquivo da prova não pode ser lido por quem escreve conteúdo.
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createContent } from '../../src/content/index.ts'
import { createVocab } from '../../src/content/vocab/index.ts'
import { inflections } from '../../src/content/vocab/inflect.ts'
import { partsOf, plainWords, SUFFIX, tokens, transparent } from './cerebro.ts'
import { decode, encode, stem, suffix, word } from './lingua.ts'
import { ngslWeight } from './ngsl.ts'

type Question = { id: string; tipo: string; pt: string; exigidos: string[]; naoVale: string[] }
type Text = { id: string; genero: string; titulo: string | null; en: string; perguntas: Question[]; cognatas: string[]; cognatasPt: Record<string, string>; nomes: string[] }
type Level = { nivel: string; textos: Text[]; escritas: { id: string; pt: string; palavras: string; pontos: string[]; rubrica: Record<string, string> }[] }
type Snap = { day: string; rec: string[]; prod: string[]; skills: string[]; /** blocos prontos que consegue escrever, pelo id */ blocks?: string[] }
const read = <T>(f: string): T => JSON.parse(readFileSync(f, 'utf8')) as T
const [mode, examFile, dir, from = '', ...people] = process.argv.slice(2)
if (!examFile || !dir || !['montar', 'juntar', 'cego'].includes(mode ?? '')) throw new Error('uso: node scripts/cerebro/nivel.ts montar|juntar|cego <prova> <cadernos> [jornadas] [pessoas...]')
const levels = read<{ niveis: Level[] }>(examFile).niveis, texts = levels.flatMap(l => l.textos), writings = levels.flatMap(l => l.escritas)
type Student = { perfil: { person: { cognate: number } }; lembra: Snap[] }
const students = Object.fromEntries(people.map(n => [n, read<Student>(join(from, `${n}.json`))]))
const vocab = createVocab(), content = createContent()
const everything = [...new Set([...ngslWeight.keys(), ...Object.values(students).flatMap(s => s.lembra.flatMap(x => [...x.rec, ...x.prod])), ...texts.flatMap(t => tokens(t.en).flatMap(partsOf))])].sort()
for (const u of everything) stem(u)

const demos = new Map(Array.from({ length: 89 }, (_, i) => content.practice(i + 1, 'x').find(x => x.model)).filter(x => !!x).map(x => [x.item.skillId, x.model!]))
const list = plainWords
const portuguese = new Set(list.flatMap(w => [w.meaningPt, w.sentencePt, w.recallPt.replace(/ \((começa|termina|tem quatro).*$/, '')]).join(' ').toLowerCase().match(/[a-zà-ú]+/g))
for (const w of ['would', 'like', 'some', 'rather', 'be', 'show', 'to', 'of', 'in', 'you', 'i', 'the', 'and', 'have', 'has']) portuguese.delete(w)
for (const w of ['no', 'do', 'a', 'as', 'me', 'use', 'pretender', 'decide', 'data', 'datas', 'continue']) portuguese.add(w)
const TOKEN = /[A-Za-zÀ-ú]+(?:['’][A-Za-z]+)?/g
/** Regra lembrada: a explicação do app sem nenhuma palavra inglesa. Entre aspas ou depois de dois-pontos tudo é exemplo. */
function rule(skill: string): string | null {
  const m = demos.get(skill)
  if (!m) return null
  const inside = new Set(tokens(m.en).map(t => t.toLowerCase()).filter(t => !portuguese.has(t)))
  const swap = (t: string) => { const l = t.toLowerCase(); return ['specify', 'setup'].includes(l) || inside.has(l) || /['’]/.test(t) || (!portuguese.has(l) && !!vocab.gloss(l)) ? word(t) : t }
  const note = m.notePt.replace(/(?<![\p{L}])-(ed|es|ing|est|er|ly|s|d)(?!\p{L})/gu, (_, e: string) => `\u0001${suffix(e)}\u0001`)
    .split(/(“[^”]*”|\u0001[^\u0001]*\u0001)/).map(x => x.startsWith('\u0001') ? x.slice(1, -1) : x.startsWith('“') ? encode(x) : x.replace(/(?<!\bse )\bfor\b|\bdo(?= (?:ou|you|not)\b)/gi, t => word(t)).replace(TOKEN, swap)).join('')
  return `- Exemplo: “${encode(m.en)}” ${note}`
}
/** Sentido de uma palavra lembrada. Sem sentido em português o caderno mostraria inglês: melhor parar. */
const irregular = new Map(list.flatMap(w => inflections(w.lemma).filter(f => vocab.gloss(f) === w.meaningPt).map(f => [f, w.lemma] as const)))
const COGNATE: Record<string, string> = Object.fromEntries('submit=enviar, apresentar;th=terminação de ordinal;e=eletrônico (prefixo);coordinate=coordenar;suitable=adequado;unchanged=sem mudança;brochure=folheto;cane=bengala, cana;circus=circo;rust=ferrugem;tale=conto, história;footprints=pegadas;grill=grelha, grelhar;spit=cuspir;pork=carne de porco;underwater=debaixo d’água;swell=inchar;vegetable=legume, verdura;fabric=tecido;hi=oi;spam=spam;nerve=nervo;super=super;dear=querido, prezado;dental=dentário;liquid=líquido;vinegar=vinagre;electronic=eletrônico;portion=porção;resort=resort;ribbon=fita;tennis=tênis;principal=diretor de escola;spreadsheet=planilha;froze=congelou;lyrics=letra de música;sauce=molho;supplier=fornecedor;basketball=basquete;forever=para sempre'.split(';').map(x => x.split('=') as [string, string]))
/** Sentido das cognatas da prova, dado por quem a escreveu. */
const EXAM: Record<string, string> = Object.fromEntries(texts.flatMap(t => Object.entries(t.cognatasPt).flatMap(([w, pt]) => partsOf(w).map(u => [u, pt]))))
function sense(u: string): string {
  const pt = SUFFIX[u] ?? vocab.gloss(u) ?? COGNATE[u] ?? EXAM[u]
  if (!pt) { absent.add(u); return '?' }
  return irregular.has(u) && !u.startsWith(irregular.get(u)!) ? `${pt} (outra forma de ${stem(irregular.get(u)!)})` : pt
}
const absent = new Set<string>()
/** Cognata fora do acervo do app: vale a lista do autor da prova e a chance do aluno, fixa por palavra. */
const seesWord = (u: string, chance: number) => [...u].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 1000 / 1000 < chance
function known(text: Text, snap: Snap, chance: number): Set<string> {
  const rec = new Set(snap.rec), extra = new Set(text.cognatas.flatMap(partsOf)), names = new Set(text.nomes.flatMap(n => n.split(/\s+/)))
  return new Set(tokens(`${text.titulo ?? ''} ${text.en}`).filter(t => !names.has(t.replace(/['’]s$/, ''))).flatMap(partsOf).filter(u => rec.has(u) || (!transparent(u) && extra.has(u) && seesWord(u, chance))))
}
const cover = (text: Text, k: Set<string>) => {
  const names = new Set(text.nomes.flatMap(n => n.split(/\s+/))), all = tokens(text.en).filter(t => !names.has(t.replace(/['’]s$/, ''))).flatMap(partsOf)
  return all.filter(u => k.has(u)).length / all.length
}
mkdirSync(dir, { recursive: true })
const hash = (x: string) => createHash('sha256').update(x).digest('hex').slice(0, 8)
if (mode === 'cego') {
  writeFileSync(join(dir, 'cego.md'), ['# Perguntas', '', ...texts.flatMap(t => [`### Texto ${t.id} (${t.genero})`, ...t.perguntas.map(q => `${q.id}. ${q.pt}`), ''])].join('\n'))
} else if (mode === 'montar') {
  for (const s of people) {
    const st = students[s]!, snap = st.lembra.find(x => x.day === '90')!, chance = st.perfil.person.cognate
    const rules = [...new Set(snap.skills.map(x => x.replace(/\/(READ|WRITE)$/, '')))].map(rule).filter(Boolean)
    writeFileSync(join(dir, `${s}.md`), [
      '# Caderno de prova', '', 'Este é um idioma que você está aprendendo. Você lembra só do que está escrito aqui.', '',
      'Terminações: -ob marca plural ou ele/ela no presente; -im, passado; -ush, ação em curso; -aft, mais; -aftem, o mais; -wen, modo.', '',
      '## Regras que você lembra', ...(rules.length ? rules : ['Nenhuma.']), '', '## Leitura',
      ...texts.flatMap(t => [
        '', `### Texto ${t.id} (${t.genero})`, ...(t.titulo ? [`**${encode(t.titulo, t.nomes)}**`] : []), encode(t.en, t.nomes), '',
        'Palavras deste texto que você lembra:', [...known(t, snap, chance)].sort().map(u => `${stem(u)} = ${sense(u)}`).join('; ') || 'nenhuma', '',
        ...t.perguntas.map(q => `${q.id}. ${q.pt}`),
      ]),
      '', '## Escrita', 'Palavras que você consegue escrever de memória:', snap.prod.map(u => `${stem(u)} = ${sense(u)}`).join('; ') || 'nenhuma', '',
      ...(snap.blocks?.length ? ['Expressões prontas que você consegue escrever de memória:', snap.blocks.map(id => { const b = vocab.word(id)!; return `${encode(b.recallForm)} = ${b.meaningPt}` }).join('; '), ''] : []),
      ...writings.map(x => `${x.id}. ${x.pt} (${x.palavras} palavras)`),
    ].join('\n'))
    console.log(s, 'palavras conhecidas por nível', levels.map(l => `${l.nivel} ${l.textos.map(t => Math.round(cover(t, known(t, snap, chance)) * 100)).join('/')}`).join(' '))
  }
} else {
  // Uma folha por pessoa, com nome sorteado pelo conteúdo: o avaliador não sabe de quem é nem de qual versão.
  const key: Record<string, string> = {}
  for (const s of people) {
    const got = read<{ leitura: Record<string, string | null>; escrita: Record<string, string> }>(join(dir, `${s}.respostas.json`)), id = hash(`${dir}/${s}`)
    const missing = [...texts.flatMap(t => t.perguntas.map(q => q.id)).filter(q => !(q in got.leitura)), ...writings.map(x => x.id).filter(x => typeof got.escrita[x] !== 'string')]
    if (missing.length) console.log('FALHA', s, missing.join(' '))
    key[id] = `${dir}/${s}`
    writeFileSync(join(dir, `folha-${id}.json`), JSON.stringify({
      leitura: texts.flatMap(t => t.perguntas).map(q => ({ id: q.id, pergunta: q.pt, exigidos: q.exigidos, naoVale: q.naoVale, resposta: got.leitura[q.id] ?? null })),
      escrita: writings.map(x => ({ id: x.id, pedido: x.pt, palavras: x.palavras, pontos: x.pontos, rubrica: x.rubrica, texto: decode(got.escrita[x.id] ?? '') })),
    }, null, 1))
  }
  writeFileSync(join(dir, 'chave.json'), JSON.stringify(key, null, 1))
}

if (absent.size) throw new Error(`${absent.size} palavras sem sentido em português`)
