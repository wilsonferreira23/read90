import { useEffect, useRef, useState } from 'react'
import type { SpokenPart } from '../shared/api.ts'
import { call } from './client.ts'
import { hold } from './music.ts'
import { Button, bestVoice, onlyOne } from './ui.tsx'

/** Preferência deste Mac: quem parou a narração não a ouve sozinha na tela seguinte. */
const OFF = 'narration-off'
/** Trechos preparados à frente do que está tocando: cada um leva cerca de 1 s. */
const AHEAD = 3
const QUIET = 0.01

/** Início e fim do som, sem o silêncio que o sistema põe nas pontas. */
function bounds(b: AudioBuffer): [number, number] {
  const wave = b.getChannelData(0), pad = 0.03
  let from = 0, to = wave.length - 1
  while (from < to && Math.abs(wave[from]!) < QUIET) from++
  while (to > from && Math.abs(wave[to]!) < QUIET) to--
  return [Math.max(0, from / b.sampleRate - pad), Math.min(b.duration, to / b.sampleRate + pad)]
}

/** Toca os blocos em ordem, cada trecho na voz da sua língua. Devolve como parar. */
function narrate(blocks: SpokenPart[][], done: (failed: boolean) => void): () => void {
  const clips = blocks.flatMap((block, b) => block.map((p, i) => ({
    // Pontuação e hífen soltos na ponta do trecho seriam lidos como palavra.
    text: p.text.replace(/^[^\p{L}\p{N}]+/u, '').trim(), en: p.en,
    gap: i === 0 ? (b ? 0.6 : 0) : /[.:!?…]\W*$/u.test(block[i - 1]!.text) || /^\W*[.:]/u.test(p.text) ? 0.3 : 0.05,
  }))).filter((c) => /[\p{L}\p{N}]/u.test(c.text))
  const audio = new AudioContext(), ready: Promise<AudioBuffer>[] = []
  const voice = bestVoice(speechSynthesis.getVoices())?.name ?? null
  const release = hold()
  let live = true
  const end = (failed = false) => { if (live) { live = false; release(); void audio.close(); done(failed) } }
  const load = (i: number) => (ready[i] ??= call('speak', { text: clips[i]!.text, lang: clips[i]!.en ? 'en-US' : 'pt-BR', voice: clips[i]!.en ? voice : null })
    .then((r) => { if (!r.ok) throw new Error(r.message); return audio.decodeAudioData(r.data.slice().buffer) }))
  const play = async () => {
    let at = 0
    for (let i = 0; i < clips.length && live; i++) {
      for (let k = i; k < Math.min(i + AHEAD, clips.length); k++) load(k).catch(() => {})
      const buffer = await load(i)
      if (!live) return
      const [from, to] = bounds(buffer), source = audio.createBufferSource()
      source.buffer = buffer
      source.connect(audio.destination)
      at = Math.max(at + clips[i]!.gap, audio.currentTime + 0.02)
      source.start(at, from, to - from)
      at += to - from
    }
    setTimeout(end, Math.max(0, at - audio.currentTime) * 1000)
  }
  play().catch(() => end(true))
  return end
}

const sentenceBreaks = new Intl.Segmenter('en-US', { granularity: 'sentence' })
/** Trechos que a voz aceita (1000 caracteres): uma frase de cada vez, sem parar em "Mr." nem em "U.S.". */
export const spokenSentences = (paragraph: string) => [...sentenceBreaks.segment(paragraph)]
  .map((s) => s.segment).join('\u0000').replace(/\b(Mr|Mrs|Ms|Dr|St|Prof|[A-Z])\.(\s*)\u0000/g, '$1.$2').split('\u0000')
  .flatMap((s) => s.match(/\S[\s\S]{0,999}(?!\S)|\S{1000}/g) ?? [])
  .map((s) => ({ text: s.trimEnd(), en: true }))

/** Lê a tela em voz alta assim que ela abre. Com `label`, é um pedido à parte: não muda a preferência da narração. */
export function Narration({ blocks, auto = true, label }: { blocks: SpokenPart[][]; auto?: boolean; label?: string }) {
  const [on, setOn] = useState(false)
  const [failed, setFailed] = useState(false)
  const stop = useRef(() => {})
  const start = (asked: boolean) => {
    setFailed(false)
    setOn(true)
    stop.current = onlyOne(narrate(blocks, (bad) => { setOn(false); setFailed(bad && asked) }))
  }
  useEffect(() => {
    if (auto && !localStorage.getItem(OFF)) start(false)
    return () => stop.current()
    // Uma vez por tela: o texto não muda enquanto ela está aberta.
  }, [])
  const toggle = () => {
    if (on) { if (!label) localStorage.setItem(OFF, '1'); stop.current() }
    else { if (!label) localStorage.removeItem(OFF); start(true) }
  }
  return (
    <>
      <Button kind={label ? 'secondary' : 'text'} className="narrate" onClick={toggle}>{on ? (label ? 'Parar' : 'Parar narração') : label ?? 'Ouvir narração'}</Button>
      {failed && <span className="note" role="alert">Não foi possível ler em voz alta.</span>}
    </>
  )
}
