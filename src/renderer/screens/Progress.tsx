import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { AdaptiveSummary, DecisionEvidence, EvidenceDetail, ProgressView } from '../../shared/api.ts'
import { Assessments, Checks, Exam, Journey, JourneyKey, Key, Practice, Spark, Strokes, Thread, Words, reasons } from '../charts.tsx'
import { useAction, useLoad } from '../client.ts'
import type { Failure } from '../client.ts'
import { Disclosure } from '../controls.tsx'
import { Button, ErrorNote, Title, assistanceLabel, date, dayLabel, minutes, modalityLabel, plural, rate } from '../ui.tsx'
import { TutorWeeks } from './Tutor.tsx'

const verdicts = { pass: 'Certo', partial: 'Parcial', miss: 'A rever', pending: 'Aguardando correção', inconclusive: 'Inconclusivo' }

export function Progress({ onFollowup, starting, startError }: { onFollowup(): void; starting: boolean; startError: Failure | null }) {
  const { data: p, error, load } = useLoad('getProgress')
  const evidence = useAction()
  const exporter = useAction()
  const [detail, setDetail] = useState<{ sessionId: string; view: EvidenceDetail } | null>(null)
  const [path, setPath] = useState<string | null>(null)
  const from = useRef<string | null>(null)

  const open = async (sessionId: string, opener?: string) => {
    const view = await evidence.run('getEvidence', { sessionId })
    if (!view) return
    if (opener) from.current = opener
    setDetail({ sessionId, view })
    window.scrollTo(0, 0)
  }
  // Ao voltar do detalhe, foco e rolagem retornam ao dia que foi aberto.
  useEffect(() => {
    const el = detail ? null : document.getElementById(from.current ?? '')
    if (!el) return
    for (let d = el.closest('details'); d; d = d.parentElement!.closest('details')) d.open = true
    el.focus()
  }, [detail])

  if (detail) return <Evidence detail={detail.view} onBack={() => setDetail(null)} onChange={() => void open(detail.sessionId)} />
  if (!p) return <section className="column page"><Title>Evolução</Title><ErrorNote error={error} onRetry={() => void load()} /></section>

  const exportAs = async (format: 'html' | 'csv') => setPath((await exporter.run('exportReport', { format }))?.path ?? null)
  const waiting = p.pending.waiting + p.pending.disputed + p.pending.inconclusive

  const weekly = (['read', 'accuracy'] as const).flatMap((key) => p.measures.filter((w) => w.key === key).map((w) => ({ ...w, key })))
  const stalled = weekly.filter((w) => w.stalled).map((w) => MEASURE[w.key].short)
  const errors = p.errors.find((e) => e.kind === 'free')?.weeks ?? []
  // A cobertura é da mesma semana que o número mostrado; sem número, da última com texto.
  const covered = errors.findLast((w) => w.rate !== null) ?? errors.findLast((w) => w.texts > 0)
  const shown = p.measures.find((w) => w.key === 'write')?.values ?? []
  const [milestone, ...earlier] = [...new Set(p.cases.map((c) => c.ordinal))].sort((a, b) => b - a)
  // A mais comprida da medição mais nova que tiver alguma certa.
  const [best] = p.checks.map((c) => ({ ordinal: c.ordinal, answer: c.answers.filter((a) => a.pass).map((a) => a.answer).sort((a, b) => b.split(/\s+/).length - a.split(/\s+/).length)[0] })).filter((b): b is { ordinal: number; answer: string } => !!b.answer)
  const situations = (o: number) => (
    <Table key={o} head={[dayLabel(o), 'Leitura', 'Escrita', 'Resultado']} rows={p.cases.filter((c) => c.ordinal === o).map((c) => [
      <>{c.title}{c.criticalDetail && <small>{c.criticalDetail}</small>}</>,
      c.read === null ? '—' : Math.round(c.read), c.write === null ? '—' : Math.round(c.write), c.verdict,
    ])} />
  )

  return (
    <section className="column page progress">
      <Title focus={!from.current}>Evolução</Title>
      <Thread done={p.completed} still={!!from.current} />
      {p.completed === 0 ? <p className="lead">Cada treino desfaz um pouco deste nó.</p> : (
        <>
          <div className="tally">
            <p><b>{p.completed}</b> de 90 treinos</p>
            <p className="lead">{p.activeMinutes > 0 && `${minutes(p.activeMinutes)} em `}{plural(p.calendarDays, 'dia corrido', 'dias corridos')}</p>
          </div>
          <Journey days={p.days} disabled={evidence.busy} onOpen={(id) => void open(id, `day-${id}`)} />
        </>
      )}
      <ErrorNote error={evidence.error} />
      {waiting > 0 && <p className="note">Correções pendentes: {[[p.pending.waiting, 'aguardando'], [p.pending.disputed, 'em revisão'], [p.pending.inconclusive, 'sem conclusão']].filter(([n]) => n).map(([n, l]) => `${n} ${l}`).join(', ')}</p>}
      {p.followup.available && p.followup.status !== 'done' && (
        <div className="retest">
          <p>{p.followup.status === 'open' ? 'Reteste começado' : 'Reteste disponível'}</p>
          <Button kind="primary" disabled={starting} onClick={onFollowup}>{p.followup.status === 'open' ? 'Retomar reteste' : 'Fazer reteste'}</Button>
        </div>
      )}
      <ErrorNote error={startError} />

      {p.assessments.length > 0 && <div className="part pair"><Exam m="READ" rows={p.assessments} /><Exam m="WRITE" rows={p.assessments} /></div>}

      {p.vocabulary.introduced > 0 && (
        <section className="part">
          <h2>Suas palavras</h2>
          <p className="big">{p.vocabulary.consolidated || p.vocabulary.introduced}</p>
          <Strokes n={p.vocabulary.introduced} full={p.vocabulary.consolidated} />
          <p className="note">{p.vocabulary.consolidated ? `${p.vocabulary.consolidated === 1 ? 'Já fixada' : 'Já fixadas'}, de ${plural(p.vocabulary.introduced, 'vista', 'vistas')}` : `${p.vocabulary.introduced === 1 ? 'Vista' : 'Vistas'} até agora, nenhuma fixada ainda`}</p>
        </section>
      )}

      {p.weekly ? (
        <section className="part">
          <h2>Antes e agora</h2>
          <div className="pair">{[p.weekly.before, p.weekly.after].map((w) => <Sheet key={w.date + w.prompt} above={date(w.date)} text={w.answer} />)}</div>
          <p className="note">{p.weekly.difference}</p>
        </section>
      ) : best && (
        <section className="part">
          <h2>Sua maior frase certa</h2>
          <Sheet above={`${dayLabel(best.ordinal)}, sem ajuda`} text={best.answer} />
        </section>
      )}

      <section className="part more">
        <Disclosure title="Ver detalhes">
          <Disclosure title={<h2>Provas</h2>}>
            <Section title="Avaliações sem ajuda">
              {p.assessments.length === 0 ? <p className="note">Nenhuma avaliação entregue ainda.</p> : <Assessments rows={p.assessments} />}
            </Section>
            {p.assessments.length > 0 && (
              <Disclosure title="Notas de cada avaliação">
                <Table head={['Avaliação', 'Notas', 'Média']} rows={p.assessments.map((a) => [
                  <>{dayLabel(a.ordinal)}, {modalityLabel[a.modality].toLowerCase()}<small>{date(a.date)}</small></>,
                  a.scores.map((s) => (s === null ? '—' : String(Math.round(s))).padStart(4, '\u2007')).join(''),
                  a.score === null ? `${a.judged} de ${a.total} corrigidas` : Math.round(a.score),
                ])} />
                <p className="note">Uma única resposta muda a média em até 17 pontos. Compare mais de uma avaliação antes de tirar conclusões.</p>
              </Disclosure>
            )}
            <Section title="Situações práticas">
              {milestone === undefined ? <p className="note">As quatro situações aparecem nos dias 1, 30, 60 e 90.</p> : situations(milestone)}
              {earlier.length > 0 && <Disclosure title="Dias anteriores">{earlier.map(situations)}</Disclosure>}
            </Section>
            {p.tasks.length > 0 && (
              <Section title="Ler e responder">
                <Table head={['Dia', 'Leitura', 'Escrita', 'Resultado']} rows={p.tasks.map((t) => [
                  <>{dayLabel(t.ordinal)}{t.reason && <small>{t.reason}</small>}</>, t.read.n ? `${t.read.hit} de ${t.read.n}` : '—',
                  <>{t.write === null ? '—' : Math.round(t.write)}{t.facts.n > 0 && <small>{t.facts.hit} de {t.facts.n} pontos</small>}</>,
                  <>{t.verdict}{t.write !== null && !t.extended && <small>Extensão ainda não demonstrada: {t.words} de {t.range[0]} palavras.</small>}</>,
                ])} />
                {p.tasks.map((t) => t.comparison && <p className="note" key={t.ordinal}>{t.comparison}</p>)}
              </Section>
            )}
            {(p.followup.available || p.followup.availableOn) && (
              <Section title="Reteste">
                <p>{p.followup.status === 'done' ? 'Reteste concluído. O resultado está em Situações práticas e em Ler e responder.' : p.followup.available ? 'Uma prova nova, no mesmo formato da final. É opcional e não conta como treino.' : `Disponível a partir de ${date(p.followup.availableOn!)}.`}</p>
              </Section>
            )}
            {p.report && (
              <Section title={`${dayLabel(p.report.firstOrdinal)} e ${dayLabel(p.report.lastOrdinal).toLowerCase()}`}>
                <ul className="plain">{p.report.lines.map((l) => <li key={l}>{l}</li>)}</ul>
              </Section>
            )}
          </Disclosure>
          <Disclosure title={<h2>Semana a semana</h2>}>
            <Section title="Sua semana">
              <div className="groups week">
                {weekly.map((w) => <Measure key={w.key} kind={w.key} values={w.values} />)}
                <Measure kind="errors" values={errors.map((w) => w.rate)}>
                  {covered?.rate == null && <p className="note">Dados insuficientes</p>}
                  {covered && <p className="note">Em {covered.annotated} de {plural(covered.texts, 'texto', 'textos')}{covered.words > 0 && `, ${covered.words} palavras`}</p>}
                </Measure>
              </div>
              {stalled.length > 0 && <p>Sem melhora há duas semanas em {new Intl.ListFormat('pt-BR').format(stalled)}.</p>}
            </Section>
            <Section title="Medição da semana">
              {p.checks.length === 0 ? <p className="note">A primeira entra no próximo treino: cinco frases e um texto, sem ajuda. As frases nunca aparecem nos exercícios.</p> : (
                <>
                  <Table head={['Dia', 'Frases certas', 'Maior frase certa', 'Texto']} rows={(p.checks.length > 1 ? [p.checks[0]!, p.checks.at(-1)!] : p.checks).map((c) => [
                    <>{dayLabel(c.ordinal)}<small>{date(c.date)}</small></>,
                    `${c.right} de ${c.total}`, c.longest ? `${c.longest} palavras` : '—', `${c.textWords} palavras${c.textScore === null ? '' : `, nota ${Math.round(c.textScore)}${c.textPass === false ? ', ainda incompleto' : ''}`}`,
                  ])} />
                  {p.checks[0]!.pending > 0 && <p className="note">{p.checks[0]!.pending === 1 ? 'Falta corrigir uma resposta.' : `Faltam corrigir ${p.checks[0]!.pending} respostas.`}</p>}
                  <Disclosure title={`Suas respostas do ${dayLabel(p.checks[0]!.ordinal).toLowerCase()}`}>
                    {p.checks[0]!.answers.map((a) => (
                      <div className="situation" key={a.pt}>
                        <p className="note">{a.pt}</p>
                        <p className="answer" lang="en-US">{a.answer || 'Ainda não sei'}</p>
                        <p className="note">{a.pass === null ? 'Aguardando correção.' : a.pass ? 'Certo.' : <>Uma resposta possível: <span lang="en-US">{a.example}</span></>}</p>
                      </div>
                    ))}
                  </Disclosure>
                </>
              )}
            </Section>
            <Section title="Comparação da semana">
              {p.weekly ? (
                <>
                  <p className="note">{p.weekly.goal}</p>
                  <div className="pair">
                    {[p.weekly.before, p.weekly.after].map((w) => (
                      <div key={w.date + w.prompt}>
                        <h4>{date(w.date)}, {assistanceLabel[w.assistance].toLowerCase()}</h4>
                        <p className="note">{w.prompt}</p>
                        <p className="answer" lang="en-US">{w.answer}</p>
                      </div>
                    ))}
                  </div>
                  <p>{p.weekly.difference}</p>
                </>
              ) : <p className="note">Ainda não há duas tentativas comparáveis.</p>}
            </Section>
            <Section title="Erros na escrita">
              <Table head={['Textos sem ajuda', 'Erros por 100 palavras', 'Avaliados integralmente', 'Pedido cumprido', 'Sem um fato essencial']} rows={p.errors.map((e) => [
                <>{WRITING[e.kind]}{e.length !== null && <small>Em geral, {Math.round(e.length)} palavras</small>}</>,
                <>{e.total.rate === null ? 'Dados insuficientes' : e.total.rate.toLocaleString('pt-BR')}{e.total.words > 0 && <small>{e.total.words} palavras</small>}</>, `${e.total.annotated} de ${e.total.texts}`, `${e.done.hit} de ${e.done.n}`, e.omissions,
              ])} />
              <p className="note">Só textos livres, da primeira tentativa. Estilo e pontuação não contam.</p>
            </Section>
            {shown.some((v) => v !== null) && (
              <Disclosure title="Ajustes exibidos por 100 palavras">
                <Table head={['Semana', 'Ajustes']} rows={shown.flatMap((v, i) => (v === null ? [] : [[i + 1, v.toLocaleString('pt-BR')]]))} />
                <p className="note">Cada texto mostra até dois ajustes, então texto maior dá número menor. Isto não mostra se você melhorou.</p>
              </Disclosure>
            )}
            {(p.tutor.weeks.length > 0 || p.tutor.targets.length > 0) && <TutorWeeks {...p.tutor} />}
          </Disclosure>
          <Disclosure title={<h2>Habilidades e palavras</h2>}>
            <Section title="Habilidades">
              <div className="groups">
                {([['alone', 'Já faço sozinho', 'Ainda não há exemplos.'], ['help', 'Ainda preciso de ajuda', 'Ainda não há exemplos.'], ['next', 'Próxima revisão', 'Nenhuma revisão agendada.']] as const).map(([group, title, none]) => {
                  const list = p.skills.filter((s) => s.group === group)
                  return (
                    <div key={group}>
                      <h4>{title}</h4>
                      {list.length ? <Skills list={list.slice(0, 3)} /> : <p className="note">{none}</p>}
                      {list.length > 3 && <Disclosure title={`Mais ${list.length - 3}`}><Skills list={list.slice(3)} /></Disclosure>}
                    </div>
                  )
                })}
              </div>
            </Section>
            <Section title="Prática diária" legend={<Key />}><Practice rows={p.practice} /></Section>
            <Section title="Palavras e leitura extra">
              <Words introduced={p.vocabulary.introduced} consolidated={p.vocabulary.consolidated} due={p.vocabulary.due} />
              <p className="note">Já fixada: certa em 2 dias, com 7 ou mais entre eles.{p.vocabulary.cognates > 0 && ` Reconhecidas pelo português: ${p.vocabulary.cognates}.`}</p>
              <Disclosure title={<>Leitura extra<span className="value">{minutes(p.vocabulary.readingMinutes)} em {plural(p.vocabulary.textsRead, 'texto', 'textos')}</span></>}>
                <Checks checks={p.vocabulary.checks} />
                <p className="note">Cada medição usa um texto novo de dificuldade parecida e seis perguntas. Uma resposta já muda o resultado.</p>
              </Disclosure>
            </Section>
            <Section title="Velocidade com compreensão">
              <Table head={['', 'Mediana', 'Medições']} rows={p.speed.map((s) => [
                <>{modalityLabel[s.modality]}{s.note && <small>{s.note}</small>}</>, s.median === null ? '—' : `${Math.round(s.median)} ${s.unit}`, s.n,
              ])} />
            </Section>
          </Disclosure>
          <Disclosure title={<h2>Como o treino se ajusta a você</h2>}>
            <Section title="Personalização do treino">
              {p.adaptive.length === 0 && <p className="note">Nenhuma comparação em andamento.</p>}
              {p.adaptive.map((a, i) => <Method key={a.modality + a.protocolId} a={a} titled={p.adaptive.findIndex((b) => b.modality === a.modality) === i} />)}
            </Section>
            {p.formats.length > 0 && (
              <Section title="Acerto depois de 7 dias">
                <Table head={['Formato', 'Primeira revisão']} rows={p.formats.map((f) => [f.label, rate(f.later)])} />
                <p className="note">Os formatos treinam coisas diferentes. A comparação não mostra qual ensina mais.</p>
              </Section>
            )}
            <Section title="Aproveitamento por hora">
              <Table head={['', 'Resultado', 'Reavaliados', 'Tempo']} rows={p.yields.map((y) => [
                <>{modalityLabel[y.modality]}{y.note && <small>{y.note}</small>}</>,
                y.perHour === null ? '—' : `${y.perHour.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} por hora`, `${y.observed} de ${y.eligible}`, minutes(y.minutes),
              ])} />
            </Section>
          </Disclosure>
          {p.days.length > 0 && (
            <Disclosure title={<h2>Todos os treinos</h2>}>
              <JourneyKey reduced={p.reducedSessions > 0} />
              <ul className="rows days">
                {p.days.map((d) => (
                  <li key={d.sessionId}>
                    <Button id={`list-${d.sessionId}`} disabled={evidence.busy} onClick={() => void open(d.sessionId, `list-${d.sessionId}`)}>{dayLabel(d.ordinal)}</Button>
                    <span>{date(d.date)}</span><span>{reasons[d.reason] ?? d.reason}</span><span className="side">{minutes(d.activeMinutes)}</span>
                  </li>
                ))}
              </ul>
            </Disclosure>
          )}
        </Disclosure>
        <div className="actions">
          <Button disabled={exporter.busy} onClick={() => void exportAs('html')}>Exportar relatório</Button>
          <Button disabled={exporter.busy} onClick={() => void exportAs('csv')}>Exportar resultados em CSV</Button>
        </div>
        {path && <p className="note" role="status">Arquivo salvo em {path}</p>}
        <ErrorNote error={exporter.error} />
      </section>
    </section>
  )
}

