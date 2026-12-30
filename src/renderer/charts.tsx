// Adaptado de EasyUI (InteractiveAreaChart, BarChart, ActivityHeatmap, DirectionalTooltip), © 2026 Suraj Maurya, licença MIT em docs/licencas/easyui.txt.
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { KeyboardEvent, ReactNode, RefObject } from 'react'
import { flushSync } from 'react-dom'
import type { Modality, ProgressView, Rate, SummaryView } from '../shared/api.ts'
import { Disclosure } from './controls.tsx'
import { date, dayLabel, minutes, modalityLabel, plural, rate } from './ui.tsx'

const modalities = ['READ', 'WRITE'] as const
const milestones = [1, 7, 14, 21, 30, 45, 60, 75, 90]
export const reasons: Record<string, string> = { budget: 'Tempo cumprido', complete: 'Conteúdo coberto', reduced: 'Carga reduzida', maintained: 'Só revisão', exhausted: 'Atividades esgotadas' } satisfies Record<SummaryView['completionReason'], string>

/** Leitura é círculo azul; escrita, quadrado preto. Nunca só a cor. */
const Mark = ({ m }: { m: Modality }) => <i className={`mark ${m}`} aria-hidden="true" />
export const Key = () => <p className="key">{modalities.map((m) => <span key={m}><Mark m={m} />{modalityLabel[m]}</span>)}</p>

function useWidth(): [RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement>(null)
  const [width, set] = useState(0)
  // O observador avisa antes da pintura; aplicar na hora evita um quadro na largura errada.
  useLayoutEffect(() => {
    const seen = new ResizeObserver(([e]) => flushSync(() => set(e!.contentRect.width)))
    seen.observe(ref.current!)
    return () => seen.disconnect()
  }, [])
  return [ref, width]
}

const large = matchMedia('(min-width: 1024px)')
const useWide = () => useSyncExternalStore((f) => { large.addEventListener('change', f); return () => large.removeEventListener('change', f) }, () => large.matches)

/** Alinhada à esquerda no começo do gráfico e à direita no fim: nunca sai da coluna. */
function Tip({ x, y, width, live, children }: { x: number; y: number; width: number; live?: boolean; children: ReactNode }) {
  return <div className="tip" role={live ? 'status' : undefined} aria-hidden={!live} style={{ left: x, top: y, translate: `${(-x / width) * 100}% calc(-100% - 12px)` }}>{children}</div>
}

// ---------- Avaliações ----------
const TOP = 16, AXIS = 40, TAIL = 104
type Box = { x: number; y: number; w: number; h: number }
const hits = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

