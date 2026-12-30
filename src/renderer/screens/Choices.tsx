import { useEffect, useState } from 'react'
import type { ReadingChoice } from '../../shared/api.ts'
import { useAction, useLoad, useKept } from '../client.ts'
import type { Failure } from '../client.ts'
import { Button, Dialog, ErrorNote, Title, date } from '../ui.tsx'
import { shownChoices } from './choices.ts'

const LIMIT = 20_000, TITLE = 120
const count = (n: number) => n.toLocaleString('pt-BR')
const origin = { app: 'Texto do Read90', casual: 'Inglês informal', own: 'Seu texto', news: 'Notícia' }

/** Escolha da leitura extra. A primeira opção é a sugerida. */
export function Choices({ busy, error, onRead }: { busy: boolean; error: Failure | null; onRead(choiceId?: string): void }) {
  const { data, set, error: failed, load } = useLoad('readingChoices')
  const [picked, setPicked] = useState<string | null>(null)
  const [pasting, setPasting] = useState(false)
  const [erasing, setErasing] = useState<ReadingChoice | null>(null)
  const eraser = useAction()
  // A notícia pode sair da lista enquanto a tela está aberta.
  useEffect(() => { if (error?.errorCode === 'NOT_FOUND') void load() }, [error, load])

  if (pasting) return <Paste onClose={() => setPasting(false)} onAdd={(c) => { set([c, ...(data ?? []).filter((o) => o.id !== c.id)]); setPicked(c.id); setPasting(false) }} />

  const list = shownChoices(data ?? [])
  const chosen = list.find((c) => c.id === picked) ?? list[0]
  return (
    <section className="column page">
      <Title key="list">O que você quer ler?</Title>
      {list.length > 0 && (
        <ul className="texts" role="radiogroup" aria-label="Textos">
          {list.map((c, i) => (
            <li key={c.id}>
              <label>
                <input type="radio" name="text" checked={c === chosen} onChange={() => setPicked(c.id)} />
                <span>
                  <span lang="en-US">{c.title}</span>
                  <small>{c.sourceLabel ?? origin[c.origin]}{c.publishedAt && `, ${date(c.publishedAt)}`}{c.easy && ', versão fácil'}{c.again && ', releitura'}</small>
                </span>
                <span className="known">{c.known !== null && `Você conhece ${Math.round(c.known)}%`}{i === 0 && list.length > 1 && <small>Sugestão</small>}</span>
              </label>
              {c.origin === 'own' && <Button aria-label={`Apagar o texto ${c.title}`} disabled={busy} onClick={() => setErasing(c)}>Apagar</Button>}
            </li>
          ))}
        </ul>
      )}
      <div className="actions">
        {/* Se a lista falhar ou vier vazia, o app escolhe o texto. */}
        {(data || failed) && <Button kind="primary" disabled={busy} onClick={() => onRead(chosen?.id)}>{chosen ? 'Ler' : 'Ler um texto do Read90'}</Button>}
        <Button id="paste-text" disabled={busy} onClick={() => setPasting(true)}>Colar um texto</Button>
      </div>
      <ErrorNote error={error} />
      <ErrorNote error={failed} onRetry={() => void load()} />
      {erasing && (
        <Dialog title="Apagar este texto?" onClose={() => setErasing(null)}>
          <p><span lang="en-US">{erasing.title}</span> sai deste Mac. Backups já feitos ainda contêm o texto.</p>
          <ErrorNote error={eraser.error} />
          <div className="actions">
            <Button kind="secondary" className="danger" disabled={eraser.busy} onClick={() => void eraser.run('deleteOwnText', { choiceId: erasing.id }).then((r) => { if (r) { set(r); setErasing(null) } })}>Apagar texto</Button>
            <Button disabled={eraser.busy} onClick={() => setErasing(null)}>Cancelar</Button>
          </div>
        </Dialog>
      )}
    </section>
  )
}

function Paste({ onClose, onAdd }: { onClose(): void; onAdd(c: ReadingChoice): void }) {
  const { busy, error, run } = useAction()
  const [{ title, text }, setDraft] = useKept('texto-colado', '', { title: '', text: '' })
  const setTitle = (title: string) => setDraft({ title, text }), setText = (text: string) => setDraft({ title, text })
  const [tried, setTried] = useState(false)
  const noTitle = !title.trim() ? 'Escreva um título.' : title.trim().length > TITLE ? `O título passa de ${TITLE} caracteres.` : null
  // O excesso não é cortado em silêncio: aparece assim que o texto é colado.
  const over = text.trim().length > LIMIT
  const noText = !text.trim() ? 'Cole um texto em inglês.' : over ? `O texto tem ${count(text.trim().length)} caracteres. O limite é ${count(LIMIT)}.` : null
  const titleError = tried && noTitle, textError = (tried || over) && noText
  const save = async () => {
    setTried(true)
    if (noTitle || noText) return document.getElementById(noTitle ? 'text-title' : 'own-text')?.focus()
    const c = await run('addOwnText', { title: title.trim(), text: text.trim() })
    if (c) { localStorage.removeItem('texto-colado'); onAdd(c) }
  }
  return (
    <section className="column page paste">
      <Title key="paste">Colar um texto</Title>
      <label className="field-label" htmlFor="text-title">Título</label>
      <input id="text-title" lang="en-US" autoComplete="off" spellCheck={false} value={title} aria-invalid={!!titleError} aria-describedby="title-note" onChange={(e) => setTitle(e.target.value)} />
      <p id="title-note" className="field-note" role="status">{titleError && <span className="problem">{titleError}</span>}</p>
      <label className="field-label" htmlFor="own-text">Texto em inglês</label>
      <textarea id="own-text" rows={8} lang="en-US" spellCheck={false} value={text} aria-invalid={!!textError} aria-describedby="text-note" onChange={(e) => setText(e.target.value)} />
      <p id="text-note" className="field-note note" role="status">{textError ? <span className="problem">{textError}</span> : `Até ${count(LIMIT)} caracteres. O texto fica neste Mac.`}</p>
      <div className="actions">
        <Button kind="primary" disabled={busy} onClick={() => void save()}>Guardar texto</Button>
        <Button disabled={busy} onClick={onClose}>Cancelar</Button>
      </div>
      <ErrorNote error={error} />
    </section>
  )
}
