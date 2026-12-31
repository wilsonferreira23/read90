import { Fragment, useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { MAX_ANSWER, type Cmd, type Commands, type Feedback, type PublicItem, type Seen, type SessionView, type SpokenPart } from '../../shared/api.ts'
import { call, drafts, useActivity, useDraft } from '../client.ts'
import type { Failure } from '../client.ts'
import { Bar, Button, ErrorNote, Icon, Speak, Title, minutes, onlyOne } from '../ui.tsx'
import { Explain, Note, useSeen, type SeenLog } from '../explain.tsx'
import { Break } from './Break.tsx'
import { Narration, spokenSentences } from '../narration.tsx'
import { hold, musicOn, musicLevel, playMusic, setMusicOn, setMusicLevel, watchMusic } from '../music.ts'
import { termsIn } from '../../content/terms.ts'
import { Doubt } from './Doubt.tsx'
import { Passage, composing } from './Passage.tsx'
import { SummaryPanel } from './Summary.tsx'
import { Game } from './Game.tsx'
import { Word } from './Word.tsx'

type SessionCommand = {
  [K in keyof Commands]: Commands[K]['in'] extends Cmd ? K : never
}[keyof Commands]
/** Envia um comando da sessão atual; null quando falhou ou já havia outro em andamento. */
export type Send = <K extends SessionCommand>(name: K, extra: Omit<Commands[K]['in'], keyof Cmd | 'submissionId'>) => Promise<Commands[K]['out'] | null>

type Props = {
  tools: ReactNode; view: SessionView; busy: boolean; error: Failure | null; send: Send
  rescued: string | null; onRescuedClose(): void; onLeave(): void; onShort(): void
}
const words = (text: string | null) => text?.split(/\s+/).filter(Boolean).length ?? 0

export function Session({ tools, view, busy, error, send, rescued, onRescuedClose, onLeave, onShort }: Props) {
  const { screen } = view
  const [active, setActive] = useState(view.activeMs)
  useEffect(() => setActive(view.activeMs), [view])

  useActivity(() => void call('heartbeat', { sessionId: view.sessionId }).then((r) => { if (r.ok) setActive(r.data.activeMs) }))

  const pause = async (reason: 'user' | 'exit') => {
    // Sem gravação confirmada não há pausa: o texto fica na tela, com opção de copiar.
    if (!(await drafts.flushAll())) return
    if ((await send('pause', { reason })) && reason === 'exit') onLeave()
  }
  // O motor decide na hora se a reescrita ainda cabe no tempo; se abriu outra coisa, a tela avisa.
  const [postponed, setPostponed] = useState(-1)
  const rewrite = async (id: string, seen: Seen[]) => {
    const r = await send('nextItem', { seen })
    if (r && !(r.screen.type === 'item' && (r.screen.item.presentationId === id || r.screen.item.focus))) setPostponed(r.revision)
  }
  const working = screen.type === 'item' || screen.type === 'feedback' || screen.type === 'waiting' || screen.type === 'words' || screen.type === 'game'

  useEffect(() => {
    const key = (e: globalThis.KeyboardEvent) => {
      if (e.isComposing || e.repeat || document.querySelector('dialog[open]')) return
      if (e.key === 'Escape' && working) {
        e.preventDefault()
        void pause('user')
      }
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        // Dentro de um formulário, como o da dúvida, o atalho envia o que está nele.
        const form = (e.target as HTMLElement).closest('form')
        if (form) form.requestSubmit()
        else document.querySelector<HTMLButtonElement>('main .btn.primary:not(:disabled)')?.click()
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })

  const day = view.track === 'maintenance' ? 'Revisão' : view.track === 'followup' ? 'Reteste' : `Dia ${view.ordinal}`
  const leave = (
    <div className="actions">
      <Button kind="primary" disabled={busy} onClick={() => void send('resume', {})}>Retomar</Button>
      <Button disabled={busy} onClick={() => void (view.status === 'PAUSED' ? onLeave() : pause('exit'))}>Salvar e sair</Button>
    </div>
  )
  return (
    <>
      <header className="top session-top">
        <span className="where">{day} · {view.blockLabel}</span>
        {screen.type !== 'summary' && (
          <div className="clock">
            <Bar value={active} max={view.budgetMs} label={`Tempo ativo deste treino: ${day}, ${Math.floor(active / 60000)} de ${Math.round(view.budgetMs / 60000)} minutos`} />
          </div>
        )}
        <span className="grow" />
        {working && !('item' in screen && screen.item.assessment) && <Music />}
        {working && active * 2 >= view.budgetMs && <Button className="later" disabled={busy} onClick={() => void pause('exit')}>Continuar mais tarde</Button>}
        {working && <Button disabled={busy} onClick={() => void pause('user')}>Pausar</Button>}
        {tools}
      </header>
      <main>
        {rescued && (
          <section className="column rescued" role="status">
            <p>Este texto não foi enviado. Copie se quiser usar de novo.</p>
            <p className="answer" lang="en-US">{rescued}</p>
            <CopyButton text={rescued} /><Button onClick={onRescuedClose}>Dispensar</Button>
          </section>
        )}
        {postponed === view.revision && <p className="column postponed" role="status">A reescrita não coube no tempo de hoje.</p>}
        {screen.type === 'item' && <Item key={`${screen.item.presentationId}:${screen.item.attemptNo}`} item={screen.item} busy={busy} error={error} send={send} />}
        {screen.type === 'feedback' && <Correction key={screen.feedback.attemptId} item={screen.item} feedback={screen.feedback} busy={busy} error={error} send={send} onRewrite={(seen) => void rewrite(screen.item.presentationId, seen)} />}
        {screen.type === 'waiting' && <Waiting item={screen.item} error={error} />}
        {screen.type === 'words' && <Word key={`${screen.word.wordId}:${screen.word.step}`} word={screen.word} position={screen.position} busy={busy} error={error} send={send} />}
        {screen.type === 'game' && <Game key={screen.game.gameId} game={screen.game} busy={busy} error={error} send={send} />}
        {screen.type === 'break' && <Break minutes={screen.minutes} startedAt={screen.startedAt} kind={screen.kind} ordinal={view.ordinal} error={error}>{leave}</Break>}
        {screen.type === 'paused' && (
          <Panel title="Treino pausado" error={error}>
            <p className="lead">{screen.reason}</p>
            <p>{screen.remainingMinutes > 0 && `Faltam ${minutes(screen.remainingMinutes)} de treino. `}Seu texto e sua posição estão guardados.</p>
            {leave}
            <p className="foot"><Button disabled={busy} onClick={onShort}>Hoje tenho pouco tempo</Button></p>
          </Panel>
        )}
        {screen.type === 'idle-check' && (
          <Panel title="Ainda está lendo?" error={error}>
            <p className="lead">Sem resposta em 30 segundos, o treino pausa e esse tempo não é contado.</p>
            <div className="actions">
              <Button kind="primary" disabled={busy} onClick={() => void send('confirmActivity', {})}>Sim, continuar</Button>
              <Button disabled={busy} onClick={() => void pause('user')}>Pausar</Button>
            </div>
          </Panel>
        )}
        {screen.type === 'fatigue-check' && (
          <Panel title="Cansado, questão difícil ou interrupção?" error={error}>
            <p className="lead">Responder é opcional e serve para ajustar o resto do treino.</p>
            <div className="choices">
              {([['tired', 'Cansaço'], ['hard', 'Questão difícil'], ['interrupted', 'Interrupção']] as const).map(([cause, label]) => (
                <Button key={cause} kind="secondary" disabled={busy} onClick={() => void send('answerFatigue', { cause })}>{label}</Button>
              ))}
              <Button disabled={busy} onClick={() => void send('answerFatigue', { cause: 'skip' })}>Prefiro não responder</Button>
            </div>
          </Panel>
        )}
        {screen.type === 'group-unknown' && (
          <Panel title="Essas tarefas ainda estão difíceis" error={error}>
            <p className="lead">{screen.count === 1 ? 'Falta 1 questão' : `Faltam ${screen.count} questões`} deste nível. Você pode marcar {screen.count === 1 ? 'essa questão' : 'todas'} como “Ainda não sei” de uma vez.</p>
            <div className="actions">
              <Button kind="primary" disabled={busy} onClick={() => void send('answerGroupUnknown', { accept: true })}>Marcar “Ainda não sei”</Button>
              <Button disabled={busy} onClick={() => void send('answerGroupUnknown', { accept: false })}>Ver uma por uma</Button>
            </div>
          </Panel>
        )}
        {screen.type === 'summary' && (
          <section className="column page">
            <SummaryPanel summary={screen.summary} />
            <ErrorNote error={error} />
            <div className="actions">
              <Button kind="primary" disabled={busy} onClick={() => void (view.status === 'COMPLETED' ? onLeave() : send('finish', {}).then((r) => { if (r?.status === 'COMPLETED') onLeave() }))}>Concluir</Button>
            </div>
          </section>
        )}
      </main>
    </>
  )

}

function Panel({ title, error, children }: { title: string; error: Failure | null; children: ReactNode }) {
  return <section className="column page"><Title>{title}</Title>{children}<ErrorNote error={error} /></section>
}

function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false)
  return <Button onClick={() => void navigator.clipboard.writeText(text).then(() => setDone(true))}>{done ? 'Texto copiado' : 'Copiar texto'}</Button>
}

