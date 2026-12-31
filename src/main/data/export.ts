import { FOLLOWUP_ORDINAL } from './progress.ts'
import type { Explained } from '../ports.ts'
import type { ReadingRecord } from '../session/reading.ts'
import type { AdaptiveSummary, EvidenceDetail, Fraction, Modality, ProgressView } from '../../shared/api.ts'

const MODALITY: Record<Modality, string> = { READ: 'Leitura', WRITE: 'Escrita' }
const VERDICT: Record<EvidenceDetail['entries'][number]['verdict'], string> = {
  pass: 'Acerto', partial: 'Parcial', miss: 'Erro', pending: 'Aguardando correção', inconclusive: 'Inconclusivo',
}
const WRITING = { free: 'Mensagens do treino', check: 'Medições da semana', exam: 'Provas' } as const
const HELP = { H0: 'Sem ajuda', H1: 'Pista 1', H2: 'Pista 2', H3: 'Pista 3', H4: 'Resposta mostrada' } as const
const GROUP = { alone: 'Já faço sozinho', help: 'Ainda preciso de ajuda', next: 'Próxima revisão' } as const
const REASON: Record<string, string> = { budget: 'Tempo do dia concluído', complete: 'Conteúdo do dia concluído', reduced: 'Carga reduzida', maintained: 'Manutenção', exhausted: 'Atividades do dia esgotadas' }

const ORIGIN: Record<ReadingRecord['origin'], string> = { app: 'Texto do app', news: 'Notícia', own: 'Texto seu', casual: 'Inglês informal' }
const RATING = { liked: 'Gostei', hard: 'Difícil', boring: 'Não curti' } as const
/** Título, fonte e link; o texto das notícias nunca sai no relatório. */
const origin = (r: ReadingRecord) => ORIGIN[r.origin] + (r.easy ? ', versão fácil feita pelo Claude' : '')

const extension = (t: ProgressView['tasks'][number]) => `${t.words} palavras, de ${t.range[0]} a ${t.range[1]} pedidas${t.extended ? '' : '. Extensão ainda não demonstrada'}`

// ---------- CSV ----------
type Cell = string | number | boolean | null | undefined
/** Texto que uma planilha executaria como fórmula ganha apóstrofo. Números ficam intactos. */
function cell(value: Cell): string {
  if (value === null || value === undefined) return ''
  if (typeof value !== 'string') return typeof value === 'boolean' ? (value ? 'sim' : 'não') : String(value)
  const text = /^[\s\uFEFF]*[=+\-@＝＋－＠]/.test(value) || /^[\t\r\n]/.test(value) ? `'${value}` : value
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}
export function toCsv(header: string[], rows: Cell[][]): string {
  return '\uFEFF' + [header, ...rows].map(row => row.map(cell).join(',')).join('\r\n') + '\r\n'
}

