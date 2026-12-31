import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { PublicWord } from '../../shared/api.ts'
import { useKept } from '../client.ts'
import type { Failure } from '../client.ts'
import { Button, ErrorNote, Icon, Speak, Title } from '../ui.tsx'
import { Doubt } from './Doubt.tsx'
import { composing } from './Passage.tsx'
import type { Send } from './Session.tsx'

/** Uma palavra por vez. A chave não inclui o retorno, então a resposta dada continua na tela da correção. */
/** A frase com a palavra em destaque: encaixada, no lugar da lacuna, ou só mais forte. Na tradução, mostra que o "ir" do cartão é o "vou" da frase. */
function Marked({ sentence, form, className }: { sentence: string; form: string | null; className?: string }) {
  if (!form) return <>{sentence}</>
  const m = new RegExp(`(?<![\\p{L}'])${form.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}'])`, 'iu').exec(sentence)
  if (!m) return <>{sentence}</>
  return <>{sentence.slice(0, m.index)}{className ? <span className={className}>{m[0]}</span> : <b>{m[0]}</b>}{sentence.slice(m.index + m[0].length)}</>
}

/** Marca as letras que sobram ou estão trocadas e abre um vão onde falta uma. Resposta muito diferente não é erro de letra, e fica sem marca. */
function Letters({ said, answer }: { said: string; answer: string }) {
  const a = [...said.trim()], b = [...answer.toLowerCase()]
  const same = (i: number, j: number) => a[i]!.toLowerCase() === b[j]
  const best = Array.from({ length: a.length + 1 }, () => Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) best[i]![j] = same(i, j) ? 1 + best[i + 1]![j + 1]! : Math.max(best[i + 1]![j]!, best[i]![j + 1]!)
  if (best[0]![0]! * 2 < Math.max(a.length, b.length)) return <>{said}</>
  const out: ReactNode[] = []
  for (let i = 0, j = 0; i < a.length; i++) {
    const from = j
    while (j < b.length && !same(i, j) && best[i]![j + 1] === best[i]![j]) j++
    if (j < b.length && same(i, j)) { if (j > from) out.push(<mark key={`-${i}`} className="gap" />); out.push(a[i]); j++ } else out.push(<mark key={i}>{a[i]}</mark>)
    if (i === a.length - 1 && j < b.length && same(i, j - 1)) out.push(<mark key="-" className="gap" />)
  }
  return <>{out}</>
}