export function Assessments({ rows }: { rows: ProgressView['assessments'] }) {
  const [box, width] = useWidth()
  const wide = useWide()
  const BASE = TOP + (wide ? 240 : 200), H = BASE + 40
  const [on, setOn] = useState<number | null>(null)
  const last = Math.max(90, ...rows.map((r) => r.ordinal))
  const x = (o: number) => AXIS + ((o - 1) / (last - 1)) * (width - AXIS - TAIL)
  const y = (s: number) => BASE - (s / 100) * (BASE - TOP)
  const days = [...new Set(rows.map((r) => r.ordinal))].sort((a, b) => a - b)
  const series = modalities.map((m) => ({ m, rows: rows.filter((r) => r.modality === m).sort((a, b) => a.ordinal - b.ordinal) }))

  // A linha só une avaliações seguidas com nota. Falta, espera ou reteste interrompem.
  const joined = (a: ProgressView['assessments'][number], b: ProgressView['assessments'][number]) =>
    a.score !== null && b.score !== null && b.ordinal <= 90 && !milestones.some((d) => d > a.ordinal && d < b.ordinal)
  const taken: Box[] = rows.map((r) => ({ x: x(r.ordinal) - 6, y: (r.score === null ? BASE : y(r.score)) - 6, w: 12, h: 12 }))
  const waits = rows.filter((r) => r.score === null)
  const lastWait = Math.max(...waits.map((r) => r.ordinal))
  if (waits.length) taken.push({ x: x(lastWait) + 12, y: BASE - 22, w: 88, h: 20 })
  const names = series.flatMap(({ m, rows: own }) => {
    const end = own.findLast((r) => r.score !== null)
    if (!end) return []
    const text = `${modalityLabel[m]} ${Math.round(end.score!)}`, w = text.length * 8.6, px = x(end.ordinal), py = y(end.score!)
    const other = rows.find((r) => r.ordinal === end.ordinal && r.modality !== m)?.score ?? null
    const side = other !== null && other > end.score! ? 1 : -1
    // Ao lado do ponto; se encostar em outro ponto ou nome, sobe ou desce o mínimo.
    const spot = [0, 10, 20, 28].flatMap((d) => [d * side, -d * side]).map((d) => ({ x: px + 12, y: py + d - 10, w, h: 20 })).find((b) => b.y > 0 && b.y + b.h <= BASE && !taken.some((t) => hits(b, t)))
      ?? { x: px + 12, y: py - 10, w, h: 20 }
    taken.push(spot)
    return [{ m, text, ...spot }]
  })
  const near = (px: number) => days.reduce<number | null>((a, d) => (a === null || Math.abs(x(d) - px) < Math.abs(x(a) - px) ? d : a), null)
  const keys = (e: KeyboardEvent) => {
    const i = on === null ? -1 : days.indexOf(on)
    const to = { ArrowRight: i + 1, ArrowLeft: i < 0 ? days.length - 1 : i - 1, Home: 0, End: days.length - 1 }[e.key]
    if (e.key === 'Escape') setOn(null)
    if (to === undefined || !days.length) return
    e.preventDefault()
    setOn(days[Math.min(Math.max(to, 0), days.length - 1)]!)
  }
  const shown = rows.filter((r) => r.ordinal === on)
  const said = series.map(({ m, rows: own }) => `${modalityLabel[m]}: ${own.map((r) => `${dayLabel(r.ordinal).toLowerCase()}, ${r.score === null ? (r.waiting ? 'aguardando correção' : 'sem nota') : Math.round(r.score)}`).join('; ') || 'sem avaliações'}`).join('. ')

  return (
    <div className="chart" ref={box}>
      <svg width={width} height={H} role="img" aria-label={`Média de 0 a 100 por avaliação. ${said}.`} tabIndex={days.length ? 0 : undefined}
        onKeyDown={keys} onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) setOn(days.at(-1) ?? null) }} onBlur={() => setOn(null)}
        onPointerMove={(e) => setOn(near(e.clientX - e.currentTarget.getBoundingClientRect().left))} onPointerLeave={() => setOn(null)}>
        <rect width={width} height={H} fill="transparent" />
        {[0, 50, 100].map((s) => <g key={s}><line className="grid" x1={AXIS} x2={width} y1={y(s)} y2={y(s)} /><text x={0} y={y(s)} dominantBaseline="central">{s}</text></g>)}
        {/* Em janela estreita, o 21 encosta no 14. */}
        {milestones.filter((d) => d !== 21 || x(21) - x(14) >= 24).map((d) => <text key={d} x={x(d)} y={BASE + 28} textAnchor="middle">{d}</text>)}
        {last > 90 && <text x={x(last)} y={BASE + 28} textAnchor="middle">Reteste</text>}
        {on !== null && <line className="cursor" x1={x(on)} x2={x(on)} y1={TOP - 8} y2={BASE} />}
        {series.map(({ m, rows: own }) => own.slice(1).map((r, i) => joined(own[i]!, r) && <line key={`${m}${r.ordinal}`} className={`line ${m}`} x1={x(own[i]!.ordinal)} y1={y(own[i]!.score!)} x2={x(r.ordinal)} y2={y(r.score!)} />))}
        {series.map(({ m, rows: own }) => own.map((r) => {
          const cx = x(r.ordinal), cy = r.score === null ? BASE : y(r.score), c = `point ${m} ${r.score === null ? 'open' : ''}`
          return m === 'READ' ? <circle key={`${m}${r.ordinal}`} className={c} cx={cx} cy={cy} r={5} /> : <rect key={`${m}${r.ordinal}`} className={c} x={cx - 4.5} y={cy - 4.5} width={9} height={9} rx={1} />
        }))}
        {waits.length > 0 && <text x={x(lastWait) + 12} y={BASE - 12} dominantBaseline="central">{waits.some((r) => r.ordinal === lastWait && r.waiting) ? 'aguardando' : 'sem nota'}</text>}
        {names.map((n) => <text key={n.m} className="name" x={n.x} y={n.y + 10} dominantBaseline="central">{n.text}</text>)}
      </svg>
      {on !== null && (
        <Tip x={x(on)} y={Math.min(...shown.map((r) => (r.score === null ? BASE : y(r.score))))} width={width} live>
          <span>{dayLabel(on)}, {date(shown[0]!.date)}</span>
          {shown.map((r) => <p key={r.modality}><Mark m={r.modality} /><b>{r.score === null ? (r.waiting ? 'Aguardando' : 'Sem nota') : Math.round(r.score)}</b><span>{r.judged} de {r.total} respostas corrigidas</span></p>)}
        </Tip>
      )}
    </div>
  )
}

