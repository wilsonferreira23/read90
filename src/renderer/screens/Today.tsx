import { useLayoutEffect, useState } from 'react'
import type { RefObject } from 'react'
import type { TodayView } from '../../shared/api.ts'
import type { Route } from '../App.tsx'
import type { Failure } from '../client.ts'
import { useAction } from '../client.ts'
import { Bar, Button, ErrorNote, Icon, Title, minutes, plural } from '../ui.tsx'
import { RestoreButton } from './Restore.tsx'
import { SummaryPanel } from './Summary.tsx'

type Props = {
  updated: string | null
  view: TodayView; busy: boolean; error: Failure | null; opener: RefObject<string | null>
  onStart(kind?: 'day' | 'maintenance', short?: boolean): void; onRead(): void; onGo(to: Route): void; onRefresh(): void
}

export function Today({ updated, view, busy, error, opener, onStart, onRead, onGo, onRefresh }: Props) {
  const [why, setWhy] = useState(false)
  const [summary, setSummary] = useState(false)
  const exporter = useAction()
  const [path, setPath] = useState<string | null>(null)

  // Antes da pintura: o foco nunca passa pelo início da página.
  useLayoutEffect(() => {
    if (opener.current) document.getElementById(opener.current)?.focus()
    opener.current = null
  }, [opener])

  if (view.state === 'recovery') {
    return (
      <section className="column page">
        <Title>{view.title}</Title>
        <p className="lead">{view.recoveryMessage}</p>
        <div className="actions">
          <RestoreButton kind="primary" onRestored={onRefresh} />
          <Button onClick={onRefresh}>Tentar abrir de novo</Button>
        </div>
        <ErrorNote error={error} />
      </section>
    )
  }
  if (summary && view.lastSummary) {
    return (
      <section className="column page">
        <SummaryPanel summary={view.lastSummary} />
        <div className="actions"><Button kind="primary" onClick={() => setSummary(false)}>Voltar para Hoje</Button></div>
      </section>
    )
  }

  const open = view.state === 'first' || view.state === 'planned' || view.state === 'resume'
  const finished = view.state === 'finished'
  // Com o próximo treino já liberado, o resumo e a leitura extra do treino feito continuam à mão.
  const extra = view.state === 'resume' || view.state === 'first' || view.extraReading?.status === 'done' ? null : view.extraReading
  const exportReport = async () => setPath((await exporter.run('exportReport', { format: 'html' }))?.path ?? null)

  return (
    <section className={`column page today ${view.state}`}>
      <div className="journey">
        <span>{finished ? '90 treinos concluídos' : `Dia ${view.ordinal} de 90`}</span>
        <Bar value={finished ? 90 : view.ordinal} max={90} label="Posição na jornada de 90 treinos" />
      </div>
      <Title focus={false}>{view.title}</Title>
      {open ? (
        <button type="button" className="lead focus" aria-expanded={why} aria-controls="why" onClick={() => setWhy(!why)}>{view.focusLine}</button>
      ) : <p className="lead focus">{view.focusLine}</p>}
      {open && (
        <div id="why" className="why" hidden={!why}>
          <p>{view.reason}</p>
          {view.tutorMessage && <p>Recado do professor: {view.tutorMessage}</p>}
          {(view.state === 'planned' || view.canMaintain) && (
            <div className="actions">
              {view.state === 'planned' && <Button disabled={busy} onClick={() => onStart('day', true)}>Hoje tenho pouco tempo</Button>}
              {view.canMaintain && <Button disabled={busy} onClick={() => onStart('maintenance')}>Só revisar, 20 min</Button>}
            </div>
          )}
        </div>
      )}
      {!open && <div role="status">{view.tutorMessage && <div className="tutor-message"><h2>Recado do professor</h2><p>{view.tutorMessage}</p></div>}</div>}
      {open && (
        <ul className="blocks">
          {view.blocks.map((b) => (
            <li key={b.kind}><Icon name={b.kind} /><span>{b.title}</span><span className="time">{minutes(b.minutes)}</span></li>
          ))}
        </ul>
      )}
      <div className="start">
        {open && <Button kind="primary" className="cta" id="start" disabled={busy} onClick={() => onStart()}>{view.ctaLabel}<Icon name="arrow" /></Button>}
        {finished && <Button kind="primary" onClick={() => onGo('progress')}>Ver evolução</Button>}
        {finished && <Button kind="secondary" disabled={exporter.busy} onClick={() => void exportReport()}>Exportar relatório</Button>}
        {!open && view.lastSummary && <Button kind={finished ? 'text' : 'primary'} onClick={() => setSummary(true)}>Ver resumo</Button>}
        {open && view.durationLabel && <span className="duration">{view.durationLabel}</span>}
      </div>
      {view.state === 'first' && (
        <p className="foot">São tarefas curtas de leitura e escrita. Se não souber, marque “Ainda não sei”. A correção aparece no fim do diagnóstico.</p>
      )}
      {view.state === 'planned' && view.lastSummary && <p className="foot"><Button onClick={() => setSummary(true)}>Ver resumo</Button></p>}
      {view.state === 'first' && <p className="foot"><Button id="configure-ai" onClick={() => onGo('ai')}>Configurar IA</Button></p>}
      {extra?.status === 'full' && <p id="extra-full" className="foot">Sem tempo para a leitura extra hoje. Ela usa só o que sobra de 110 minutos por dia.</p>}
      {extra && extra.status !== 'full' && (
        <p className="foot"><Button id="extra-reading" disabled={busy} onClick={onRead}>{extra.status === 'open' ? 'Continuar a leitura' : extra.kind === 'check' ? 'Medir a leitura com um texto novo' : 'Ler um texto curto'}</Button>, opcional, até {minutes(extra.minutes)}</p>
      )}
      {(view.notice || (view.pendingCount > 0 && !open)) && (
        <p className="foot">{view.notice ?? `${plural(view.pendingCount, 'correção pendente', 'correções pendentes')}.`}</p>
      )}
      {path && <p className="foot" role="status">Relatório salvo em {path}</p>}
      {updated && <p className="foot" role="status">{updated}</p>}
      <ErrorNote error={error ?? exporter.error} />
    </section>
  )
}
