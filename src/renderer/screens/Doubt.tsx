import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import type { DoubtAbout, DoubtTurn } from '../../shared/api.ts'
import { useAction } from '../client.ts'
import { Button, ErrorNote } from '../ui.tsx'

/** Conversa curta sobre o que está na tela. shortcut: some ao sair da tela; guardar no banco se fizer falta reler. */
export function Doubt({ about, children }: { about: DoubtAbout; children?: ReactNode }) {
  const { busy, error, run } = useAction()
  const [open, setOpen] = useState(false)
  const [turns, setTurns] = useState<DoubtTurn[]>([])
  const [asked, setAsked] = useState('')
  const [notice, setNotice] = useState('')
  const [text, setText] = useState('')
  const field = useRef<HTMLInputElement>(null), end = useRef<HTMLDivElement>(null)
  useEffect(() => { if (open) field.current?.focus({ preventScroll: true }) }, [open])
  useEffect(() => { if (open) end.current?.scrollIntoView({ block: 'nearest' }) }, [open, turns, asked, notice])
  const ask = async (e: FormEvent) => {
    e.preventDefault()
    const question = text.trim()
    if (!question || busy) return
    setAsked(question)
    setNotice('')
    setText('')
    const r = await run('askDoubt', { ...about, question, history: turns.slice(-4) })
    setAsked('')
    if (r?.status === 'ready') return setTurns((all) => [...all, { question, answer: r.answerPt }])
    // Sem resposta, a pergunta volta ao campo.
    setText(question)
    if (r) setNotice(r.answerPt)
  }
  if (!open) return <Button onClick={() => setOpen(true)}>Tirar uma dúvida</Button>
  return (
    <div className="talk" ref={end}>
      <div role="log" aria-label="Conversa com o professor">
        {turns.map((t, i) => <div key={i}><p className="asked">{t.question}</p><p>{t.answer}</p></div>)}
        {asked && <div><p className="asked">{asked}</p><p className="note checking"><span>Respondendo</span></p></div>}
      </div>
      <form onSubmit={(e) => void ask(e)}>
        <label className="field-label" htmlFor="doubt">Sua dúvida, em português</label>
        <div className="ask-row">
          <input id="doubt" ref={field} value={text} maxLength={300} autoComplete="off" onChange={(e) => setText(e.target.value)} />
          <Button kind="secondary" type="submit" aria-disabled={busy}>Perguntar</Button>
        </div>
        {!turns.length && !asked && <p className="note">O Claude recebe sua pergunta e o que está nesta tela.</p>}
        {notice && <p className="note" role="status">{notice}</p>}
      </form>
      <ErrorNote error={error} />
      {children}
    </div>
  )
}
