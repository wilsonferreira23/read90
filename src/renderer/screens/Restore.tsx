import { useState } from 'react'
import type { RestorePreview } from '../../shared/api.ts'
import { useAction } from '../client.ts'
import { Button, Dialog, ErrorNote, date } from '../ui.tsx'

export function RestoreButton({ kind = 'secondary', onRestored }: { kind?: 'primary' | 'secondary'; onRestored(): void }) {
  const [preview, setPreview] = useState<RestorePreview | null>(null)
  const { busy, error, run } = useAction()
  const restore = async () => {
    if (!preview || !(await run('restoreBackup', { token: preview.token }))) return
    setPreview(null)
    onRestored()
  }
  return (
    <>
      <Button kind={kind} disabled={busy} onClick={() => void run('previewRestore', undefined).then(setPreview)}>Restaurar backup</Button>
      {!preview && <ErrorNote error={error} />}
      {preview && (
        <Dialog title="Restaurar este backup?" onClose={() => { if (!busy) setPreview(null) }}>
          <dl className="facts">
            <div><dt>Criado em</dt><dd>{date(preview.createdAt)}</dd></div>
            <div><dt>Treinos concluídos</dt><dd>{preview.completed}</dd></div>
            <div><dt>Respostas</dt><dd>{preview.attempts}</dd></div>
            <div><dt>Itens em revisão</dt><dd>{preview.cards}</dd></div>
            <div><dt>Correções pendentes</dt><dd>{preview.pending}</dd></div>
            <div><dt>Versão</dt><dd>{preview.version}</dd></div>
          </dl>
          <p>Seus dados atuais serão trocados pelos deste arquivo. Antes da troca, o Read90 guarda uma cópia do que você tem hoje.</p>
          <ErrorNote error={error} />
          <div className="actions">
            <Button kind="primary" disabled={busy} onClick={() => void restore()}>Restaurar</Button>
            <Button disabled={busy} onClick={() => setPreview(null)}>Cancelar</Button>
          </div>
        </Dialog>
      )}
    </>
  )
}
