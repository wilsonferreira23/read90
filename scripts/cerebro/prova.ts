// Monta e corrige as provas dos alunos sintéticos.
// Uso: node scripts/cerebro/prova.ts montar|corrigir <pasta dos cadernos> <grupo> [pasta das jornadas]
// Grupo: dois (rápido e lento nos dias 1, 30, 60 e 90), fim (só o dia 90 deles), dez (pessoas.ts) ou base (nenhuma palavra lembrada).
// montar: um caderno por aluno, dia e prova, na língua inventada, só com o que a memória guardou.
// corrigir: confere as respostas e devolve a escrita ao inglês.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createContent } from '../../src/content/index.ts'
import { createVocab } from '../../src/content/vocab/index.ts'
import { inflections } from '../../src/content/vocab/inflect.ts'
import { partsOf, plainWords, SUFFIX, tokens, transparent } from './cerebro.ts'
import { decode, encode, stem, suffix, word } from './lingua.ts'
import { ngslWeight } from './ngsl.ts'
import { TEN } from './pessoas.ts'

type Question = { id: string; tipo: string; pt: string; opcoes: string[]; certa: number }
type Text = { id: string; genero: string; titulo: string | null; en: string; perguntas: Question[]; cognatas: string[]; nomes: string[] }
type Exam = { id: string; textos: Text[]; escritas: { id: string; pt: string; pontos: string[]; palavras: string }[] }
type Snap = { day: string; rec: string[]; prod: string[]; skills: string[]; /** blocos prontos que consegue escrever, pelo id */ blocks?: string[] }
const root = join(import.meta.dirname, '../../docs/evidencias/cerebro')
const read = <T>(f: string): T => JSON.parse(readFileSync(f, 'utf8')) as T
const exams = read<{ provas: Exam[] }>(join(root, 'provas.json')).provas
const [mode, dir, group, from = root] = process.argv.slice(2)
if (!dir || !['montar', 'corrigir'].includes(mode ?? '')) throw new Error('uso: node scripts/cerebro/prova.ts montar|corrigir <pasta> dois|fim|dez|base [jornadas]')
/** Ordem trocada entre os alunos, para a dificuldade de uma prova não parecer progresso. No fim, duas provas. */
const TWO: [student: string, day: string, exam: string][] = [
  ['rapido', '1', 'A'], ['rapido', '30', 'B'], ['rapido', '60', 'C'], ['rapido', '90', 'D'], ['rapido', '90', 'A'],
  ['lento', '1', 'B'], ['lento', '30', 'A'], ['lento', '60', 'D'], ['lento', '90', 'C'], ['lento', '90', 'B'],
]
const EVERY = { dois: TWO, fim: TWO.filter(x => x[1] === '90'), dez: TEN.map(([n, e]) => [n, '90', e] as [string, string, string]), base: ['A', 'B', 'C', 'D'].map(e => ['base', '0', e] as [string, string, string]) }[group as 'dois']
if (!EVERY) throw new Error(`grupo desconhecido: ${group}`)
const PLAN = EVERY.filter(([s]) => s === 'base' || existsSync(join(from, `${s}.json`)) || console.log('sem jornada:', s))
type Student = { perfil: { person: { cognate: number } }; lembra: Snap[] }
/** Quem não lembra de nada, nem de cognatas: o que se acerta só por dedução. */
const NOBODY: Student = { perfil: { person: { cognate: 0 } }, lembra: [{ day: '0', rec: [], prod: [], skills: [] }] }
const students = Object.fromEntries([...new Set(PLAN.map(x => x[0]))].map(n => [n, n === 'base' ? NOBODY : read<Student>(join(from, `${n}.json`))]))
const vocab = createVocab(), content = createContent()
const everything = [...new Set([...ngslWeight.keys(), ...Object.values(students).flatMap(s => s.lembra.flatMap(x => [...x.rec, ...x.prod])), ...exams.flatMap(e => e.textos.flatMap(t => tokens(t.en).flatMap(partsOf)))])].sort()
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
function sense(u: string): string {
  const pt = SUFFIX[u] ?? vocab.gloss(u) ?? COGNATE[u]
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
const name = (s: string, d: string, e: string) => `${s}-${d}-${e}`

if (mode === 'montar') {
  for (const [s, d, e] of PLAN) {
    const st = students[s]!, snap = st.lembra.find(x => x.day === d)!, exam = exams.find(x => x.id === e)!, chance = st.perfil.person.cognate
    const rules = [...new Set(snap.skills.map(x => x.replace(/\/(READ|WRITE)$/, '')))].map(rule).filter(Boolean)
    const out = [
      '# Caderno de prova', '', 'Este é um idioma que você está aprendendo. Você lembra só do que está escrito aqui.', '',
      ...(snap.rec.length ? ['Terminações: -ob marca plural ou ele/ela no presente; -im, passado; -ush, ação em curso; -aft, mais; -aftem, o mais; -wen, modo.', ''] : []),
      '## Regras que você lembra', ...(rules.length ? rules : ['Nenhuma.']), '', '## Leitura',
      ...exam.textos.flatMap(t => [
        '', `### Texto ${t.id} (${t.genero})`, ...(t.titulo ? [`**${encode(t.titulo, t.nomes)}**`] : []), encode(t.en, t.nomes), '',
        'Palavras deste texto que você lembra:',
        [...known(t, snap, chance)].sort().map(u => `${stem(u)} = ${sense(u)}`).join('; ') || 'nenhuma', '',
        ...t.perguntas.flatMap(q => [`${q.id}. ${q.pt}`, ...q.opcoes.map((o, i) => `   ${i}) ${o}`)]),
      ]),
      '', '## Escrita', 'Palavras que você consegue escrever de memória:',
      snap.prod.map(u => `${stem(u)} = ${sense(u)}`).join('; ') || 'nenhuma', '',
      ...(snap.blocks?.length ? ['Expressões prontas que você consegue escrever de memória:', snap.blocks.map(id => { const b = vocab.word(id)!; return `${encode(b.recallForm)} = ${b.meaningPt}` }).join('; '), ''] : []),
      ...exam.escritas.map(x => `${x.id}. ${x.pt} (${x.palavras} palavras)`),
    ]
    writeFileSync(join(dir, `${name(s, d, e)}.md`), out.join('\n'))
    console.log(name(s, d, e), 'palavras conhecidas nos textos', exam.textos.map(t => Math.round(cover(t, known(t, snap, chance)) * 100)).join(' '), 'regras', rules.length, 'escreve', snap.prod.length)
  }
} else {
  const results = []
  /** Palavras da escrita que o caderno não dava. Confere pelo radical escrito; terminação sobre radical conhecido vale, e nome próprio também. */
  const outside = (text: string, memory: Set<string>) => {
    const known = new Set([...memory].map(u => stem(u).toLowerCase()))
    return (text.match(/(?<![\p{L}])\p{L}+/gu) ?? []).filter(w => { const l = w.toLowerCase(); return !known.has(l) && !known.has(l.replace(/(?:ob|im|ush|aftem|aft|wen)$/, '')) && !(/^\p{Lu}/u.test(w) && decode(w).startsWith('⟨')) })
  }
  for (const [s, d, e] of PLAN) {
    const file = join(dir, `${name(s, d, e)}.respostas.json`)
    if (!existsSync(file)) { console.log('falta', file); continue }
    const got = read<{ leitura: Record<string, number | null>; escrita: Record<string, string> }>(file), exam = exams.find(x => x.id === e)!
    const all = exam.textos.flatMap(t => t.perguntas), hit = (l: Question[]) => l.filter(q => got.leitura[q.id] === q.certa).length
    const last = students[s]!.lembra.find(x => x.day === d)!, memory = new Set([...last.prod, ...(last.blocks ?? []).flatMap(id => tokens(vocab.word(id)!.recallForm).flatMap(partsOf))])
    /** Falha técnica, não erro de leitura: resposta ausente, fora de 0 a 3, ou palavra que o caderno não dava. */
    const faults = [
      ...all.filter(q => !(q.id in got.leitura) || !(got.leitura[q.id] === null || [0, 1, 2, 3].includes(got.leitura[q.id]!))).map(q => `leitura ${q.id}`),
      ...exam.escritas.flatMap(x => typeof got.escrita[x.id] !== 'string' ? [`escrita ${x.id}`] : outside(got.escrita[x.id]!, memory).map(w => `${x.id}: ${w}`)),
    ]
    results.push({
      falhas: faults,
      aluno: s, dia: d, prova: e, acertos: hit(all), de: all.length, emBranco: all.filter(q => got.leitura[q.id] == null).length,
      porTipo: Object.fromEntries(['principal', 'detalhe', 'inferencia'].map(k => [k, `${hit(all.filter(q => q.tipo === k))}/${all.filter(q => q.tipo === k).length}`])),
      porTexto: exam.textos.map(t => `${t.genero}: ${hit(t.perguntas)}/4`),
      escrita: exam.escritas.map(x => ({ id: x.id, pedido: x.pt, pontos: x.pontos, ingles: decode(got.escrita[x.id] ?? '') })),
    })
  }
  writeFileSync(join(dir, `resultado-${group}.json`), JSON.stringify(results, null, 1))
  for (const r of results) { console.log(`\n${r.aluno} dia ${r.dia} prova ${r.prova}: ${r.acertos}/${r.de} (${r.emBranco} em branco)${r.falhas.length ? ` FALHA: ${r.falhas.join(', ')}` : ''}`, r.porTipo, r.porTexto.join(' | ')); for (const x of r.escrita) console.log(`  ${x.id}: ${x.ingles}`) }
}

if (absent.size) throw new Error(`sem sentido em português: ${[...absent].join(' ')}`)