// ---------- Exercício ----------
const LONG = 150
/** O texto fica à vista entre as perguntas do mesmo texto. */
const longText = (item: PublicItem) => !item.passageHidden && words(item.passageEn) >= LONG
const Source = ({ of: s }: { of: PublicItem['source'] }) => s && (
  <p className="source">Fonte: <button type="button" className="link" onClick={() => void call('openExternal', { url: s.url })}>{s.label}</button></p>
)
/** A primeira linha é o pedido; as seguintes, o que a resposta precisa dizer. */
const lines = (text: string) => text.split('\n').filter((l) => l.trim())
const Points = ({ points, lang }: { points: Feedback['points']; lang: string }) => (
  <ul className="points">{points.map((p, i) => <li key={i}>{p.quote && points.length > 1 && <><b lang={lang}>{p.quote}</b>: </>}{p.advicePt}</li>)}</ul>
)
const singleLine = new Set(['cloze', 'read_fact', 'transform', 'correct', 'translate', 'reconstruct'])
function Music() {
  const [on, setOn] = useState(musicOn)
  const [there, setThere] = useState(false)
  const [level, setLevel] = useState(musicLevel)
  useEffect(() => watchMusic(setThere), [])
  useEffect(() => { if (on) return playMusic() }, [on])
  if (!there) return null
  return (
    <div className="music">
      <Button onClick={() => { setMusicOn(!on); setOn(!on) }}><Icon name="music" />{on ? 'Parar música' : 'Música de fundo'}</Button>
      {on && <input type="range" min="0" max="1" step="0.01" value={level} aria-label="Volume da música" aria-valuetext={`${Math.round(level * 100)}%`} onChange={(e) => { setLevel(+e.target.value); setMusicLevel(+e.target.value) }} />}
    </div>
  )
}

