import { useEffect, useRef, useState } from 'react'
import type { SessionView } from '../../shared/api.ts'
import type { Failure } from '../client.ts'
import { Button, Dialog, ErrorNote, Speak } from '../ui.tsx'
import type { Send } from './Session.tsx'
import { Fixes, Model } from './Session.tsx'

type Screen = SessionView['screen']
/** Telas que vale rever: o exemplo, a correção e a palavra já respondida ou apresentada. */
const keyOf = (s: Screen): string | null =>
  s.type === 'feedback' ? s.feedback.attemptId
    : s.type === 'item' && s.item.mode === 'exposure' ? s.item.presentationId
      : s.type === 'words' && (s.word.feedback || s.word.step === 'present') ? `${s.word.wordId}:${s.word.step}` : null

/** A última tela vista antes desta. shortcut: vive na memória, então some ao sair do treino; guardar no banco se fizer falta. */
export function usePrevious(screen: Screen): Screen | null {
  const seen = useRef<Screen | null>(null)
  const [previous, setPrevious] = useState<Screen | null>(null)
  useEffect(() => {
    const last = seen.current, key = keyOf(screen)
    if (key && last && keyOf(last) === key) return
    setPrevious(last)
    if (key) seen.current = screen
  }, [screen])
  return previous
}

/** Prova, leitura com tempo e palavra por responder não deixam voltar: a resposta estaria ali. */
export const canLookBack = (s: Screen) =>
  s.type === 'item' ? !s.item.assessment && (s.item.mode === 'exposure' || !s.item.timedReading || s.item.passageHidden)
    : s.type === 'feedback' ? !s.item.assessment : s.type === 'words' && keyOf(s) !== null

export function Previous({ previous: p, screen, busy, error, send, onClose }: { previous: Screen; screen: Screen; busy: boolean; error: Failure | null; send: Send; onClose(): void }) {
  // Com uma questão aberta, rever o exemplo ou a correção é ajuda, e a pessoa decide antes de ver.
  const open = screen.type === 'item' && screen.item.mode === 'answer' && screen.item.assistance < 'H3' ? screen.item : null
  return (
    <Dialog title="Atividade anterior" onClose={onClose}>
      {open ? <p>Se você olhar agora, esta questão conta como feita com ajuda.</p> : (
        <div className="previous">
          {p.type === 'words' ? (
            <>
              <p className="answer"><b lang="en-US">{p.word.lemma ?? p.word.feedback?.answer}</b> <Speak text={(p.word.lemma ?? p.word.feedback?.answer)!} /> {p.word.feedback?.meaningPt ?? p.word.meaningPt}</p>
              <p className="answer" lang="en-US">{p.word.sentenceEn.replace(/_{2,}/, p.word.feedback?.answer ?? '')}</p>
              {p.word.sentencePt && <p className="note">{p.word.sentencePt}</p>}
            </>
          ) : (p.type === 'feedback' || p.type === 'item') && (
            <>
              <h3>{p.item.instructionPt.split('\n')[0]}</h3>
              {p.item.passageEn && !p.item.passageHidden && <p className="answer" lang="en-US">{p.item.passageEn}</p>}
              {p.type === 'feedback' ? <Fixes item={p.item} feedback={p.feedback} />
                : <>{p.item.stimulus && <p className="answer" lang={p.item.stimulusLocale}>{p.item.stimulus}</p>}{p.item.model && <Model of={p.item.model} />}</>}
            </>
          )}
        </div>
      )}
      <ErrorNote error={error} />
      <div className="actions">
        <Button kind="primary" onClick={onClose}>Voltar à atividade</Button>
        {open && <Button disabled={busy} onClick={() => void send('lookBack', { presentationId: open.presentationId })}>Ver mesmo assim</Button>}
      </div>
    </Dialog>
  )
}
