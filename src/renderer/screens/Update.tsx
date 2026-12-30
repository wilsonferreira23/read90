import { useState } from 'react'
import { drafts, useAction } from '../client.ts'
import { Button, Moon, Sun } from '../ui.tsx'
import { isNight, setNight } from '../theme.ts'

/** No topo de toda tela: atualizar, quando há versão nova, e claro ou escuro. */
export function Tools({ version }: { version: string | null }) {
  const { busy, error, run } = useAction()
  const [started, setStarted] = useState(false)
  const [night, setDark] = useState(isNight)
  // Sem rascunho gravado não há troca: a própria questão mostra que não salvou.
  const update = async () => { if (await drafts.flushAll()) setStarted(!!(await run('applyUpdate', undefined))) }
  return (
    <div className="tools">
      {error && <span className="note" role="alert">{error.message}</span>}
      {version && <Button kind="secondary" disabled={busy || started} aria-label={`Atualizar para a versão ${version}`} onClick={() => void update()}>Atualizar</Button>}
      <button type="button" aria-label={night ? 'Modo claro' : 'Modo escuro'} onClick={() => { setNight(!night); setDark(!night) }}>{night ? <Sun /> : <Moon />}</button>
    </div>
  )
}
