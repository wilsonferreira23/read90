import { useState } from 'react'
import type { ProgressView, SettingsView } from '../../shared/api.ts'
import { useAction } from '../client.ts'
import { Disclosure, PrefRow } from '../controls.tsx'
import { Button, Dialog, ErrorNote, modalityLabel, rate } from '../ui.tsx'

type Weeks = ProgressView['tutor']

export function TutorWeeks({ weeks, targets }: Weeks) {
  const [last, ...older] = weeks
  const week = (w: Weeks['weeks'][number]) => (
    <div key={w.lastOrdinal}><h3>Treinos {w.firstOrdinal} a {w.lastOrdinal}</h3><p className="tutor-text">{w.textPt}</p></div>
  )
  return (
    <section className="block">
      <h2>Análise da semana</h2>
      {last && week(last)}
      {older.length > 0 && <Disclosure title="Semanas anteriores">{older.map(week)}</Disclosure>}
      {targets.length > 0 && (
        <Disclosure title="Acertos nos alvos do professor">
          <div className="table"><table>
            <thead><tr><th scope="col" /><th scope="col">Escolhidos</th><th scope="col">Demais</th></tr></thead>
            <tbody>{targets.map((x) => <tr key={x.modality}><th scope="row">{modalityLabel[x.modality]}</th><td>{rate(x.chosen)}</td><td>{rate(x.others)}</td></tr>)}</tbody>
          </table></div>
          <p className="note">O professor costuma escolher o que está mais difícil para você. A diferença não mostra se ele ajudou ou atrapalhou.</p>
        </Disclosure>
      )}
    </section>
  )
}

export function TutorRow({ s, onChange }: { s: SettingsView; onChange(s: SettingsView): void }) {
  const t = s.tutor
  // Ação própria: o erro aparece neste bloco, não no topo da página.
  const { busy, error, run } = useAction()
  const [dialog, setDialog] = useState<'consent' | 'erase' | null>(null)
  const close = () => setDialog(null)
  const ready = s.ai.mode === 'subscription'
  const done = (r: SettingsView | null) => {
    if (!r) return
    onChange(r)
    close()
  }
  return (
    <>
      <PrefRow title="Professor" value={ready ? '' : 'Precisa da conta Claude'} action={(
        <input type="checkbox" role="switch" aria-label="Professor" checked={t.enabled} disabled={!ready && !t.enabled}
          onChange={(e) => (e.target.checked && !t.consentAt ? setDialog('consent') : void run('setTutor', { enabled: e.target.checked }).then(done))} />
      )}>
        {t.notes && (
          <>
            {t.enabled && <p className="note" role="status">{t.statusLine.replace(/^Ligado\. /, '')}</p>}
            <p className="tutor-text">{t.notes}</p>
            <p><Button className="danger" disabled={busy} onClick={() => setDialog('erase')}>Apagar anotações</Button></p>
          </>
        )}
      </PrefRow>
      {!dialog && <ErrorNote error={error} />}
      {dialog === 'consent' && (
        <Dialog title="Ligar o professor" onClose={close}>
          <p>Esta autorização é separada da correção. Depois de cada treino, o Read90 envia ao Claude um resumo das suas habilidades, erros frequentes, uso de ajuda e interesses, as anotações anteriores e até 12 respostas suas da prática, com o enunciado e o parecer de cada uma.</p>
          <p>Seu nome e suas respostas de prova não são enviados.</p>
          <p>Cada análise usa o limite da sua assinatura e conta no máximo de envios por dia.</p>
          <ErrorNote error={error} />
          <div className="actions">
            <Button kind="primary" disabled={busy} onClick={() => void run('setTutor', { enabled: true, consent: true }).then(done)}>Autorizar e ligar</Button>
            <Button disabled={busy} onClick={close}>Agora não</Button>
          </div>
        </Dialog>
      )}
      {dialog === 'erase' && (
        <Dialog title="Apagar as anotações?" onClose={close}>
          <p>O professor perde o que registrou sobre você, e uma análise em andamento é cancelada. O recado de Hoje também é apagado. As análises da semana continuam em Evolução. Seu progresso e suas respostas continuam. Backups já feitos ainda contêm as anotações.</p>
          <ErrorNote error={error} />
          <div className="actions">
            <Button kind="secondary" className="danger" disabled={busy} onClick={() => void run('eraseTutorNotes', undefined).then(done)}>Apagar anotações</Button>
            <Button disabled={busy} onClick={close}>Cancelar</Button>
          </div>
        </Dialog>
      )}
    </>
  )
}
