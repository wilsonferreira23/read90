// Adaptado de EasyUI (UnfoldAccordion, StretchSwitch, combobox), © 2026 Suraj Maurya, licença MIT em docs/licencas/easyui.txt.
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { ComponentProps, KeyboardEvent, ReactNode } from 'react'
import { composing } from './screens/Passage.tsx'
import { Icon } from './ui.tsx'

/** <details> nativo: a linha inteira abre, e a seta gira junto com a altura. */
export function Disclosure({ title, children, ...rest }: { title: ReactNode; children: ReactNode } & Omit<ComponentProps<'details'>, 'title'>) {
  return (
    <details {...rest}>
      <summary>{title}<Icon name="chevron" /></summary>
      {children}
    </details>
  )
}

/** Linha de Preferências: rótulo, estado e, se couber, uma ação. Sem conteúdo, não abre nem mostra seta. */
export function PrefRow({ title, value = '', action, open, children, foot }: { foot?: ReactNode; title: string; value?: string; action?: ReactNode; open?: boolean; children?: ReactNode }) {
  const row = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    if (!open || !row.current) return
    row.current.open = true
    row.current.querySelector('summary')!.focus()
  }, [open])
  return (
    <div className="pref">
      {children ? (
        // O mesmo nome em todas faz o navegador manter só uma aberta.
        <details name="preferencias" ref={row}>
          <summary><h2>{title}</h2>{!action && value && <span className="value">{value}</span>}{action && <span className="sr">{value}</span>}<Icon name="chevron" /></summary>
          <div className="body">{children}</div>
        </details>
      ) : <div className="still"><h2>{title}</h2></div>}
      {/* Fora do summary: um controle dentro de outro não funciona com leitor de tela. */}
      {action && <div className="aside">{value && <span className="value" aria-hidden={!!children}>{value}</span>}{action}</div>}
      {foot}
    </div>
  )
}

export function Switch({ label, note, checked, disabled, onChange }: { label: string; note?: string; checked: boolean; disabled?: boolean; onChange(value: boolean): void }) {
  const id = useId()
  return (
    <label className="switch">
      <span><span id={id}>{label}</span>{note && <small id={`${id}n`}>{note}</small>}</span>
      <input type="checkbox" role="switch" aria-labelledby={id} aria-describedby={note && `${id}n`} checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
    </label>
  )
}

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const zoneName = (z: string) => z.replaceAll('_', ' ')
const offset = (z: string) => {
  try {
    return new Intl.DateTimeFormat('en-US', { timeZone: z, timeZoneName: 'shortOffset' }).formatToParts().find((p) => p.type === 'timeZoneName')!.value.replace('-', '−')
  } catch { return '' }
}
const ROW = 44
const reveal = (el: HTMLElement | null) => el?.scrollIntoView({ block: 'nearest' })

/** Lista com busca no padrão combobox da ARIA: o foco fica no campo e as setas movem o destaque. */
export function ZonePicker({ id, value, onChange }: { id: string; value: string; onChange(zone: string): void }) {
  const [query, setQuery] = useState<string | null>(null)
  const [at, setAt] = useState(0)
  const list = useRef<HTMLUListElement>(null)
  const open = query !== null
  const zones = useMemo(() => (open ? [...new Set([value, ...Intl.supportedValuesOf('timeZone')])].sort().map((z) => ({ z, name: zoneName(z), offset: offset(z) })) : []), [open, value])
  const words = plain(query ?? '').split(/\s+/)
  const found = zones.filter((o) => words.every((w) => plain(`${o.name} ${o.offset.replace('−', '-')}`).includes(w)))

  const move = (i: number) => {
    setAt(i)
    const el = list.current
    if (el) el.scrollTop = Math.min(Math.max(el.scrollTop, (i + 1) * ROW - el.clientHeight), i * ROW)
  }
  const start = () => {
    if (open) return
    setQuery('')
    const i = [...new Set([value, ...Intl.supportedValuesOf('timeZone')])].sort().indexOf(value)
    requestAnimationFrame(() => move(i))
  }
  const close = () => setQuery(null)
  const pick = (z: string) => { onChange(z); close() }
  const keys = (e: KeyboardEvent) => {
    if (composing(e)) return
    const step = { ArrowDown: 1, ArrowUp: -1, PageDown: 5, PageUp: -5 }[e.key]
    if (step) {
      e.preventDefault()
      if (!open) start()
      else if (found.length) move(Math.min(Math.max(at + step, 0), found.length - 1))
    } else if (open && e.key === 'Enter') {
      e.preventDefault()
      if (found[at]) pick(found[at].z)
    } else if (open && e.key === 'Escape') {
      e.preventDefault()
      close()
    }
  }
  return (
    <div className="picker">
      <input id={id} role="combobox" aria-expanded={open} aria-controls={`${id}-list`} aria-autocomplete="list" aria-activedescendant={open && found[at] ? `${id}-${at}` : undefined}
        autoComplete="off" spellCheck={false} value={query || (open ? '' : zoneName(value))} placeholder={zoneName(value)}
        onClick={start} onKeyDown={keys} onBlur={close} onChange={(e) => { setQuery(e.target.value); setAt(0); if (list.current) list.current.scrollTop = 0 }} />
      <Icon name="chevron" />
      {open && (
        // O clique não tira o foco do campo.
        <div className="popup" ref={reveal} onMouseDown={(e) => e.preventDefault()}>
          <ul ref={list} id={`${id}-list`} role="listbox" aria-label="Fusos horários" tabIndex={-1}>
            {found.length > 0 && <li className="glide" role="presentation" style={{ translate: `0 ${at * ROW}px` }} />}
            {found.map((o, i) => (
              <li key={o.z} id={`${id}-${i}`} role="option" aria-selected={o.z === value} onMouseMove={() => { if (at !== i) setAt(i) }} onClick={() => pick(o.z)}>
                <span>{o.name}</span>{o.z === value && <Icon name="check" />}<span className="offset">{o.offset}</span>
              </li>
            ))}
          </ul>
          <p role="status" className={found.length ? 'sr' : 'note'}>{found.length ? `${found.length} fusos` : 'Nenhum fuso encontrado.'}</p>
        </div>
      )}
    </div>
  )
}
