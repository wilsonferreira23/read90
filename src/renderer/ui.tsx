import { useEffect, useId, useRef } from 'react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import type { Assistance, Fraction, Modality } from '../shared/api.ts'
import type { Failure } from './client.ts'
import { hold } from './music.ts'

// ---------- Ícones ----------
const paths = {
  review: 'M5.6 16.8A15 15 0 0 1 34.6 17l.6 2-4.6-2.4M5 23a15.2 15.2 0 0 0 29.4 2.2',
  core: 'M8 6h24v28H8zM14 14h12M14 20h12M14 26h7',
  read: 'M20 9.6C16.6 6 8.6 4.6 1.8 7.2v24.6c6.4-2.4 13.8-1.6 18.2 2.6 4.4-4.2 11.8-5 18.2-2.6V7.2C31.4 4.6 23.4 6 20 9.6zM20 9.6v24.8',
  write: 'M4.2 35.8l.900-9.3L26.9 4.7c1.7-1.7 3.6-1.7 5.3 0l3.5 3.5c1.7 1.7 1.7 3.6 0 5.3L13.9 35.2zM23.2 8.6l8.4 8.4',
  arrow: 'M1.5 12h29M20.5 2l10 10-10 10',
  out: 'M2 18L18 2M5 2h13v13',
  check: 'M3 12.5l6 6L21 5.5',
  alert: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 7v6M12 16.8v.1',
  chevron: 'M6 9.5l6 6 6-6',
  clock: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 6.5V12l4 2.5',
  play: 'M9 6.2v11.6l9-5.8z',
  pause: 'M9 6.5v11M15 6.5v11',
  mic: 'M12 3.5a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0v-5a3 3 0 0 0-3-3zM5.8 11.5a6.2 6.2 0 0 0 12.4 0M12 17.7v3',
  music: 'M9 17.5V5.5l10-2v12M9 17.5a2.8 2.8 0 1 1-5.6 0 2.8 2.8 0 0 1 5.6 0zM19 15.5a2.8 2.8 0 1 1-5.6 0 2.8 2.8 0 0 1 5.6 0z',
  sound: 'M3.5 9.2v5.6h3.8l5.2 4.4V4.8L7.3 9.2zM16 9.2a4.2 4.2 0 0 1 0 5.6M18.8 6.4a8.2 8.2 0 0 1 0 11.2',
} as const
const boxes: Partial<Record<keyof typeof paths, string>> = { arrow: '0 0 32 24', out: '0 0 20 20', check: '0 0 24 24', alert: '0 0 24 24', clock: '0 0 24 24', sound: '0 0 24 24', music: '0 0 24 24', mic: '0 0 24 24', play: '0 0 24 24', pause: '0 0 24 24', chevron: '5 5 14 14' }

export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg className={`icon icon-${name}`} viewBox={boxes[name] ?? '0 0 40 40'} aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  )
}

/** Letra da logo oficial, copiada de design/logo.svg. */
export function Logo() {
  return (
    <svg className="logo" viewBox="0 0 569.9 600.2" aria-hidden="true">
      <path fillRule="evenodd" d="M0 2.2 L340.7 0 C441.7 0 520.9 60.2 520.9 159.4 C520.9 257.4 451.7 312 359.7 327.7 C387.3 352.8 403.8 384.7 426.2 416.4 L477.8 496.4 C502.5 534.6 528.2 569.7 569 592 L569.9 594.4 L569.9 600.2 L317.7 600.2 L317.7 596.9 C329.5 586.4 340.1 584.9 340.1 562.4 C340.1 544.4 330.7 531.5 323.8 516.4 L247.2 376.4 C238.7 366.1 226.2 330.4 189.7 332.5 L189.7 599.4 L110.6 530.8 L28.9 599.9 L28.9 76.4 C28.9 42.4 21.5 19.8 0 6.9 Z M189.7 45.2 L245.7 45 C326.1 42.9 367.9 83 367.9 159.4 C367.9 241.7 327 288.6 240.7 288.6 L189.7 288.6 Z" />
    </svg>
  )
}

export const Moon = () => <svg className="icon icon-gear" viewBox="0 0 32 32" aria-hidden="true"><path d="M26.5 19.3A11.3 11.3 0 1 1 12.7 5.5a8.9 8.9 0 0 0 13.8 13.8z" /></svg>
export const Sun = () => <svg className="icon icon-gear" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="5.4" /><path d="M16 3.5v3M16 25.5v3M3.5 16h3M25.5 16h3M7.2 7.2l2.1 2.1M22.7 22.7l2.1 2.1M7.2 24.8l2.1-2.1M22.7 9.3l2.1-2.1" /></svg>

export function Gear() {
  // Oito dentes arredondados, calculados uma vez.
  const d = Array.from({ length: 97 }, (_, i) => {
    const a = (i / 96) * Math.PI * 2
    const r = 12.9 + 1.55 * Math.tanh(2.6 * Math.cos(8 * a))
    return `${i ? 'L' : 'M'}${(16 + r * Math.sin(a)).toFixed(2)} ${(16 - r * Math.cos(a)).toFixed(2)}`
  }).join('')
  return (
    <svg className="icon icon-gear" viewBox="0 0 32 32" aria-hidden="true">
      <path d={`${d}z`} /><circle cx="16" cy="16" r="4.4" />
    </svg>
  )
}