const MEASURE = {
  read: { title: 'Palavras por minuto', short: 'leitura', unit: '', m: 'READ' },
  accuracy: { title: 'Acerto nos textos', short: 'acerto', unit: '%', m: 'READ' },
  errors: { title: 'Erros por 100 palavras', short: 'erros', unit: '', m: 'WRITE' },
} as const
const WRITING = { free: 'Mensagens do treino', check: 'Medições da semana', exam: 'Provas' }

function Measure({ kind, values, children }: { kind: keyof typeof MEASURE; values: (number | null)[]; children?: ReactNode }) {
  const { title, unit, m } = MEASURE[kind]
  const [prev, last] = [undefined, ...values.flatMap((v, i) => (v === null ? [] : [{ v, week: i + 1 }]))].slice(-2)
  const number = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
  const delta = prev && last ? Math.round((last.v - prev.v) * 10) / 10 : null
  return (
    <div>
      <h4>{title}</h4>
      <p className="figure">{last ? `${number(last.v)}${unit}` : '—'}</p>
      {last && <p className="note">{delta === null ? `Semana ${last.week}` : delta === 0 ? `Igual à semana ${prev!.week}` : `${delta > 0 ? '+' : '−'}${number(Math.abs(delta))}${unit && (Math.abs(delta) === 1 ? ' ponto' : ' pontos')} desde a semana ${prev!.week}`}</p>}
      {children}
      {last && <Spark m={m} values={values} label={`${title} por semana. ${values.map((v, i) => `Semana ${i + 1}: ${v === null ? 'sem dado' : number(v) + unit}`).join('; ')}.`} />}
    </div>
  )
}