// ---------- Sua semana ----------
/** Uma linha por semana do programa; semana sem dado interrompe. */
export function Spark({ values, m, label }: { values: (number | null)[]; m: Modality; label: string }) {
  const [box, width] = useWidth()
  const own = values.filter((v) => v !== null), high = Math.max(...own), mid = (Math.min(...own) + high) / 2
  // Faixa mínima de 20% do valor (pelo menos 10): variação pequena não vira ladeira.
  const span = Math.max(high - Math.min(...own), 0.2 * high, 10)
  const x = (i: number) => (values.length > 1 ? 5 + (i / (values.length - 1)) * (width - 10) : 5)
  const y = (v: number) => 16 - ((v - mid) / span) * 22
  return (
    <div className="chart spark" ref={box}>
      <svg width={width} height={32} role="img" aria-label={label}>
        {values.map((v, i) => v !== null && values[i - 1] != null && <line key={i} className={`line ${m}`} x1={x(i - 1)} y1={y(values[i - 1]!)} x2={x(i)} y2={y(v)} />)}
        {values.map((v, i) => v !== null && (m === 'READ' ? <circle key={i} className={`point ${m}`} cx={x(i)} cy={y(v)} r={4} /> : <rect key={i} className={`point ${m}`} x={x(i) - 3.5} y={y(v) - 3.5} width={7} height={7} rx={1} />))}
      </svg>
    </div>
  )
}

// ---------- 90 treinos ----------
export const JourneyKey = ({ reduced }: { reduced: boolean }) => <p className="key"><span><i className="day" />Feito</span>{reduced && <span><i className="day half" />Carga reduzida</span>}<span><i className="day todo" />A fazer</span></p>

export function Journey({ days, disabled, onOpen }: { days: ProgressView['days']; disabled: boolean; onOpen(sessionId: string): void }) {
  const [box, width] = useWidth()
  const done = new Map(days.filter((d) => d.ordinal >= 1 && d.ordinal <= 90).map((d) => [d.ordinal, d]))
  const order = [...done.keys()].sort((a, b) => a - b)
  const [at, setAt] = useState<number | null>(null)
  const [tip, setTip] = useState<{ ordinal: number; x: number; y: number } | null>(null)
  // Uma parada de Tab para a faixa inteira; as setas andam entre os treinos feitos.
  const stop = at !== null && done.has(at) ? at : order.at(-1)
  const keys = (e: KeyboardEvent) => {
    if (stop === undefined) return
    const i = order.indexOf(stop)
    const to = { ArrowRight: order[i + 1], ArrowLeft: order[i - 1], ArrowDown: order.findLast((o) => o > stop && o <= stop + 30), ArrowUp: order.find((o) => o < stop && o >= stop - 30), Home: order[0], End: order.at(-1) }[e.key]
    if (e.key === 'Escape') setTip(null)
    if (!/^(Arrow|Home|End)/.test(e.key)) return
    e.preventDefault()
    if (to !== undefined) document.getElementById(`day-${done.get(to)!.sessionId}`)?.focus()
  }
  const show = (ordinal: number, el: HTMLElement) => setTip({ ordinal, x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop })
  const reduced = order.filter((o) => done.get(o)!.reason === 'reduced').length
  const now = tip && done.get(tip.ordinal)
  return (
    <div className="chart">
      <div className="strip" ref={box} role="group" aria-label={`${order.length} de 90 treinos feitos, ${reduced} com carga reduzida`} onKeyDown={keys} onPointerLeave={() => setTip(null)}>
        {Array.from({ length: 90 }, (_, i) => i + 1).map((o) => {
          const d = done.get(o)
          return d ? (
            <button key={o} type="button" id={`day-${d.sessionId}`} className={d.reason === 'reduced' ? 'half' : ''} tabIndex={o === stop ? 0 : -1} aria-disabled={disabled}
              aria-label={`${dayLabel(o)}, ${date(d.date)}, ${minutes(d.activeMinutes)}, ${reasons[d.reason] ?? d.reason}`}
              onClick={() => { if (!disabled) onOpen(d.sessionId) }} onPointerEnter={(e) => show(o, e.currentTarget)} onFocus={(e) => { setAt(o); show(o, e.currentTarget) }} onBlur={() => setTip(null)} />
          ) : <span key={o} onPointerEnter={() => setTip(null)} />
        })}
        {tip && now && <Tip x={tip.x} y={tip.y + 4} width={width}><b>{dayLabel(tip.ordinal)}</b><span>{date(now.date)}, {minutes(now.activeMinutes)}</span><span>{reasons[now.reason] ?? now.reason}</span></Tip>}
      </div>
    </div>
  )
}

