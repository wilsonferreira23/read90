// Voz do próprio Mac, pelo comando `say`: a página não enxerga as vozes da Siri, e ele sim. Nada sai pela rede.
import { execFile } from 'node:child_process'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export type Speech = { text: string; lang: 'pt-BR' | 'en-US'; voice: string | null }
/** Voz 2 da Siri; quem não a tem ouve a Luciana, que vem com o macOS. */
const PORTUGUESE = ['com.apple.siri.natural.Sandra', 'Luciana']
const KEEP = 200

const record = (voice: string, slow: boolean, text: string, path: string) => new Promise<void>((resolve, reject) => {
  const child = execFile('/usr/bin/say', ['-v', voice, ...(slow ? ['-r', '150'] : []), '-o', path, '--file-format=WAVE', '--data-format=LEI16@22050', '-f', '-'], { timeout: 15_000 }, e => (e ? reject(e) : resolve()))
  child.stdin!.on('error', () => {})
  // Colchetes duplos são comandos de fala para o `say`.
  child.stdin!.end(text.replace(/\[\[|\]\]/g, ''))
})

export function createSpeech(): (s: Speech) => Promise<Uint8Array> {
  const kept = new Map<string, Promise<Uint8Array>>()
  const make = async ({ text, lang, voice }: Speech) => {
    const dir = await mkdtemp(join(tmpdir(), 'read90-voz-')), path = join(dir, 'fala.wav')
    try {
      const voices = lang === 'pt-BR' ? PORTUGUESE : [...(voice ? [voice] : []), 'Samantha']
      for (const [i, v] of voices.entries()) {
        try { await record(v, lang === 'en-US', text, path); break } catch (e) { if (i === voices.length - 1) throw e }
      }
      return new Uint8Array(await readFile(path))
    } finally { await rm(dir, { recursive: true, force: true }) }
  }
  return s => {
    const key = JSON.stringify([s.lang, s.voice, s.text])
    let wav = kept.get(key)
    if (!wav) {
      if (kept.size >= KEEP) kept.clear()
      kept.set(key, wav = make(s))
      wav.catch(() => kept.delete(key))
    }
    return wav
  }
}