function Section({ title, legend, children }: { title: string; legend?: ReactNode; children: ReactNode }) {
  return <section className="block">{legend ? <div className="head"><h3>{title}</h3>{legend}</div> : <h3>{title}</h3>}{children}</section>
}

/** A folha pautada das respostas, só para ler. */
const Sheet = ({ above, text }: { above: string; text: string }) => <div className="sheet"><p className="note">{above}</p><div className="ruled"><p className="answer" lang="en-US">{text}</p></div></div>

const Skills = ({ list }: { list: ProgressView['skills'] }) => (
  <ul>{list.map((s) => <li key={`${s.skillId}${s.modality}`}>{s.label}<small>{modalityLabel[s.modality]}{s.group === 'next' && s.dueAt && `, ${date(s.dueAt)}`}{s.example && <>: <span lang="en-US">{s.example}</span></>}</small></li>)}</ul>
)

function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="table">
      <table>
        <thead><tr>{head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => (j ? <td key={j}>{c}</td> : <th key={j} scope="row">{c}</th>))}</tr>)}</tbody>
      </table>
    </div>
  )
}

function Method({ a, titled }: { a: AdaptiveSummary; titled: boolean }) {
  const { run, error } = useAction()
  const [ev, setEv] = useState<DecisionEvidence | null>(null)
  const seconds = (s: number) => minutes(s / 60)
  return (
    <div className="method">
      {titled && <h4>{modalityLabel[a.modality]}</h4>}
      <p>{a.line}</p>
      <Disclosure title="Como foi medido?" onToggle={(e) => { if (e.currentTarget.open && a.decisionId && !ev) void run('getDecisionEvidence', { decisionId: a.decisionId }).then(setEv) }}>
        <Table head={['', 'Formato atual', 'Formato novo']} rows={[
          ['Acertos em situações novas', rate(a.a), rate(a.b)],
          ['Tempo ativo', seconds(a.secondsA), seconds(a.secondsB)],
          ['Acertos após 30 dias', rate(a.day30.a), rate(a.day30.b)],
        ]} />
        <dl className="facts">
          <div><dt>Diferença de acertos</dt><dd>{a.gapPoints === null ? 'Em observação' : `${a.gapPoints.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} pontos percentuais`}</dd></div>
          <div><dt>Ganho por hora</dt><dd>{a.lift === null ? 'Em observação' : `${a.lift.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`}</dd></div>
          <div><dt>Cobertura da comparação</dt><dd>{rate(a.coverage)}</dd></div>
          <div><dt>Pares aguardando, perdidos e inválidos</dt><dd>{a.waiting}, {a.lost} e {a.invalid}</dd></div>
          {ev && <div><dt>Data da decisão</dt><dd>{date(ev.date)}</dd></div>}
        </dl>
        <p>{a.reason}</p>
        {ev && ev.reasons.length > 0 && <ul className="plain">{ev.reasons.map((r) => <li key={r}>{r}</li>)}</ul>}
        {ev?.situations.map((s, i) => (
          <div key={i} className="situation"><p className="note">{s.arm}, {date(s.date)}. {s.prompt}</p><p className="answer" lang={a.modality === 'WRITE' ? 'en-US' : 'pt-BR'}>{s.answer}</p></div>
        ))}
        <p className="note">{a.limits}</p>
        <ErrorNote error={error} />
      </Disclosure>
    </div>
  )
}