// ---------- Controles ----------
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'primary' | 'secondary' | 'text' }
export function Button({ kind = 'text', onClick, ...rest }: ButtonProps) {
  // O segundo clique de um duplo clique cairia no botão da tela seguinte.
  return <button type="button" {...rest} className={`btn ${kind} ${rest.className ?? ''}`} onClick={(e) => { if (e.detail < 2) onClick?.(e) }} />
}

/** Da mais natural para a básica. As de cima só existem se a pessoa baixar nos Ajustes do Mac. */
const VOICES = ['Ava', 'Zoe', 'Evan', 'Nathan', 'Joelle', 'Noelle', 'Allison', 'Susan', 'Tom', 'Samantha']
export function bestVoice(all: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const local = all.filter((v) => v.localService && v.lang === 'en-US')
  const rank = (v: SpeechSynthesisVoice) => {
    const at = VOICES.findIndex((n) => v.name.startsWith(n)), id = `${v.name} ${v.voiceURI}`
    return (at < 0 ? VOICES.length : at) + (/premium/i.test(id) ? 0 : /enhanced|aprimorad|melhorad/i.test(id) ? 20 : 40)
  }
  const best = local.toSorted((a, b) => rank(a) - rank(b))[0]
  return best && rank(best) < 40 + VOICES.length ? best : local.find((v) => v.default) ?? null
}

/** Lê em voz alta com a voz do próprio Mac: nada sai pela rede e nada toca sem clique. */
/** Um som por vez: começar outro para o que estiver tocando. */
let hush = () => {}
export const onlyOne = (stop: () => void) => { speechSynthesis.cancel(); hush(); return (hush = stop) }

export function Speak({ text }: { text: string }) {
  useEffect(() => {
    // A primeira consulta só pede a lista; ela chega depois.
    speechSynthesis.getVoices()
    return () => speechSynthesis.cancel()
  }, [text])
  const say = () => {
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'en-US'
    u.voice = bestVoice(speechSynthesis.getVoices())
    u.rate = 0.9
    u.onend = u.onerror = onlyOne(hold())
    speechSynthesis.speak(u)
  }
  return <button type="button" className="speak" aria-label={/\s/.test(text) ? 'Ouvir a frase' : 'Ouvir a palavra'} onClick={say}><Icon name="sound" /></button>
}

/** <dialog> nativo: prende o foco, fecha com Esc e devolve o foco a quem abriu. */
export function Dialog({ title, onClose, children }: { title: string; onClose(): void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const opener = document.activeElement
    const el = ref.current!
    el.showModal()
    return () => {
      el.close()
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus()
    }
  }, [])
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose() }}>
      <h2 id={id} tabIndex={-1} autoFocus>{title}</h2>
      {children}
    </dialog>
  )
}

export function ErrorNote({ error, onRetry }: { error: Failure | null; onRetry?: () => void }) {
  if (!error) return null
  return (
    <div className="error" role="alert">
      <Icon name="alert" />
      <p>{error.message}{error.errorCode !== 'DAY_CLOSED' && <> <span className="code">Código {error.errorCode}</span></>}</p>
      {onRetry && error.retryable && <Button onClick={onRetry}>Tentar de novo</Button>}
    </div>
  )
}

/** Título que recebe o foco quando a tela troca. */
export function Title({ children, focus = true }: { children: ReactNode; focus?: boolean }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (focus) ref.current?.focus({ preventScroll: true })
  }, [focus])
  return <h1 ref={ref} tabIndex={-1}>{children}</h1>
}

export function Bar({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0
  return (
    <div className="bar" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.min(value, max)}>
      <span style={{ width: `${pct}%` }} />
    </div>
  )
}

// ---------- Formatos ----------
export const modalityLabel: Record<Modality, string> = { READ: 'Leitura', WRITE: 'Escrita' }
export const assistanceLabel: Record<Assistance, string> = {
  H0: 'Sem ajuda', H1: 'Com uma pista', H2: 'Com pista de estrutura', H3: 'Com exemplo parecido', H4: 'Com a resposta à vista',
}
export const minutes = (m: number) => {
  const n = Math.round(m)
  return n < 60 ? `${n} min` : `${Math.floor(n / 60)}h${n % 60 ? String(n % 60).padStart(2, '0') : ''}`
}
/** Aceita data local (YYYY-MM-DD) ou instante ISO. */
export const date = (s: string) => {
  const d = new Date(s.length === 10 ? `${s}T12:00:00` : s)
  return Number.isNaN(d.getTime()) ? s : d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' }).replaceAll(' de ', ' ')
}
/** §11: abaixo de 5 só a fração; sem denominador, traço. */
export const rate = ({ hit, n }: Fraction) => (n === 0 ? '—' : n < 5 ? `${hit} de ${n}` : `${Math.round((hit / n) * 100)}% (${hit} de ${n})`)
/** Reteste vem com ordinal 120 e manutenção com 0; nenhum dos dois é dia da jornada. */
export const dayLabel = (ordinal: number) => (ordinal > 90 ? 'Reteste' : ordinal < 1 ? 'Revisão' : `Dia ${ordinal}`)
export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
