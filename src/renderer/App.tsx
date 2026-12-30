import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReadingView, SessionView, TodayView } from '../shared/api.ts'
import { call, drafts, useAction } from './client.ts'
import type { Failure } from './client.ts'
import { ErrorNote, Gear, Icon, Logo, Title } from './ui.tsx'
import { Today } from './screens/Today.tsx'
import { Session } from './screens/Session.tsx'
import type { Send } from './screens/Session.tsx'
import { Choices } from './screens/Choices.tsx'
import { Reading } from './screens/Reading.tsx'
import { Progress } from './screens/Progress.tsx'
import { Settings } from './screens/Settings.tsx'
import { Tools } from './screens/Update.tsx'

export type Route = 'today' | 'progress' | 'settings' | 'ai' | 'session' | 'choices' | 'reading'

export function App() {
  const [route, setRoute] = useState<Route>('today')
  const [today, setToday] = useState<TodayView | null>(null)
  const [session, setSession] = useState<SessionView | null>(null)
  const [reading, setReading] = useState<ReadingView | null>(null)
  const [rescued, setRescued] = useState<string | null>(null)
  const current = useRef<SessionView | null>(null)
  const opener = useRef<string | null>(null)
  const loader = useAction()
  const starter = useAction()
  const [update, setUpdate] = useState<{ version: string | null; notice: string | null }>({ version: null, notice: null })

  /** Falha aqui não vira erro na tela: só não há botão. */
  const checkUpdate = useCallback(async () => {
    const r = await call('getUpdate', undefined)
    if (r.ok) setUpdate((old) => ({ version: r.data.version, notice: r.data.notice ?? old.notice }))
  }, [])

  const refresh = useCallback(async () => {
    const r = await loader.run('getToday', undefined)
    if (r) setToday(r)
  }, [loader.run])

  /** Só avança: evento atrasado nunca substitui um estado mais novo. */
  const apply = useCallback((next: SessionView) => {
    const old = current.current
    if (old && old.sessionId === next.sessionId && next.revision < old.revision) return
    current.current = next
    setSession(next)
  }, [])

  useEffect(() => {
    void checkUpdate()
    window.addEventListener('focus', checkUpdate)
    return () => window.removeEventListener('focus', checkUpdate)
  }, [checkUpdate])

  useEffect(() => {
    void refresh()
    const flush = () => void drafts.flushAll()
    const off = window.read90.on((e) => {
      if (e.type === 'request-flush') flush()
      else if (e.type === 'today-changed') void refresh()
      else if (e.type === 'session' && current.current?.sessionId === e.view.sessionId) apply(e.view)
    })
    window.addEventListener('blur', flush)
    window.addEventListener('pagehide', flush)
    return () => {
      off()
      window.removeEventListener('blur', flush)
      window.removeEventListener('pagehide', flush)
    }
  }, [refresh, apply])

  const go = (to: Route) => {
    opener.current = document.activeElement?.id || null
    setRoute(to)
    window.scrollTo(0, 0)
  }

  /** Volta a Hoje com o estado novo e devolve o foco ao controle que abriu a tela. */
  const home = async () => {
    current.current = null
    setSession(null)
    setRescued(null)
    await refresh()
    void checkUpdate()
    setRoute('today')
    window.scrollTo(0, 0)
  }

  const start = async (kind: 'day' | 'maintenance' | 'followup' = 'day', short?: boolean) => {
    if (!today) return
    const view = await starter.run('startOrResume', { programId: today.programId, ordinal: today.ordinal, kind, ...(short ? { short } : {}) })
    if (!view) return
    current.current = null
    apply(view)
    setRoute('session')
    window.scrollTo(0, 0)
  }

  const read = async (choiceId?: string) => {
    const view = await starter.run('startReading', choiceId ? { choiceId } : undefined)
    if (!view) return
    setReading(view)
    setRoute('reading')
    window.scrollTo(0, 0)
    // O botão estava desativado durante a chamada e já perdeu o foco.
    opener.current = 'extra-reading'
  }

  /** Medição e leitura já aberta não têm escolha. */
  const choose = () => {
    const extra = today?.extraReading
    if (extra?.kind === 'daily' && extra.status === 'available') go('choices')
    else void read()
  }

  // ---------- Comandos de sessão ----------
  const ids = useRef(new Map<string, string>())
  const running = useRef(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<Failure | null>(null)

  const send: Send = async (name, extra) => {
    const view = current.current
    if (!view || running.current) return null
    running.current = true
    setBusy(true)
    setError(null)
    // Mesma ação sobre a mesma revisão reutiliza o ID, inclusive ao tentar de novo depois de um erro.
    const key = JSON.stringify([name, view.sessionId, view.revision, extra])
    const commandId = ids.current.get(key) ?? crypto.randomUUID()
    ids.current.set(key, commandId)
    const input = { commandId, sessionId: view.sessionId, expectedRevision: view.revision, ...(name === 'submitAnswer' ? { submissionId: commandId } : {}), ...extra }
    const r = await call(name, input as never)
    running.current = false
    setBusy(false)
    const pid = 'item' in view.screen ? view.screen.item.presentationId : null
    if (r.ok) {
      if (name === 'submitAnswer' && pid) drafts.discard(pid)
      apply(('view' in r.data ? r.data.view : r.data) as SessionView)
      return r.data as never
    }
    const newer = r.current as SessionView | undefined
    if (r.errorCode === 'STALE_REVISION' && newer?.screen) {
      const text = pid ? drafts.get(pid)?.text : ''
      const kept = 'item' in newer.screen && newer.screen.item.presentationId === pid
      if (text && !kept) setRescued(text)
      apply(newer)
      setError({ ...r, retryable: false, message: 'O treino mudou enquanto você respondia. Esta é a situação atual.' })
      return null
    }
    setError(r)
    return null
  }

  const tools = <Tools version={update.version} />
  if (route === 'session' && session) {
    return (
      <Session tools={tools} view={session} busy={busy} error={error} send={send} rescued={rescued} onRescuedClose={() => setRescued(null)}
        onLeave={() => void home()} onShort={() => void start(session.track === 'maintenance' ? 'maintenance' : 'day', true)} />
    )
  }
  if (route === 'reading' && reading) return <Reading tools={tools} view={reading} onChange={setReading} onNext={() => go('choices')} onLeave={() => void home()} />
  return (
    <>
      <header className="top">
        <button type="button" className="brand" onClick={() => void home()} aria-label="Read90, ir para Hoje"><Logo />Read90</button>
        {today && today.state !== 'recovery' && (
          <nav aria-label="Principal">
            {route !== 'today' && <button type="button" onClick={() => void home()}>Hoje</button>}
            <button type="button" id="nav-progress" aria-current={route === 'progress' ? 'page' : undefined} onClick={() => go('progress')}>Evolução<Icon name="out" /></button>
            <button type="button" id="nav-settings" aria-label="Preferências" aria-current={route === 'settings' || route === 'ai' ? 'page' : undefined} onClick={() => go('settings')}><Gear /></button>
          </nav>
        )}
        {tools}
      </header>
      <main>
        {route === 'choices' ? <Choices busy={starter.busy} error={starter.error} onRead={(id) => void read(id)} />
          : route === 'progress' ? <Progress onFollowup={() => void start('followup')} starting={starter.busy} startError={starter.error} />
          : route === 'settings' || route === 'ai' ? <Settings section={route === 'ai' ? 'ai' : null} onReset={() => void home()} />
            : today ? <Today view={today} updated={update.notice} busy={starter.busy} error={starter.error ?? loader.error} opener={opener} onStart={start} onRead={choose} onGo={go} onRefresh={() => void home()} />
              : loader.error ? <section className="column page"><Title>Não foi possível abrir seu treino</Title><ErrorNote error={loader.error} onRetry={() => void refresh()} /></section>
                : null}
      </main>
    </>
  )
}