// ---------- Prática ----------
/** Barra e porcentagem só a partir de 5 respostas. */
export function Practice({ rows }: { rows: ProgressView['practice'] }) {
  const cell = (m: Modality, r: Rate) => (
    <p key={m}><Mark m={m} /><span className="sr">{modalityLabel[m]}: </span>
      {r.n >= 5 ? <i className="track" aria-hidden="true"><i className={m} style={{ width: `${(r.hit / r.n) * 100}%` }} /></i> : <i />}
      <span>{rate(r)}</span></p>
  )
  const row = (k: 'autonomy' | 'h0' | 'help' | 'transfer' | 'retention') => {
    const notes = [...new Set(rows.map((x) => x[k].note).filter(Boolean))]
    return <div key={k}><dt>{rows[0]?.[k].label}{notes.map((n) => <small key={n}>{n}</small>)}</dt><dd>{rows.map((x) => cell(x.modality, x[k]))}</dd></div>
  }
  return (
    <>
      <dl className="practice">{(['autonomy', 'h0', 'help'] as const).map(row)}</dl>
      <Disclosure title="Mais indicadores">
        <dl className="practice">
          {(['transfer', 'retention'] as const).map(row)}
          <div><dt>Habilidades independentes</dt><dd>{rows.map((x) => <p key={x.modality}><Mark m={x.modality} /><span className="sr">{modalityLabel[x.modality]}: </span><i /><span>{x.independentUnits}</span></p>)}</dd></div>
        </dl>
      </Disclosure>
    </>
  )
}

// ---------- Palavras ----------
export function Words({ introduced, consolidated, due }: { introduced: number; consolidated: number; due: number }) {
  return (
    <div className="words">
      <i className="track" aria-hidden="true"><i className="WRITE" style={{ width: `${introduced ? (consolidated / introduced) * 100 : 0}%` }} /></i>
      <p><span>{plural(consolidated, 'consolidada', 'consolidadas')}</span><span>{due} para revisar</span><span>{plural(introduced, 'apresentada', 'apresentadas')}</span></p>
    </div>
  )
}

export function Checks({ checks }: { checks: ProgressView['vocabulary']['checks'] }) {
  return (
    <ul className="checks">
      {[2, 32, 62, 89].map((o) => {
        const c = checks.find((k) => k.ordinal === o)
        return (
          <li key={o}>
            <h3>{dayLabel(o)}</h3>
            <p className="six" aria-hidden="true">{Array.from({ length: c?.result.n || 6 }, (_, i) => <i key={i} className={c && i < c.result.hit ? 'mark READ' : `mark READ open${c ? '' : ' todo'}`} />)}</p>
            {c ? <p>{c.result.hit} de {c.result.n}<small>{date(c.date)}</small><small>{c.words} palavras</small></p> : <p className="note">A fazer</p>}
          </li>
        )
      })}
    </ul>
  )
}