function Evidence({ detail, onBack, onChange }: { detail: EvidenceDetail; onBack(): void; onChange(): void }) {
  const { busy, error, run } = useAction()
  const [note, setNote] = useState<{ id: string; message: string } | null>(null)
  const review = async (attemptId: string) => {
    const r = await run('reviewGrade', { attemptId })
    if (!r) return
    setNote({ id: attemptId, message: r.message })
    onChange()
  }
  return (
    <section className="column page">
      <p><Button onClick={onBack}>Voltar para Evolução</Button></p>
      <Title>{dayLabel(detail.ordinal)}</Title>
      <p className="lead">{date(detail.date)}</p>
      <ErrorNote error={error} />
      {detail.entries.length === 0 && <p className="note">Nenhuma resposta registrada.</p>}
      {detail.entries.map((e) => (
        <article key={e.attemptId} className="block">
          <h2>{e.prompt}</h2>
          {e.passage && <Disclosure title="Texto"><p className="passage" lang="en-US">{e.passage}</p></Disclosure>}
          <p className="answer" lang={e.modality === 'WRITE' ? 'en-US' : 'pt-BR'}>{e.answer || 'Ainda não sei'}</p>
          <p className="note">{modalityLabel[e.modality]}{e.assessment && ', prova'}. {verdicts[e.verdict]}{e.score !== null && `, nota ${Math.round(e.score)}`}. {assistanceLabel[e.assistance]}.</p>
          {e.explanation && <p>{e.explanation}</p>}
          {note?.id === e.attemptId ? <p className="note" role="status">{note.message}</p>
            : e.disputed ? <p className="note">Correção em revisão.</p>
              : e.canDispute && <Button disabled={busy} onClick={() => void review(e.attemptId)}>Rever correção</Button>}
        </article>
      ))}
    </section>
  )
}
