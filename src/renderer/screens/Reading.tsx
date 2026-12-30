import { useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type { ReadingView } from '../../shared/api.ts'
import { call, useAction, useActivity, useKept, useLoad } from '../client.ts'
import type { Failure } from '../client.ts'
import { Narration, spokenSentences } from '../narration.tsx'
import { Bar, Button, Dialog, ErrorNote, Title, date, plural } from '../ui.tsx'
import { Passage } from './Passage.tsx'

const saveNote = { saved: 'Guardada para revisar.', known: 'Já está nas suas palavras.', limit: 'Limite de palavras guardadas atingido.', outside: 'Esta palavra não entra na revisão.' }
/** Mais que isso, o texto vira um mar de sublinhado: valem as mais novas. */
const MARKED = 12
const ratings = [['liked', 'Gostei'], ['hard', 'Difícil'], ['boring', 'Não curti']] as const

export function Reading({ tools, view: v, onChange, onNext, onLeave }: { tools: ReactNode; view: ReadingView; onChange(v: ReadingView): void; onNext(): void; onLeave(): void }) {
  const { busy, error, run } = useAction()
  const [active, setActive] = useState(v.activeMs)
  const [failed, setFailed] = useState<Failure | null>(null)
  const [excerpt, setExcerpt] = useState<string | null>(null)
  const [source, setSource] = useState(false)
  const [answers, setAnswers] = useKept<Record<string, number>>('leitura', v.readingId, {})
  const id = v.readingId
  const check = v.kind === 'check'
  const original = source ? v.original : null
  const text = original ?? v

  useActivity(() => { if (v.status !== 'done') void call('readingBeat', { readingId: id }).then((r) => { if (r.ok) setActive(r.data.activeMs) }) })
  useEffect(() => { window.scrollTo(0, 0) }, [v.status])

  const lookup = async (word: string) => {
    const r = await call('readingLookup', { readingId: id, word })
    setFailed(r.ok ? null : r)
    return r.ok ? r.data : null
  }
  const save = async (word: string) => {
    const r = await call('saveReadingWord', { readingId: id, word })
    setFailed(r.ok ? null : r)
    return r.ok ? saveNote[r.data.status] : null
  }
  const step = async (next: Promise<ReadingView | null>) => {
    const r = await next
    if (!r) return
    onChange(r)
  }
  const missing = v.questions.filter((q) => answers[q.id] === undefined).length

  return (
    <>
      <header className="top session-top">
        <span className="where">{check ? 'Medição de leitura' : 'Leitura extra'}</span>
        {v.status !== 'done' && (
          <div className="clock">
            {/* A leitura diária é convite: sem barra nem meta. */}
            {check && <Bar value={active} max={v.budgetMs} label="Tempo desta leitura" />}
            <span>{Math.floor(active / 60000)}{check && ` de ${Math.round(v.budgetMs / 60000)}`} min</span>
          </div>
        )}
        <span className="grow" />
        {v.status !== 'done' && <Button disabled={busy} onClick={onLeave}>Voltar para Hoje</Button>}
        {tools}
      </header>
      <main>
        {v.status === 'reading' && (
          <section className="column page article">
            <Title><span lang="en-US">{text.title}</span></Title>
            {check && <p className="note">Leia no seu ritmo, sem consultar palavras. Depois o texto some e vêm {v.questions.length || 'seis'} perguntas em português.</p>}
            {(v.easy || v.excerpt) && (
              <p className="note">
                {v.easy && !original ? 'Versão fácil feita pelo Claude.' : text.excerpt ? 'Trecho do começo do original.' : 'Texto original.'}
                {v.original && <> <button type="button" className="link" onClick={() => setSource(!source)}>{original ? 'Voltar à versão fácil' : 'Ver o original'}</button></>}
              </p>
            )}
            <Passage key={String(source)} text={text.paragraphs.join('\n')} onWord={check ? null : lookup} onSave={check ? undefined : save} onExcerpt={check ? undefined : setExcerpt} learned={v.learned.slice(0, MARKED)}
              hint={`Clique em uma palavra para ver o sentido ou selecione um trecho.${v.learned.length ? ' As sublinhadas você já aprendeu.' : ''}`} />
            <Source v={v} />
            {check && active >= v.budgetMs && <p className="note" role="status">O tempo reservado para a leitura de hoje acabou.</p>}
            <div className="actions">
              <Button kind="primary" disabled={busy} onClick={() => void step(run('endReading', { readingId: id }))}>Terminei de ler</Button>
              {/* A chave troca com a versão do texto: o áudio da outra para. */}
              {!check && <Narration key={String(source)} auto={false} label="Ouvir o texto" blocks={[text.title, ...text.paragraphs].map(spokenSentences)} />}
            </div>
            <ErrorNote error={error ?? failed} />
          </section>
        )}
        {v.status === 'questions' && (
          <section className="column page article">
            <Title key="questions">O que você entendeu?</Title>
            {v.questions.map((q) => (
              <fieldset key={q.id} className="options">
                <legend>{q.promptPt}</legend>
                {q.options.map((o, i) => <label key={o}><input type="radio" name={q.id} checked={answers[q.id] === i} onChange={() => setAnswers({ ...answers, [q.id]: i })} /><span>{o}</span></label>)}
              </fieldset>
            ))}
            <div className="actions">
              <Button kind="primary" disabled={busy} onClick={() => void step(run('answerReading', { readingId: id, answers: v.questions.map((q) => ({ id: q.id, option: answers[q.id] ?? null })) }))}>Enviar respostas</Button>
              {missing > 0 && <span className="note">{missing === 1 ? '1 pergunta sem resposta conta' : `${missing} perguntas sem resposta contam`} como “Não sei”.</span>}
            </div>
            <ErrorNote error={error} />
          </section>
        )}
        {v.status === 'done' && (
          <section className="column page">
            <Title key="done">Leitura concluída</Title>
            {v.result && <p className="lead">Você acertou {v.result.hit} de {v.result.n} perguntas. O resultado fica em Evolução.</p>}
            {v.learned.length > 0 && <p className="lead">{v.learned.length === 1 ? 'Uma palavra que você aprendeu apareceu' : `${v.learned.length} palavras que você aprendeu apareceram`} neste texto.</p>}
            {!check && v.savedWords > 0 && <p className="lead">{plural(v.savedWords, 'palavra guardada', 'palavras guardadas')} para revisar.</p>}
            {!check && (
              <div className="rating" role="group" aria-labelledby="rating">
                <p id="rating">O que achou do texto?</p>
                {ratings.map(([rating, label]) => <Button key={rating} kind="secondary" aria-pressed={v.rating === rating} disabled={busy} onClick={() => void step(run('rateReading', { readingId: id, rating }))}>{label}</Button>)}
              </div>
            )}
            {check ? <div className="actions"><Button kind="primary" onClick={onLeave}>Voltar para Hoje</Button></div> : <Next onNext={onNext} onLeave={onLeave} />}
            <ErrorNote error={error} />
          </section>
        )}
      </main>
      {excerpt && <Explain readingId={id} text={excerpt} onClose={() => { setExcerpt(null); getSelection()?.removeAllRanges() }} />}
    </>
  )
}

/** Outro texto só quando ainda cabe no tempo do dia. */
function Next({ onNext, onLeave }: { onNext(): void; onLeave(): void }) {
  const { data, busy } = useLoad('readingChoices')
  const more = !!data?.length
  return (
    <div className="actions">
      {more && <Button kind="primary" onClick={onNext}>Ler outro texto</Button>}
      <Button kind={more || busy ? 'text' : 'primary'} onClick={onLeave}>Voltar para Hoje</Button>
    </div>
  )
}

function Source({ v }: { v: ReadingView }) {
  const s = v.source
  if (!s) return <p className="source">{v.origin === 'own' ? 'Texto colado por você.' : 'Texto original escrito por IA.'}</p>
  return (
    <p className="source">
      Fonte: {s.label}{s.author && `, por ${s.author}`}{s.publishedAt && `, ${date(s.publishedAt)}`}.{s.license && ` Licença ${s.license}.`}
      {s.url && <> <button type="button" className="link" onClick={() => void call('openExternal', { url: s.url })}>Abrir o original</button></>}
    </p>
  )
}

function Explain({ readingId, text, onClose }: { readingId: string; text: string; onClose(): void }) {
  const { busy, error, run } = useAction()
  const [note, setNote] = useState<string | null>(null)
  const ask = useCallback(async () => {
    const r = await run('explainExcerpt', { readingId, text })
    if (r) setNote(r.notePt)
  }, [run, readingId, text])
  useEffect(() => { void ask() }, [ask])
  return (
    <Dialog title="Explicar trecho" onClose={onClose}>
      <p className="excerpt" lang="en-US">{text}</p>
      <div role="status">{note ? <p className="explained">{note}</p> : busy && <p className="note">Explicando…</p>}</div>
      <ErrorNote error={error} onRetry={() => void ask()} />
      <div className="actions">
        <Button kind="secondary" onClick={onClose}>Fechar</Button>
      </div>
    </Dialog>
  )
}