/** Respostas, medições de leitura e totais de palavras na mesma planilha; a coluna `tipo` separa. */
export function resultsCsv(evidence: EvidenceDetail[], { vocabulary, errors, measures, tasks }: ProgressView, readings: ReadingRecord[], explained: Explained[] = []): string {
  return toCsv(
    ['dia', 'data', 'modalidade', 'tipo', 'enunciado', 'texto_lido', 'resposta', 'resultado', 'nota', 'ajuda', 'contestada', 'explicacao', 'tentativa_id', 'acertos', 'total'],
    [...evidence.flatMap(day => day.entries.map(e => [
      day.ordinal, day.date, MODALITY[e.modality], e.assessment ? 'avaliação' : 'treino', e.prompt, e.passage, e.answer,
      VERDICT[e.verdict], e.score, HELP[e.assistance], e.disputed, e.explanation, e.attemptId, null, null,
    ])),
    ...vocabulary.checks.map((c): Cell[] => [c.ordinal, c.date, MODALITY.READ, 'medição de leitura', `Texto de ${c.words} palavras`, ...Array<null>(8).fill(null), c.result.hit, c.result.n]),
    ...tasks.flatMap((t): Cell[][] => {
      const row = (modality: Cell, text: string, verdict: Cell, score: Cell, note: Cell, of: Fraction | null): Cell[] =>
        [t.ordinal, null, modality, 'tarefa integrada', `${t.title} (${t.version})${text}`, null, null, verdict, score, HELP[t.assistance], null, note, null, of?.n ? of.hit : null, of?.n || null]
      return [row(MODALITY.READ, '', null, null, null, t.read), row(MODALITY.WRITE, `: ${extension(t)}`, null, t.write, null, t.facts),
        row(null, `: ${t.minutes} minutos`, t.verdict, null, [t.reason, t.comparison].filter(Boolean).join(' '), null)]
    }),
    // Acertos e total trazem a cobertura: textos avaliados integralmente, de quantos havia.
    ...errors.flatMap(e => e.weeks.flatMap((w, i): Cell[][] => w.texts ? [[null, null, MODALITY.WRITE, 'erros identificados por 100 palavras', `${WRITING[e.kind]} na semana ${i + 1}: ${w.words} palavras em textos avaliados integralmente`,
      null, null, w.rate === null ? 'Dados insuficientes' : null, w.rate, null, null, null, null, w.annotated, w.texts]] : [])),
    ...(measures.find(m => m.key === 'write')?.values ?? []).flatMap((v, i): Cell[][] => v === null ? [] : [[null, null, MODALITY.WRITE, 'ajustes exibidos por 100 palavras', `Mensagens do treino na semana ${i + 1}`, null, null, null, v, ...Array<null>(6).fill(null)]]),
    ...readings.map((r): Cell[] => [null, r.date, MODALITY.READ, 'leitura extra', r.title, null, r.rating && RATING[r.rating], origin(r), null, null, null, r.url && `${r.source}: ${r.url}`, null, null, null]),
    // Resposta sem ajuda depois de ver a explicação: conta o que houve, sem dizer que foi por causa dela.
    ...explained.flatMap((e): Cell[][] => ([['resposta seguinte', e.next], ['outra situação', e.other], ['depois de sete dias', e.week]] as const).map(([when, f]) => [null, null, MODALITY.WRITE, `depois da explicação: ${when}`, `${e.concept} (${e.version}, ${e.kind})`, null, null, null, null, null, null,
      `Vista ${e.shown} vezes, ${e.seconds} s, revista ${e.replays}, outra forma ${e.more}, professor ${e.asked}, interrompida ${e.cut}`, null, f.hit, f.n])),
    [null, null, null, 'palavras consolidadas de apresentadas', ...Array<null>(9).fill(null), vocabulary.consolidated, vocabulary.introduced]],
  )
}

const LEARNING = ['marco', 'data_utc', 'modalidade', 'protocolo', 'horizonte_dias', 'pares_atribuidos', 'pares_maduros', 'pares_completos',
  'pares_contaminados', 'cobertura_fracao', 'semanas_distintas', 'acertos_a', 'acertos_b', 'vitorias_b', 'derrotas_b', 'segundos_a', 'segundos_b',
  'acertos_hora_a', 'acertos_hora_b', 'diferenca_pp', 'ganho_relativo_pct', 'diferenca_ultimos_dez_pp', 'estado', 'motivo', 'decisao_id']
/** Campos que a tela não mostra, tirados do resumo gravado na decisão. Ausente = célula vazia. */
export type DecisionNumbers = { wins?: number; losses?: number; weeks?: number; lastGap?: number | null }