/** Só a parte errada fica aberta para reescrever; o resto da frase já está certo. */
function FixLine({ id, pieces, lang, onEdit, onKeys }: { id: string; pieces: { text: string; state: 'ok' | 'fix' }[]; lang: string; onEdit(): void; onKeys(e: KeyboardEvent): void }) {
  const [values, setValues] = useState(() => pieces.map((p) => p.text))
  const first = pieces.findIndex((p) => p.state === 'fix')
  const edit = (i: number, text: string) => {
    const next = values.map((v, j) => (j === i ? text : v))
    setValues(next)
    onEdit()
    drafts.edit(id, next.map((v) => v.trim()).filter(Boolean).join(' '))
  }
  return (
    <div className="ruled fix-line" lang={lang}>
      <p className="answer">{pieces.map((p, i) => p.state === 'ok' ? <span key={i}>{p.text} </span> : (
        <Fragment key={i}><input type="text" value={values[i]} autoFocus={i === first} aria-label={p.text ? `Conserte: ${p.text}` : 'Palavra que falta'} spellCheck={false} autoCorrect="off" autoCapitalize="off" autoComplete="off"
          onChange={(e) => edit(i, e.target.value)} onKeyDown={onKeys} /> </Fragment>
      ))}</p>
    </div>
  )
}

