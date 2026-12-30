import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { learningCsv, reportHtml, resultsCsv } from '../../src/main/data/export.ts'
import type { EvidenceDetail, ProgressView } from '../../src/shared/api.ts'
import { NOW } from './data-helpers.ts'

const rate = (hit: number, n: number) => ({ hit, n, label: 'Autonomia', note: null })
const view: ProgressView = {
  measures: [{ key: 'write', values: [10, null, 2], stalled: false }],
  errors: [
    { kind: 'free', weeks: [{ rate: 5, words: 120, annotated: 2, texts: 3 }, { rate: null, words: 0, annotated: 0, texts: 2 }], total: { rate: 5, words: 120, annotated: 2, texts: 5 }, done: { hit: 3, n: 4 }, omissions: 1, length: 60 },
    { kind: 'check', weeks: [], total: { rate: null, words: 0, annotated: 0, texts: 0 }, done: { hit: 0, n: 0 }, omissions: 0, length: null },
  ],
  completed: 12, calendarDays: 15, activeMinutes: 800, reducedSessions: 1, pending: { waiting: 2, disputed: 1, inconclusive: 0 },
  assessments: [{ ordinal: 1, date: '2026-03-01', modality: 'READ', score: null, scores: [100, null], judged: 1, total: 6, waiting: true }, { ordinal: 7, date: '2026-03-08', modality: 'READ', score: null, scores: [100, null], judged: 1, total: 6, waiting: false }],
  practice: [{ modality: 'WRITE', autonomy: rate(6, 10), h0: rate(6, 8), help: rate(2, 10), transfer: rate(1, 3), retention: rate(0, 0), independentUnits: 4 }],
  skills: [], cases: [], checks: [], weekly: null,
  tasks: [
    { ordinal: 90, title: 'Almoço', version: 'integrada.1', read: { hit: 2, n: 3 }, write: 81.25, facts: { hit: 4, n: 5 }, organization: 3, words: 42, range: [70, 100], extended: false, minutes: 18, assistance: 'H0', pending: false, autonomy: false, verdict: 'Ainda em prática', reason: 'Leitura: 2 de 3 respostas certas.', comparison: null },
    { ordinal: 120, title: 'Hospedagem', version: 'integrada.1', read: { hit: 0, n: 0 }, write: null, facts: { hit: 0, n: 0 }, organization: null, words: 80, range: [70, 100], extended: true, minutes: 20, assistance: 'H0', pending: true, autonomy: null, verdict: 'Aguardando correção', reason: 'Falta correção.', comparison: 'Ainda falta resultado para comparar com o dia 90.' },
  ], speed: [], yields: [], days: [{ ordinal: 1, date: '2026-03-01', activeMinutes: 70, reason: 'budget', sessionId: 's1' }],
  adaptive: [{
    modality: 'WRITE', protocolId: 'pr', enabled: true, state: 'trial', line: 'Ainda estamos comparando.', reason: 'Amostra pequena', a: { hit: 3, n: 5 }, b: { hit: 4, n: 5 },
    secondsA: 3600, secondsB: 1800, coverage: { hit: 5, n: 6 }, waiting: 2, lost: 1, invalid: 0, gapPoints: 20, lift: null, day30: { a: { hit: 1, n: 2 }, b: { hit: 2, n: 2 } }, decisionId: 'd1', limits: 'Só parte do treino',
  }],
  followup: { available: false, availableOn: null, status: 'none' }, report: null,
  tutor: { weeks: [{ firstOrdinal: 6, lastOrdinal: 12, date: '2026-03-12', textPt: 'Você usou <went> bem.' }, { firstOrdinal: 1, lastOrdinal: 5, date: '2026-03-05', textPt: 'semana antiga' }], targets: [] },
  formats: [], vocabulary: { introduced: 40, cognates: 0, consolidated: 6, due: 3, readingMinutes: 22, textsRead: 2, checks: [{ ordinal: 2, date: '2026-03-02', words: 250, result: { hit: 4, n: 6 } }] },
}
const entry = (answer: string): EvidenceDetail['entries'][number] => ({
  presentationId: 'p', attemptId: 'a', prompt: 'Escreva: "fui"', passage: null, answer, verdict: 'pending', score: null, assistance: 'H0', explanation: null, modality: 'WRITE', assessment: false, canDispute: false, disputed: false,
})
const hostile = '<script>alert(1)</script> & "aspas"'
const evidence: EvidenceDetail[] = [{ ordinal: 1, date: '2026-03-01', entries: [entry(hostile), entry('=HYPERLINK("http://x")'), entry('a,b\nc')] }]

