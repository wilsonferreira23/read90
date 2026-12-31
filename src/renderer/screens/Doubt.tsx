import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { DoubtAbout, DoubtTurn } from '../../shared/api.ts'
import { useAction } from '../client.ts'
import type { Frame } from '../../domain/explain.ts'
import { Player } from '../explain.tsx'
import { Button, ErrorNote } from '../ui.tsx'

/** Conversa curta sobre o que está na tela. shortcut: some ao sair da tela; guardar no banco se fizer falta reler. */
export function Doubt({ about, lost = 0, children }: { about: DoubtAbout; /** Sobe quando as explicações prontas não bastaram: a pergunta vai sozinha. */ lost?: number; children?: ReactNode }) {
  const { busy, error, run } = useAction()
  const [open, setOpen] = useState(false)
  const [turns, setTurns] = useState<(DoubtTurn & { frames: Frame[] | null })[]>([])
  const [asked, setAsked] = useState('')
  const [notice, setNotice] = useState('')
  const [text, setText] = useState('')
  const field = useRef<HTMLInputElement>(null), end = useRef<HTMLDivElement>(null)
  useEffect(() => { if (open) field.current?.focus({ preventScroll: true }) }, [open])
  useEffect(() => { if (open) end.current?.scrollIntoView({ block: 'nearest' }) }, [open, turns, asked, notice])
  useEffect(() => { if (lost) { setOpen(true); void ask('Ainda não entendi. Explique de outro jeito.') } }, [lost])
  const ask = async (question: string) => {
    if (!question || busy) return
    setAsked(question)
    setNotice('')
    setText('')
    const r = await run('askDoubt', { ...about, question, history: turns.slice(-4).map(({ question, answer }) => ({ question, answer })) })
    setAsked('')
    if (r?.status === 'ready') return setTurns((all) => [...all, { question, answer: r.answerPt, frames: r.frames }])
    // Sem resposta, a pergunta volta ao campo.
    setText(question)
    if (r) setNotice(r.answerPt)
  }
  if (!open) return <Button onClick={() => setOpen(true)}>Tirar uma dúvida</Button>
  return (
    <div className="talk" ref={end}>
      <div role="log" aria-label="Conversa com o professor">
        {turns.map((t, i) => <div key={i}><p className="asked">{t.question}</p><p>{t.answer}</p>{t.frames && <div className="explain"><Player frames={t.frames} /></div>}</div>)}
        {asked && <div><p className="asked">{asked}</p><p className="note checking"><span>Respondendo</span></p></div>}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); void ask(text.trim()) }}>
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