type StepProps = { item: PublicItem; busy: boolean; error: Failure | null; send: Send }

/** O que a narração lê: o pedido, a frase a escrever, o exemplo e a explicação. Nos pares, o pedido já repete a explicação no fim. */
function spoken(item: PublicItem, model: NonNullable<PublicItem['model']>, at: number): SpokenPart[][] {
  const scene = model.scenes[at]
  if (scene) return [[{ text: scene.after, en: true }], scene.note]
  const ask = item.instructionPt.replace(model.note.map((p) => p.text).join(''), '').replace(/\s+/g, ' ')
  return [[{ text: ask, en: false }], ...(item.stimulus ? [[{ text: item.stimulus, en: item.stimulusLocale === 'en-US' }]] : []), [{ text: model.en, en: true }], model.note]
}

/** Uma ideia por vez; sem cenas, a frase e a explicação do par de método. */
const Model = ({ of: m, at, log }: { of: NonNullable<PublicItem['model']>; at: number; log: SeenLog }) => m.scenes[at] ? (
  <div aria-live="polite"><Explain key={at} of={m.scenes[at]} log={log} /></div>
) : (
  <div className="model">
    <p><span lang="en-US">{m.en}</span> <Speak text={m.en} /></p>
    <p className="note"><Note parts={m.note} /></p>
  </div>
)

