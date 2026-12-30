import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { call } from '../client.ts'
import type { Failure } from '../client.ts'
import { ErrorNote, Icon, Title } from '../ui.tsx'

const SOURCE = 'https://educapes.capes.gov.br/handle/capes/564131', LICENSE = 'https://creativecommons.org/licenses/by-nc/3.0/br/'
/** Gravações em português do IFCE, encurtadas para a pausa (docs/LICENCAS.md). */
const meditations = [
  { name: 'Respiração', time: '5:00', src: new URL('../audio/respiracao.mp3', import.meta.url).href },
  { name: 'Dentro e fora', time: '4:59', src: new URL('../audio/dentro-e-fora.mp3', import.meta.url).href },
  { name: 'Relaxar o corpo', time: '5:00', src: new URL('../audio/relaxar.mp3', import.meta.url).href },
] as const

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/** Linhas de um jardim de areia: cada volta é um círculo levemente torto, e a torção gira aos poucos de uma para a outra. */
const RINGS = 36
const ring = (i: number) => {
  const wave = 1.5 + i * 0.35, turn = i * 0.16
  return `M${Array.from({ length: 120 }, (_, k) => {
    const a = (k / 120) * 2 * Math.PI, r = 132 + i * 13 + wave * (Math.sin(3 * a + turn) + 0.6 * Math.sin(5 * a - turn * 1.7))
    return `${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`
  }).join('L')}Z`
}
const garden = (
  <svg className="garden" preserveAspectRatio="xMidYMid slice" viewBox="-600 -600 1200 1200" aria-hidden="true">
    <defs><radialGradient id="glow"><stop offset="0.35" /><stop offset="1" stopOpacity="0" /></radialGradient></defs>
    <circle r="150" fill="url(#glow)" />
    {Array.from({ length: RINGS }, (_, i) => <path key={i} d={ring(i)} style={{ opacity: 0.85 * (1 - i / RINGS) ** 1.4, transitionDelay: `${i * 45}ms` }} />)}
  </svg>
)

/** Quatro segundos enchendo e seis esvaziando. Conta as meias respirações: par é inspirar. */
function useBreath(): number {
  const [half, setHalf] = useState(-1)
  useEffect(() => {
    const t = setTimeout(() => setHalf(half + 1), half < 0 ? 100 : half % 2 ? 6000 : 4000)
    return () => clearTimeout(t)
  }, [half])
  return half
}

export function Break({ minutes: planned, startedAt, kind, ordinal, error, children }: { minutes: number; startedAt: string; kind: 'move' | 'calm'; ordinal: number; error: Failure | null; children: ReactNode }) {
  const [now, setNow] = useState(Date.now)
  const [playing, setPlaying] = useState(false)
  const half = useBreath()
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const s = Math.max(0, Math.floor((now - Date.parse(startedAt)) / 1000))
  const timer = <p className="timer" role="timer">{clock(s)}</p>
  const m = meditations[ordinal % meditations.length]!
  const inhale = half % 2 === 0
  const cue = inhale ? 'Inspire' : 'Solte o ar'
  return (
    <section className="column page pause">
      <div className="pause-top"><Title>Intervalo</Title>{kind === 'calm' && timer}</div>
      <p className="lead">{s < planned * 60 || playing ? `Pausa de ${planned} minutos, fora do tempo de treino.` : 'O intervalo terminou.'}</p>
      <div className={`stage ${inhale ? 'in' : ''}`}>
        {garden}
        {/* Tocando, quem guia é a voz. */}
        {kind === 'move' ? timer : !playing && <p key={cue} className="cue" aria-hidden="true"><b>{cue}</b></p>}
      </div>
      {kind === 'move' ? <p className="stand">Levante, beba água e ande um pouco.</p> : <Meditation {...m} playing={playing} onPlaying={setPlaying} />}
      {children}
      {kind === 'calm' && (
        <p className="note">
          Lia Rocco e Patrícia Lima, <button type="button" className="link" onClick={() => void call('openExternal', { url: SOURCE })}>IFCE</button>, versão reduzida. <button type="button" className="link" onClick={() => void call('openExternal', { url: LICENSE })}>CC BY-NC 3.0 BR</button>.
        </p>
      )}
      <ErrorNote error={error} />
    </section>
  )
}

/** Uma por treino, em rodízio. Só toca com clique e para ao sair da tela. */
function Meditation({ name, time, src, playing, onPlaying }: (typeof meditations)[number] & { playing: boolean; onPlaying(on: boolean): void }) {
  const audio = useRef<HTMLAudioElement>(null)
  const [at, setAt] = useState(0)
  const [failed, setFailed] = useState(false)
  const toggle = () => {
    setFailed(false)
    if (playing) audio.current!.pause()
    else audio.current!.play().catch((e: Error) => { if (e.name !== 'AbortError') setFailed(true) })
  }
  return (
    <>
      <div className="player">
        <audio ref={audio} src={src} preload="none" onPlay={() => onPlaying(true)} onPause={() => onPlaying(false)} onEnded={() => { onPlaying(false); setAt(0) }} onTimeUpdate={(e) => setAt(e.currentTarget.currentTime)} />
        <button type="button" className="play" aria-label={playing ? 'Pausar meditação' : 'Ouvir meditação'} onClick={toggle}>
          <svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30.5" /><circle className="done" cx="32" cy="32" r="30.5" pathLength="1" strokeDasharray={`${at / (audio.current?.duration || Infinity)} 1`} /></svg>
          <Icon name={playing ? 'pause' : 'play'} />
        </button>
        <p>{name}<small>{at ? `${clock(at)} de ${time}` : `Meditação guiada, ${time}`}</small></p>
      </div>
      {failed && <p className="problem" role="alert">Não foi possível tocar a meditação. O treino continua normal.</p>}
    </>
  )
}