/** Colunas de qa/comparacoes.csv. Sem base, a estimativa fica vazia e o motivo explica. */
export function learningCsv(view: ProgressView, now: number, numbers: (decisionId: string) => DecisionNumbers): string {
  const perHour = (f: Fraction, seconds: number) => f.n && seconds > 0 ? round(f.hit * 3600 / seconds) : null
  const points = (x: number | null | undefined) => typeof x === 'number' ? round(x * 100) : null
  const rows = view.adaptive.flatMap((s: AdaptiveSummary): Cell[][] => {
    const d = s.decisionId ? numbers(s.decisionId) : {}
    const head = [view.completed, new Date(now).toISOString(), MODALITY[s.modality], s.protocolId]
    const main: Cell[] = [...head, 7, s.coverage.n + s.waiting, s.coverage.n, s.coverage.hit, s.invalid,
      s.coverage.n ? `${s.coverage.hit}/${s.coverage.n}` : null, d.weeks, s.a.hit, s.b.hit, d.wins, d.losses, s.secondsA, s.secondsB,
      perHour(s.a, s.secondsA), perHour(s.b, s.secondsB), s.gapPoints, s.lift, points(d.lastGap), s.state, s.reason, s.decisionId]
    // Horizonte secundário é descritivo: só contagens, sem ganho por hora nem decisão.
    const day30: Cell[] = [...head, 30, null, null, s.day30.a.n, null, null, null, s.day30.a.hit, s.day30.b.hit,
      ...Array<null>(9).fill(null), s.state, 'Acompanhamento de 30 dias (não decide nada)', null]
    return [main, day30]
  })
  return toCsv(LEARNING, rows)
}

// ---------- HTML ----------
const round = (x: number) => Math.round(x * 100) / 100
const esc = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
const pt = (x: number) => x.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
/** Abaixo de 5 observações, só a fração (§11). */
const fraction = (f: Fraction) => !f.n ? '–' : f.n < 5 ? `${f.hit} de ${f.n}` : `${f.hit} de ${f.n} (${Math.round(100 * f.hit / f.n)}%)`
const table = (head: string[], rows: unknown[][], empty: string) => rows.length
  ? `<div class="scroll"><table><thead><tr>${head.map(h => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
  : `<p>${esc(empty)}</p>`

export function reportHtml(view: ProgressView, evidence: EvidenceDetail[], readings: ReadingRecord[], name: string, now: number, timezone: string): string {
  const date = new Date(now).toLocaleString('pt-BR', { timeZone: timezone, dateStyle: 'long', timeStyle: 'short' })
  const { pending, vocabulary } = view, week = view.tutor.weeks[0], shown = view.measures.find(m => m.key === 'write')?.values ?? []
  return `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>Relatório Read90</title><style>