function Item({ item, busy, error, send }: StepProps) {
  const draft = useDraft(item)
  const [doubt, setDoubt] = useState(false)
  const [empty, setEmpty] = useState(false)
  const [scene, setScene] = useState(0)
  const log = useSeen()
  const field = useRef<HTMLTextAreaElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const ownCopy = useRef('')
  const id = item.presentationId
  const exposure = item.mode === 'exposure'
  const reading = item.timedReading && !item.passageHidden && !exposure
  const answering = !exposure && !reading
  const passage = item.passageHidden ? null : item.passageEn
  const long = longText(item)
  const [ask, ...needs] = lines(item.instructionPt)
  const free = item.kind === 'compose' || item.kind === 'transfer'
  const range = free ? /(\d+) a (\d+) palavras/.exec(item.instructionPt) : null
  // shortcut: a mensagem do dia é reconhecida pelo enunciado de src/content/messages.ts, trocar por um campo se o texto mudar.
  const message = free && /Use de \d+ a \d+ palavras|Faça duas frases/.test(item.instructionPt)
  const blocks = message && item.kind === 'compose' && !item.hints.length && item.attemptNo === 1
  const lang = item.responseLocale === 'pt-BR' ? 'pt-BR' : 'en-US'
  // Rascunho já mexido volta no campo inteiro, para nada do que foi escrito se perder.
  const flat = (t: string) => t.replace(/\s+/g, ' ').trim()
  const [fix] = useState(() => { const f = item.fix; return f && flat(draft.text) === flat(f.pieces.map((p) => p.text).join(' ')) ? f : null })

  useEffect(() => {
    if (fix) return () => void drafts.flush(id)
    if (field.current) {
      field.current.focus()
      field.current.setSelectionRange(field.current.value.length, field.current.value.length)
    } else heading.current?.focus({ preventScroll: true })
    return () => void drafts.flush(id)
  }, [id, answering])

  const over = draft.text.length > MAX_ANSWER
  const submit = (unknown: boolean) => {
    if (busy) return
    if (over) return field.current?.focus()
    if (!unknown && !draft.text.trim()) {
      setEmpty(true)
      field.current?.focus()
      return
    }
    void send('submitAnswer', { presentationId: id, text: draft.text, unknown, pasted: draft.pasted, hesitated: doubt })
  }
  const keys = (e: KeyboardEvent) => {
    if (e.key !== 'Enter' || composing(e) || e.metaKey || e.ctrlKey) return
    if (singleLine.has(item.kind) || item.responseLocale === 'value' || item.options.length) {
      e.preventDefault()
      if (!e.repeat) submit(false)
    }
  }
  const paste = (text: string) => { if (text.trim() && text !== ownCopy.current) drafts.markPasted(id) }
  // O ditado do Mac escreve no campo em foco, então o foco vem antes.
  // O microfone ouviria a música: ela só volta quando o campo perde o foco.
  const listening = useRef(() => {})
  useEffect(() => () => listening.current(), [])
  const dictate = () => { field.current?.focus(); listening.current = onlyOne(hold()); void call('dictate', {}) }
  const lookup = async (word: string) => {
    const r = await send('lookupWord', { presentationId: id, word })
    return r && { word: r.word, notePt: r.notePt }
  }

  // O texto vem antes do pedido; na leitura com tempo, só depois de lido.
  const first = message || answering
  const text = passage && (
    <div className="reading">
      <Passage text={passage} scroll={long} hint={item.reread ? 'Clique em uma palavra para ver o significado.' : 'Clique em uma palavra para ver o significado. Conta como ajuda.'} onWord={item.assessment || reading || item.reread === 'alone' || (exposure && !item.reread) ? null : lookup} busy={busy} />
      <Source of={item.source} />
    </div>
  )

  return (
    <section className={`column step ${long || (message && passage) ? 'long' : ''}`}>
      {first && text}
      <div className="task">
        {/* Nenhum título acima do pedido: a posição fica para o leitor de tela; na prova, o aviso da regra aparece. */}
        {(item.position || item.assessment) && (
          <p className={item.assessment ? 'context' : 'context sr'}>
            {item.position && <span className="sr">Questão {item.position.index} de {item.position.total}</span>}
            {item.assessment && <span>{item.check ? 'Medição da semana, sem ajuda. É normal não saber as frases longas no começo.' : 'Prova sem ajuda. A correção aparece no fim.'}</span>}
          </p>
        )}
        <h1 ref={heading} tabIndex={-1}>{ask}</h1>
        {needs.length > 0 && !item.focus && <ul className="needs">{needs.map((n) => <li key={n}>{n}</li>)}</ul>}
        {item.stimulus && <p className="stimulus" lang={item.stimulusLocale}>{item.ladder?.fresh ? <><span className="known">{item.stimulus.slice(0, -item.ladder.fresh.length)}</span>{item.ladder.fresh}</> : item.stimulus}</p>}
        {item.ladder && item.ladder.gloss.length > 0 && <ul className="glosses">{item.ladder.gloss.map((g) => <li key={g.en}><b lang="en-US">{g.en}</b> {g.pt}</li>)}</ul>}
      </div>
      {!first && text}
      <div className="reply">
        {item.model && <Model of={item.model} at={scene} log={log} />}
        {answering && (
          <>
            {item.timedReading && item.passageHidden && !item.assessment && (
              <p className="note">Responda de memória. <Button disabled={busy} onClick={() => void send('reopenPassage', { presentationId: id })}>Reabrir o texto</Button> Se reabrir, o tempo desta leitura não conta.</p>
            )}
            {item.options.length > 0 ? (
              <fieldset className="options" onKeyDown={keys}>
                <legend className="sr">Escolha uma resposta</legend>
                {item.options.map((o) => (
                  <label key={o}><input type="radio" name={id} checked={draft.text === o} onChange={() => { setEmpty(false); drafts.edit(id, o) }} /><span lang={lang}>{o}</span></label>
                ))}
              </fieldset>
            ) : fix ? (
              <>
                <p className="fix-note" role="status">{fix.note}</p>
                <FixLine id={id} pieces={fix.pieces} lang={lang} onEdit={() => setEmpty(false)} onKeys={keys} />
              </>
            ) : (
              <>
                {item.focus && item.focus.length > 0 && <div className="revise" id="revise"><Points points={item.focus} lang={lang} /></div>}
                <div className="field-head">
                  <label className="field-label" htmlFor="answer">{item.focus ? 'Reescreva seu texto' : lang === 'pt-BR' ? 'Sua resposta em português' : item.responseLocale === 'value' ? 'Sua resposta' : 'Sua resposta em inglês'}</label>
                  {item.situation && <span className="told"><Narration blocks={item.situation} auto={item.attemptNo === 1 && !item.draft} /></span>}
                  {lang === 'pt-BR' && <Button className="dictate" disabled={busy} onMouseDown={(e) => e.preventDefault()} onClick={dictate}><Icon name="mic" />Responder falando</Button>}
                </div>
                <textarea id="answer" className="ruled" ref={field} value={draft.text} lang={lang} rows={singleLine.has(item.kind) || item.responseLocale === 'value' ? 1 : range && !item.focus ? 8 : 4}
                  spellCheck={false} autoCorrect="off" autoCapitalize="off" autoComplete="off" aria-invalid={empty || over} aria-describedby={`${item.focus ? 'revise ' : ''}field-note`}
                  onChange={(e) => { setEmpty(false); drafts.edit(id, e.target.value) }} onKeyDown={keys} onBlur={() => listening.current()}
                  onCopy={() => { ownCopy.current = String(getSelection()) }} onCut={() => { ownCopy.current = String(getSelection()) }}
                  onPaste={(e) => paste(e.clipboardData.getData('text'))} onDrop={(e) => paste(e.dataTransfer.getData('text'))} />
              </>
            )}
            <div id="field-note" className="field-note">
              {empty && <p className="problem" role="alert"><Icon name="alert" />{item.options.length ? 'Escolha uma opção' : 'Escreva uma resposta'} ou marque “Ainda não sei”.</p>}
              {over && <p className="problem" role="alert"><Icon name="alert" />O texto tem {draft.text.length.toLocaleString('pt-BR')} caracteres e o limite é {MAX_ANSWER.toLocaleString('pt-BR')}. Encurte para enviar.</p>}
              {draft.pasted && <p role="status">Você colou texto. A resposta será corrigida, mas não conta como feita sem ajuda. Para contar, apague tudo e escreva.</p>}
              {range && <p className="count">{words(draft.text)} de {range[1]} a {range[2]} palavras</p>}
              {draft.status === 'saving' && <p>Salvando rascunho</p>}
              {draft.status === 'saved' && draft.text && <p>Rascunho salvo</p>}
            </div>
            {draft.status === 'error' && (
              <div className="error" role="alert">
                <Icon name="alert" />
                <p>O rascunho não foi salvo. Seu texto continua aqui.</p>
                <Button onClick={() => void drafts.flush(id)}>Tentar salvar</Button>
                <CopyButton text={draft.text} />
              </div>
            )}
          </>
        )}
        <div className="actions">
          {exposure && <Button kind="primary" disabled={busy} onClick={() => { if (scene + 1 < (item.model?.scenes.length ?? 0)) setScene(scene + 1); else void send('nextItem', { seen: log.take() }) }}>Continuar</Button>}
          {exposure && item.model && <Narration key={scene} blocks={spoken(item, item.model, scene)} />}
          {item.reread === 'listen' && passage && <Narration label="Ouvir o texto" blocks={passage.split('\n').filter(Boolean).map(spokenSentences)} />}
          {exposure && !item.assessment && !item.reread && <Doubt about={{ presentationId: id }} />}
          {reading && <Button kind="primary" disabled={busy} onClick={() => void send('finishReading', { presentationId: id })}>Esconder o texto e responder</Button>}
          {answering && (
            <>
              <Button kind="primary" disabled={busy} onClick={() => submit(false)}>{item.assessment ? 'Enviar resposta' : 'Verificar'}</Button>
              {!item.assessment && item.hintsLeft > 0 && (
                <Button disabled={busy} onClick={() => void send('requestHint', { presentationId: id, grade: Math.min(item.hints.length + 1, 4) as 1 | 2 | 3 | 4 })}>
                  {blocks ? 'Ver blocos prontos' : item.hints.length ? 'Ver outra pista' : 'Ver pista'}
                </Button>
              )}
              <Button disabled={busy} onClick={() => submit(true)}>Ainda não sei</Button>
              {!item.assessment && <label className="doubt"><input type="checkbox" checked={doubt} onChange={(e) => setDoubt(e.target.checked)} />Respondi com dúvida</label>}
            </>
          )}
        </div>
        <ErrorNote error={error} />
        {item.hints.length > 0 && (
          <div className="hints" role="status" ref={(e) => e?.scrollIntoView({ block: 'nearest' })}>
            <h2>{item.hints.length === 1 ? 'Pista' : 'Pistas'}</h2>
            <ul>{item.hints.map((h) => <li key={h}>{h}</li>)}</ul>
          </div>
        )}
      </div>
    </section>
  )
}