export function Word({ word: w, position, busy, error, send }: { word: PublicWord; position: { index: number; total: number }; busy: boolean; error: Failure | null; send: Send }) {
  const [text, setText] = useKept('palavra', w.wordId, '')
  const [empty, setEmpty] = useState(false)
  const field = useRef<HTMLInputElement>(null)
  const f = w.feedback
  const recall = w.step === 'recall' && !f
  const answer = (given: string, unknown = false) => {
    if (busy) return
    setText(given)
    localStorage.removeItem('palavra')
    void send('answerWord', { wordId: w.wordId, text: given, unknown })
  }
  const next = () => void (f ? send('nextItem', {}) : answer(''))

  useEffect(() => { if (recall) field.current?.focus() }, [recall])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || busy || recall || document.querySelector('dialog[open]')) return
      const option = !f && w.step === 'meaning' ? w.options[Number(e.key) - 1] : undefined
      if (option) answer(option)
      // Com o foco em um botão ou no campo da dúvida, o Enter é dele.
      else if (e.key === 'Enter' && (f || w.step === 'present') && !(e.target as HTMLElement).closest('button, input')) next()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })

  return (
    <section className="column step">
      <p className="context sr"><span>Palavra {position.index} de {position.total}</span>{w.step === 'present' && !f && <span>Palavra nova</span>}</p>
      {f ? (
        <>
          <div className={`verdict ${f.correct ? 'pass' : 'miss'}`}><Icon name={f.correct ? 'check' : 'alert'} /><Title key="feedback">{f.correct ? 'Certo' : 'A rever'}</Title></div>
          <div className="word" aria-live="polite">
            <p className="answer"><b lang="en-US">{w.lemma ?? f.answer}</b> <Speak text={w.lemma ?? f.answer} /> {f.meaningPt}</p>
            <p className="answer"><span lang="en-US"><Marked sentence={w.sentenceEn.replace(/_{2,}/, f.answer)} form={w.form} className={w.step === 'recall' ? `fit ${f.correct ? 'right' : ''}` : undefined} /></span> <Speak text={w.sentenceEn.replace(/_{2,}/, f.answer)} /></p>
            {w.sentencePt && <p className="note"><Marked sentence={w.sentencePt} form={w.formPt} /></p>}
            {!f.correct && text && <p className="note">Sua resposta: {w.step === 'recall' ? <span lang="en-US"><Letters said={text} answer={f.answer} /></span> : <span>{text}</span>}</p>}
            {f.family && (
              <div className="family">
                <h2>Da mesma família</h2>
                <ul>{f.family.map((d) => <li key={d.form}><b lang="en-US">{d.form}</b> {d.meaningPt}</li>)}</ul>
              </div>
            )}
          </div>
        </>
      ) : (
        <>
          {recall ? <h1 tabIndex={-1}>Escreva a palavra que falta</h1> : <div className="said"><Title key={w.step}><span className="lemma" lang="en-US">{w.lemma}</span></Title><Speak text={w.lemma!} /></div>}
          <div className="word" id="word-sentence">
            <p className="answer"><span lang="en-US">{w.sentenceEn.split(/_{2,}/).map((part, i) => <span key={i}>{i > 0 && <span className="blank"><span className="sr">lacuna</span></span>}<Marked sentence={part} form={w.form} /></span>)}</span>{!recall && <> <Speak text={w.sentenceEn} /></>}</p>
            {w.sentencePt && <p className="note"><Marked sentence={w.sentencePt} form={w.formPt} /></p>}
            {w.meaningPt && <p>{w.step === 'recall' ? `Sentido: ${w.meaningPt}` : w.meaningPt}</p>}
          </div>
        </>
      )}
      {!f && w.step === 'meaning' && (
        <div className="senses" role="group" aria-label="O que a palavra significa nesta frase?">
          {w.options.map((o, i) => <button type="button" key={o} disabled={busy} onClick={(e) => { if (e.detail < 2) answer(o) }}><kbd>{i + 1}</kbd>{o}</button>)}
        </div>
      )}
      {recall && (
        <form id="word-form" onSubmit={(e) => {
          e.preventDefault()
          if (text.trim()) answer(text)
          else { setEmpty(true); field.current?.focus() }
        }}>
          <label className="field-label" htmlFor="word">Palavra em inglês</label>
          <input id="word" className="ruled" ref={field} value={text} lang="en-US" spellCheck={false} autoCorrect="off" autoCapitalize="off" autoComplete="off" maxLength={200} aria-invalid={empty} aria-describedby="word-sentence word-note"
            onChange={(e) => { setEmpty(false); setText(e.target.value) }} onKeyDown={(e) => { if (e.key === 'Enter' && (e.repeat || composing(e))) e.preventDefault() }} />
          <div id="word-note" className="field-note">{empty && <p className="problem" role="alert"><Icon name="alert" />Escreva a palavra ou marque “Ainda não sei”.</p>}</div>
        </form>
      )}
      <div className="actions">
        {(f || w.step === 'present') && <Button kind="primary" disabled={busy} onClick={next}>Continuar</Button>}
        {recall && <Button kind="primary" type="submit" form="word-form" disabled={busy}>Verificar</Button>}
        {!f && w.step !== 'present' && <Button disabled={busy} onClick={() => answer('', true)}>Ainda não sei</Button>}
        {(f || w.step === 'present') && <Doubt about={{ wordId: w.wordId }} />}
      </div>
      <ErrorNote error={error} />
    </section>
  )
}