body{font:17px/1.55 Geist,Inter,-apple-system,sans-serif;color:#1c1812;background:#f5ecd7;max-width:920px;margin:48px auto;padding:0 24px}
h1{font-weight:500;letter-spacing:-.03em;font-size:44px;line-height:1.1;margin:0 0 8px}h2{font-weight:500;font-size:26px;margin:48px 0 8px}h3{font-weight:600;font-size:18px;margin:32px 0 4px}
p{margin:8px 0}.muted{color:#635b4c}.scroll{overflow-x:auto}table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}
th,td{text-align:left;vertical-align:top;padding:10px 16px 10px 0;border-bottom:1px solid #ddd0b4}th{font-weight:500;color:#635b4c}
.text{white-space:pre-wrap;overflow-wrap:anywhere}article{border-bottom:1px solid #ddd0b4;padding:12px 0}
@media print{body{margin:0;background:#fff}article{break-inside:avoid}}
</style></head><body>
<h1>Relatório de ${esc(name)}</h1>
<p class="muted">Gerado em ${esc(date)}. Contém suas respostas em texto claro.</p>
<p>${view.completed} de 90 treinos concluídos em ${view.calendarDays} dias de calendário. ${pt(Math.round(view.activeMinutes))} minutos ativos. ${view.reducedSessions} com carga reduzida.</p>
<p>${pending.waiting} respostas aguardando correção, ${pending.disputed} contestadas, ${pending.inconclusive} inconclusivas. Elas não entram como erro.</p>
<p class="muted">Este relatório descreve o que você fez no Read90. Não é certificado nem indica nível de inglês.</p>
<h2>Avaliações sem ajuda</h2>
${table(['Treino', 'Data', 'Modalidade', 'Média do núcleo', 'Notas', 'Corrigidas'], view.assessments.map(a => [a.ordinal, a.date, MODALITY[a.modality],
    a.score !== null ? pt(a.score) : a.waiting ? 'Sem média: falta correção' : 'Sem média: questão sem nota', a.scores.map(s => s === null ? '–' : pt(s)).join(' · '), `${a.judged} de ${a.total}`]), 'Nenhuma avaliação concluída.')}
<h2>Casos práticos</h2>
${table(['Treino', 'Caso', 'Leitura', 'Escrita', 'Resultado', 'Detalhe crítico'], view.cases.map(c => [c.ordinal, c.title, c.read === null ? '–' : pt(c.read), c.write === null ? '–' : pt(c.write), c.verdict, c.criticalDetail]), 'Nenhum caso respondido.')}
<h2>Ler e responder</h2>
${table(['Treino', 'Texto', 'Leitura', 'Escrita', 'Pontos do pedido', 'Organização', 'Extensão', 'Minutos', 'Resultado', 'Observação'], view.tasks.map(t => [t.ordinal === FOLLOWUP_ORDINAL ? 'Reteste' : t.ordinal, t.title, t.read.n ? `${t.read.hit} de ${t.read.n}` : '–', t.write === null ? '–' : pt(t.write),
    t.facts.n ? `${t.facts.hit} de ${t.facts.n}` : '–', t.organization === null ? '–' : `${t.organization} de 4`, extension(t), t.minutes, t.verdict, [t.reason, t.comparison].filter(Boolean).join(' ')]), 'Aparece nos dias 30, 60 e 90.')}
<p class="muted">Um texto inédito, três perguntas e uma resposta em inglês, sem ajuda. Fica fora da média das avaliações.</p>
<h2>Prática diária</h2>
${table(['Modalidade', 'Medida', 'Resultado', 'Observação'], view.practice.flatMap(p => [
    ...[p.autonomy, p.h0, p.help, p.transfer, p.retention].map(r => [MODALITY[p.modality], r.label, fraction(r), r.note]),
    [MODALITY[p.modality], 'Unidades independentes', p.independentUnits, null],
  ]), 'Nenhuma prática registrada.')}
<h2>Erros na escrita</h2>
${table(['Textos', 'Erros identificados por 100 palavras', 'Palavras', 'Avaliados integralmente', 'Pedido cumprido sem ajuda', 'Sem um fato essencial'], view.errors.map(e => [WRITING[e.kind],
    e.total.rate === null ? 'Dados insuficientes' : pt(e.total.rate), e.total.words, `${e.total.annotated} de ${e.total.texts}`, `${e.done.hit} de ${e.done.n}`, e.omissions]), 'Nenhum texto escrito.')}
<p class="muted">Só textos livres dos treinos 1 a 90, da primeira tentativa, sem ajuda nem colagem. Estilo e pontuação não contam. Texto que não foi avaliado por inteiro não entra na conta.</p>
${table(['Semana', 'Erros identificados por 100 palavras', 'Avaliados integralmente', 'Ajustes exibidos por 100 palavras'], (view.errors[0]?.weeks ?? []).map((w, i) => [i + 1,
    w.rate === null ? 'Dados insuficientes' : pt(w.rate), `${w.annotated} de ${w.texts}`, shown[i] == null ? '–' : pt(shown[i])]), 'Nenhuma mensagem escrita.')}
<p class="muted">Semanas das mensagens do treino. O corretor mostra no máximo dois ajustes por texto, então um texto maior dá um número menor na última coluna. Ela não mostra se você melhorou.</p>
<h2>Habilidades</h2>
${table(['Situação', 'Habilidade', 'Modalidade', 'Exemplo seu'], view.skills.map(s => [GROUP[s.group], s.label, MODALITY[s.modality], s.example]), 'Nenhuma habilidade observada.')}
<h2>Resultado por hora e velocidade</h2>
${table(['Modalidade', 'Retomadas certas', 'Observadas de elegíveis', 'Minutos ativos', 'Por hora', 'Observação'], view.yields.map(y => [MODALITY[y.modality], `${y.passed} de ${y.observed}`, `${y.observed} de ${y.eligible}`, pt(y.minutes), y.perHour === null ? '–' : pt(y.perHour), y.note]), 'Ainda sem medidas.')}
${table(['Modalidade', 'Mediana', 'Amostra', 'Observação'], view.speed.map(s => [MODALITY[s.modality], s.median === null ? '–' : `${pt(s.median)} ${s.unit}`, s.n, s.note]), 'Ainda sem medidas de velocidade.')}
<h2>Formatos de treino comparados</h2>
${table(['Modalidade', 'Formato A', 'Formato B', 'Pares completos', 'Situação', 'Limites'], view.adaptive.map(a => [MODALITY[a.modality], fraction(a.a), fraction(a.b), `${a.coverage.hit} de ${a.coverage.n}`, a.line, a.limits]), 'Nenhuma comparação iniciada.')}
<h2>Palavras e leitura extra</h2>
<p>${vocabulary.introduced} palavras apresentadas, ${vocabulary.consolidated} consolidadas. ${vocabulary.textsRead} textos extras lidos em ${pt(Math.round(vocabulary.readingMinutes))} minutos.</p>
<p class="muted">Consolidada: você acertou a palavra em dois dias, com 7 dias ou mais entre eles. São só as palavras deste treino, não tudo o que você conhece.</p>
${table(['Treino', 'Data', 'Palavras do texto', 'Acertos'], vocabulary.checks.map(c => [c.ordinal, c.date, c.words, `${c.result.hit} de ${c.result.n}`]), 'Nenhuma medição de leitura feita.')}
${table(['Data', 'Leitura extra', 'Tipo', 'Fonte', 'Minutos', 'Sua opinião'], readings.map(r => [r.date, r.title, origin(r), r.url ? `${r.source}, ${r.url}` : '–', r.minutes, r.rating ? RATING[r.rating] : '–']), 'Nenhuma leitura extra feita.')}
${week ? `<h2>Última análise semanal do professor</h2>
<p class="muted">Treinos ${week.firstOrdinal} a ${week.lastOrdinal}, ${esc(week.date)}. Texto escrito pelo Claude a partir dos seus treinos.</p>
<p class="text">${esc(week.textPt)}</p>
` : ''}<h2>Treinos</h2>
${table(['Treino', 'Data', 'Minutos ativos', 'Encerramento'], view.days.map(d => [d.ordinal, d.date, pt(Math.round(d.activeMinutes)), REASON[d.reason] ?? d.reason]), 'Nenhum treino concluído.')}
<h2>Suas respostas</h2>
${evidence.map(day => `<h3>Treino ${day.ordinal}, ${esc(day.date)}</h3>${day.entries.map(e => `<article>
<p class="text">${esc(e.prompt)}</p>${e.passage ? `<p class="text muted" lang="en-US">${esc(e.passage)}</p>` : ''}
<p class="text"><strong>Sua resposta:</strong> ${esc(e.answer) || '<span class="muted">Ainda não sei</span>'}</p>
<p class="muted">${MODALITY[e.modality]}, ${e.assessment ? 'avaliação' : 'treino'}. ${VERDICT[e.verdict]}${e.score === null ? '' : `, nota ${pt(e.score)}`}. ${HELP[e.assistance]}.${e.disputed ? ' Contestada.' : ''}</p>
${e.explanation ? `<p class="text">${esc(e.explanation)}</p>` : ''}</article>`).join('')}`).join('') || '<p>Nenhuma resposta registrada.</p>'}
</body></html>
`
}