// ---------- Correção ----------
function Marked({ text, quotes }: { text: string; quotes: string[] }) {
  const hit = quotes.map((q) => ({ q, at: text.indexOf(q) })).filter((h) => h.q && h.at >= 0).sort((a, b) => a.at - b.at)[0]
  if (!hit) return <>{text}</>
  const end = hit.at + hit.q.length
  return <>{text.slice(0, hit.at)}<mark>{hit.q}</mark><Marked text={text.slice(end)} quotes={quotes.filter((q) => q !== hit.q)} /></>
}

/** A cena já mostra esta frase com a lacuna preenchida. */
const filled = (stimulus: string, after: string) => { const [a, b] = stimulus.split('___'); return b !== undefined && after.startsWith(a!) && after.endsWith(b) }

/** A resposta dada, o que ajustar e a sugestão. */
function Fixes({ item, feedback: f, title, log, onLost }: { item: PublicItem; feedback: Feedback; title: ReactNode; log: SeenLog; onLost(): void }) {
  const lang = item.responseLocale === 'pt-BR' ? 'pt-BR' : 'en-US'
  const e = f.explain
  // A cena termina na frase certa e diz o que mudou: repetir a frase e o ajuste embaixo seria ler duas vezes.
  const said = !!e?.level && e.frames.length > 0 && (f.suggestionEn === e.after || !!item.stimulus && filled(item.stimulus, e.after))
  const points = e?.covers && f.points.length < 2 ? [] : f.points, suggestion = said ? null : f.suggestionEn
  const terms = termsIn([...points.map((p) => p.advicePt), f.explanationPt ?? ''].join(' '))
  return (
    <>
      {/* A folha é só da resposta; veredito e recado ficam fora dela. Sem resposta, uma folha escrita pareceria um campo a preencher. */}
      {f.answer && (
        <>
          <h2 className="sr">Sua resposta</h2>
          <div className="ruled">
            <p className="answer" lang={lang}><Marked text={f.answer} quotes={f.points.flatMap((p) => p.quote ?? [])} /></p>
          </div>
        </>
      )}
      <div className={`reply-note verdict ${f.answer ? f.verdict : ''}`}>
        {title}
        {points.length > 0 && <Points points={points} lang={lang} />}
        {f.explanationPt && <p>{f.explanationPt}</p>}
        {f.evidence && <p className="sr">Trecho do texto que responde: <span lang="en-US">{f.evidence}</span></p>}
      </div>
      {e && <Explain of={points.length && !e.concept ? { ...e, note: [] } : e} log={log} onLost={onLost} speak={e.frames.length > 0} />}
      {terms.length > 0 && <ul className="glosses">{terms.map((t) => <li key={t.term}><b>{t.term}</b> {t.meaning}</li>)}</ul>}
      {suggestion && <><h2>{f.verdict !== 'pass' ? 'Uma resposta possível' : f.points.length ? 'Fica assim' : 'Outra forma de dizer'}</h2><p className="answer"><span lang="en-US">{suggestion}</span> <Speak text={suggestion} /></p></>}
    </>
  )
}

