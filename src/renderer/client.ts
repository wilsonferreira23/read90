import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { CommandName, Commands, PublicItem, Read90Api, Result } from '../shared/api.ts'

declare global {
  interface Window { read90: Read90Api }
}

export type Failure = Extract<Result<unknown>, { ok: false }>

export async function call<K extends CommandName>(name: K, input: Commands[K]['in']): Promise<Result<Commands[K]['out']>> {
  try {
    return await window.read90.call(name, input)
  } catch {
    return { ok: false, errorCode: 'INTERNAL', retryable: true, message: 'O aplicativo não respondeu. Tente de novo.' }
  }
}

/** Uma ação por vez, com estado de espera e erro para a tela. */
export function useAction() {
  const running = useRef(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<Failure | null>(null)
  const run = useCallback(async <K extends CommandName>(name: K, input: Commands[K]['in']): Promise<Commands[K]['out'] | null> => {
    if (running.current) return null
    running.current = true
    setBusy(true)
    setError(null)
    const r = await call(name, input)
    running.current = false
    setBusy(false)
    if (r.ok) return r.data
    if (r.errorCode !== 'CANCELLED') setError(r)
    return null
  }, [])
  return { busy, error, run }
}

/** Texto ainda não enviado de telas sem rascunho no banco. Um lugar por tela: só vale para o mesmo `id`. */
export function useKept<T>(slot: string, id: string, initial: T): [T, (value: T) => void] {
  const [value, set] = useState<T>(() => {
    const [of, kept] = JSON.parse(localStorage.getItem(slot) ?? '[]') as [string?, T?]
    return of === id && kept !== undefined ? kept : initial
  })
  return [value, (next) => { set(next); localStorage.setItem(slot, JSON.stringify([id, next])) }]
}

/** Leitura única ao montar, com `set` para trocar pelo estado devolvido por um comando. */
export function useLoad<K extends 'getProgress' | 'getSettings' | 'getPending' | 'readingChoices'>(name: K) {
  const [data, set] = useState<Commands[K]['out'] | null>(null)
  const { busy, error, run } = useAction()
  const load = useCallback(async () => {
    const r = await run(name, undefined as Commands[K]['in'])
    if (r) set(r)
  }, [name, run])
  useEffect(() => { void load() }, [load])
  return { data, set, busy, error, load }
}

/** Sinal de atividade local, no máximo um a cada 5 s. */
export function useActivity(beat: () => void) {
  const latest = useRef(beat)
  useEffect(() => { latest.current = beat })
  useEffect(() => {
    let last = 0
    const on = () => {
      if (Date.now() - last < 5000) return
      last = Date.now()
      latest.current()
    }
    const events = ['keydown', 'pointerdown', 'wheel', 'scroll'] as const
    events.forEach((e) => window.addEventListener(e, on, { passive: true, capture: true }))
    return () => events.forEach((e) => window.removeEventListener(e, on, { capture: true }))
  }, [])
}

// ---------- Rascunhos ----------
// Vivem fora do React: o texto sobrevive a troca de tela, erro de gravação e revisão defasada.
export type Draft = {
  text: string; saved: string; revision: number
  status: 'idle' | 'dirty' | 'saving' | 'saved' | 'error'
  pasted: boolean
}
type Entry = { view: Draft; timer?: ReturnType<typeof setTimeout>; running?: Promise<boolean> }
const entries = new Map<string, Entry>()
const listeners = new Set<() => void>()
// Colagem fica no disco para que reabrir o app não devolva a tentativa a "sem ajuda".
const pasteKey = (id: string) => `pasted:${id}`

const update = (e: Entry, patch: Partial<Draft>) => {
  e.view = { ...e.view, ...patch }
  listeners.forEach((l) => l())
}

export const drafts = {
  open(item: PublicItem) {
    const e = entries.get(item.presentationId)
    const clean = !e || (e.view.text === e.view.saved && !e.running)
    if (e && (!clean || e.view.revision >= item.draftRevision)) return
    entries.set(item.presentationId, {
      view: {
        text: item.draft, saved: item.draft, revision: item.draftRevision, status: item.draft ? 'saved' : 'idle',
        pasted: item.draft.trim() !== '' && localStorage.getItem(pasteKey(item.presentationId)) !== null,
      },
    })
  },
  get: (id: string) => entries.get(id)?.view,
  edit(id: string, text: string) {
    const e = entries.get(id)
    if (!e) return
    // Campo vazio: nada do que foi colado fica na resposta, e o que vier depois é da pessoa.
    const clean = !text.trim()
    if (clean) localStorage.removeItem(pasteKey(id))
    update(e, { text, status: 'dirty', ...(clean ? { pasted: false } : {}) })
    clearTimeout(e.timer)
    e.timer = setTimeout(() => void drafts.flush(id), 400)
  },
  markPasted(id: string) {
    const e = entries.get(id)
    if (!e) return
    localStorage.setItem(pasteKey(id), '1')
    update(e, { pasted: true })
  },
  /** true somente quando o texto atual está confirmado no banco. */
  async flush(id: string): Promise<boolean> {
    const e = entries.get(id)
    if (!e) return true
    clearTimeout(e.timer)
    if (e.running) {
      await e.running
      return drafts.flush(id)
    }
    if (e.view.text === e.view.saved) {
      if (e.view.status === 'dirty' || e.view.status === 'error') update(e, { status: 'saved' })
      return true
    }
    const text = e.view.text
    e.running = (async () => {
      update(e, { status: 'saving' })
      let r = await call('saveDraft', { presentationId: id, text, draftRevision: e.view.revision })
      if (!r.ok && r.errorCode === 'STALE_REVISION') {
        const now = (r.current as { draftRevision?: unknown } | undefined)?.draftRevision
        if (typeof now === 'number') r = await call('saveDraft', { presentationId: id, text, draftRevision: now })
      }
      if (r.ok) update(e, { saved: text, revision: r.data.draftRevision, status: e.view.text === text ? 'saved' : 'dirty' })
      else update(e, { status: 'error' })
      return r.ok
    })()
    const ok = await e.running
    e.running = undefined
    return ok && (e.view.text === text || entries.get(id) !== e || drafts.flush(id))
  },
  flushAll: () => Promise.all([...entries.keys()].map((id) => drafts.flush(id))).then((r) => r.every(Boolean)),
  discard(id: string) {
    clearTimeout(entries.get(id)?.timer)
    entries.delete(id)
    localStorage.removeItem(pasteKey(id))
  },
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => { listeners.delete(l) }
}
export function useDraft(item: PublicItem): Draft {
  drafts.open(item)
  // A última cópia cobre o instante entre o envio (que descarta o rascunho) e a troca de tela.
  const last = useRef<Draft>(drafts.get(item.presentationId)!)
  return useSyncExternalStore(subscribe, () => (last.current = drafts.get(item.presentationId) ?? last.current))
}