test('AC42 HTML autocontido: texto escapado e fiel, denominadores, sem rede e sem nível', () => {
  const html = reportHtml(view, evidence, [], 'Wilson <b>', NOW, 'America/Sao_Paulo')
  assert.ok(html.includes('&#60;script&#62;alert(1)&#60;/script&#62; &#38; &#34;aspas&#34;'))
  assert.doesNotMatch(html, /<script|<b>|href=|src=|url\(|@import/)
  assert.match(html, /6 de 10 \(60%\)/)
  assert.match(html, /<td>1 de 3<\/td>/)
  assert.match(html, /<td>Mensagens do treino<\/td><td>5<\/td><td>120<\/td><td>2 de 5<\/td><td>3 de 4<\/td><td>1<\/td>/)
  assert.match(html, /<td>Medições da semana<\/td><td>Dados insuficientes<\/td>/)
  assert.match(html, /Ajustes exibidos por 100 palavras/)
  assert.match(html, /<td>90<\/td><td>Almoço<\/td><td>2 de 3<\/td><td>81,25<\/td><td>4 de 5<\/td><td>3 de 4<\/td><td>42 palavras, de 70 a 100 pedidas\. Extensão ainda não demonstrada<\/td><td>18<\/td><td>Ainda em prática<\/td>/)
  assert.match(html, /<td>Reteste<\/td><td>Hospedagem<\/td><td>–<\/td><td>–<\/td><td>–<\/td><td>–<\/td><td>80 palavras, de 70 a 100 pedidas<\/td><td>20<\/td><td>Aguardando correção<\/td>/)
  assert.match(html, /40 palavras apresentadas, 6 consolidadas/)
  assert.match(html, /<td>250<\/td><td>4 de 6<\/td>/)
  assert.match(html, /Treinos 6 a 12[^]*Você usou &#60;went&#62; bem\./)
  assert.doesNotMatch(html, /semana antiga/)
  assert.match(html, /Sem média: falta correção/)
  assert.match(html, /Sem média: questão sem nota/)
  assert.doesNotMatch(html, /\b[ABC][12]\b|fluente|intermediário/i)
})

test('AC42 CSV: BOM, aspas e proteção contra fórmula', () => {
  const csv = resultsCsv(evidence, view, [])
  assert.equal(csv.charCodeAt(0), 0xfeff)
  assert.ok(csv.includes('"<script>alert(1)</script> & ""aspas"""'))
  assert.ok(csv.includes(`"'=HYPERLINK(""http://x"")"`))
  assert.ok(csv.includes('"a,b\nc"'))
  assert.ok(csv.includes('2,2026-03-02,Leitura,medição de leitura,Texto de 250 palavras,,,,,,,,,4,6\r\n'))
  assert.ok(csv.includes(',,Escrita,erros identificados por 100 palavras,Mensagens do treino na semana 1: 120 palavras em textos avaliados integralmente,,,,5,,,,,2,3\r\n'))
  assert.ok(csv.includes(',,Escrita,erros identificados por 100 palavras,Mensagens do treino na semana 2: 0 palavras em textos avaliados integralmente,,,Dados insuficientes,,,,,,0,2\r\n'))
  assert.ok(csv.includes(',,Escrita,ajustes exibidos por 100 palavras,Mensagens do treino na semana 1,,,,10,'))
  assert.ok(csv.includes('90,,Leitura,tarefa integrada,Almoço (integrada.1),,,,,Sem ajuda,,,,2,3\r\n'))
  assert.ok(csv.includes('90,,Escrita,tarefa integrada,"Almoço (integrada.1): 42 palavras, de 70 a 100 pedidas. Extensão ainda não demonstrada",,,,81.25,Sem ajuda,,,,4,5\r\n'))
  assert.ok(csv.includes('90,,,tarefa integrada,Almoço (integrada.1): 18 minutos,,,Ainda em prática,,Sem ajuda,,Leitura: 2 de 3 respostas certas.,,,\r\n'))
  assert.ok(csv.includes('120,,Leitura,tarefa integrada,Hospedagem (integrada.1),,,,,Sem ajuda,,,,,\r\n'), 'sem correção não vira zero')
  assert.ok(csv.endsWith('palavras consolidadas de apresentadas,,,,,,,,,,6,40\r\n'))
  for (const start of ['+1', '-1', '@x', '\t=1', '  =1']) assert.ok(resultsCsv([{ ...evidence[0]!, entries: [entry(start)] }], view, []).includes(`'${start}`), start)
})

test('AC42 relatório de aprendizagem usa as colunas de qa/comparacoes.csv e deixa vazio o que falta', () => {
  const [header, main, day30, end] = learningCsv(view, NOW, () => ({ wins: 2, losses: 1, lastGap: null })).split('\r\n')
  assert.equal(header, readFileSync(new URL('../../qa/comparacoes.csv', import.meta.url), 'utf8').split(/\r?\n/)[0])
  assert.equal(main, '12,2026-03-02T12:00:00.000Z,Escrita,pr,7,8,6,5,0,5/6,,3,4,2,1,3600,1800,3,8,20,,,trial,Amostra pequena,d1')
  assert.equal(day30!.split(',').length, header!.split(',').length)
  assert.equal(end, '')
})