function Correction({ item, feedback: f, busy, error, send, onRewrite }: StepProps & { feedback: Feedback; onRewrite(seen: Seen[]): void }) {
  const rewriting = f.next === 'retry' && item.modality === 'WRITE' && item.kind === 'compose' && !!f.answer
  // Resposta aberta volta com o texto para completar, mesmo curta quando é sobre um texto; lacuna, escolha e palavra única recomeçam vazias.
  const completing = !item.options.length && item.kind !== 'cloze' && !!f.answer && (words(f.answer) > 1 || (item.responseLocale === 'pt-BR' && !!item.passageEn))
  const log = useSeen()
  const [lost, setLost] = useState(0)
  const retry = async () => {
    const r = await send('nextItem', { seen: log.take() })
    if (completing || r?.screen.type !== 'item' || r.screen.item.presentationId !== item.presentationId) return
    drafts.open(r.screen.item)
    drafts.edit(item.presentationId, '')
  }
  const [dispute, setDispute] = useState<{ message: string; failure?: Failure } | null>(null)
  const [asking, setAsking] = useState(false)
  const review = async () => {
    setAsking(true)
    const r = await call('reviewGrade', { attemptId: f.attemptId })
    setAsking(false)
    setDispute(r.ok ? { message: r.data.message } : { message: '', failure: r })
  }
  const long = longText(item)
  const passage = item.passageHidden ? null : item.passageEn
  const stimulus = item.stimulus && !(f.explain?.level && filled(item.stimulus, f.explain.after)) ? item.stimulus : null
  const contest = f.canDispute && !dispute?.message && <Button disabled={busy || asking} onClick={() => void review()}>Rever correção</Button>
  return (
    <section className={`column step correction ${long ? 'long' : ''}`}>
      {(passage || stimulus) && (
        <div className="reading">
          {passage && <Passage text={passage} scroll={long} hint="Selecione uma frase para ouvir." onWord={null} listen evidence={f.evidence} />}
          {stimulus && <p className="study" lang={item.stimulusLocale}>{stimulus}</p>}
          {passage && <Source of={item.source} />}
        </div>
      )}
      <div className="task"><p className="context">{lines(item.instructionPt)[0]}</p></div>
      <div className="reply">
        <div aria-live="polite" className="feedback">
          <Fixes item={item} feedback={f} title={<Title>{f.title}</Title>} log={log} onLost={() => setLost(lost + 1)} />
        </div>
        <div className="actions">
          <Button kind="primary" disabled={busy} onClick={() => void (rewriting ? onRewrite(log.take()) : f.next === 'retry' ? retry() : send('nextItem', { seen: log.take() }))}>
            {f.next === 'retry' ? (rewriting ? 'Reescrever' : completing ? 'Completar resposta' : 'Tentar de novo') : f.next === 'reconstruct' ? item.options.length ? 'Agora escolha você' : 'Agora escreva você' : 'Continuar'}
          </Button>
          {f.canFix && <Button kind="secondary" disabled={busy} onClick={() => void send('nextItem', { fix: true, seen: log.take() })}>Corrigir agora</Button>}
          {item.assessment ? contest : <Doubt about={{ presentationId: item.presentationId }} lost={lost}>{contest}</Doubt>}
        </div>
        <ErrorNote error={error ?? dispute?.failure ?? null} />
        {dispute?.message && <p className="note" role="status">{dispute.message}</p>}
      </div>
    </section>
  )
}

/** Sai sozinha: com a correção, ou com a resposta guardada quando o Claude falha ou não responde no prazo. */
function Waiting({ item, error }: Pick<StepProps, 'item' | 'error'>) {
  return (
    <section className="column step">
      <Title>Corrigindo sua resposta</Title>
      <p className="answer checking" lang={item.responseLocale === 'pt-BR' ? 'pt-BR' : 'en-US'}><span>{item.draft || '\u2003'.repeat(12)}</span></p>
      <ErrorNote error={error} />
    </section>
  )
}
