// Música de fundo do treino: o arquivo do aluno, em repetição. Cala enquanto alguém segura o silêncio (narração, áudio, ditado).
/** Preferências deste Mac. Sem escolha, a música vem ligada. */
const OFF = 'music-off', LEVEL = 'music-level', AT = 'music-at'
export const musicOn = () => !localStorage.getItem(OFF)
/** Posição do controle, de 0 a 1. Até a 2.11, 'music-volume' guardava o volume direto: vale enquanto não há escolha nova, no mesmo nível. */
export const musicLevel = () => Number(localStorage.getItem(LEVEL) ?? Math.sqrt(Number(localStorage.getItem('music-volume') ?? 0.5) / 2))
/** Do silêncio ao dobro do arquivo, com passo fino no volume baixo. */
const loudness = () => 2 * musicLevel() ** 2

let player: HTMLAudioElement | null = null
/** null enquanto carrega; false sem arquivo ou ilegível. */
let there: boolean | null = null
let playing = false
let holds = 0
let sound: AudioContext | null = null
/** Volume acima do arquivo. Sem ele, vale o do próprio reprodutor, que vai só até 1. */
let gain: GainNode | null = null
/** O limitador do navegador sobe tudo em 1,7 dB por conta própria: o ganho desconta. */
const LIMIT = { threshold: -3, knee: 0, ratio: 20, attack: 0.001, release: 0.1 }
const MAKEUP = 10 ** (0.6 * -LIMIT.threshold * (1 - 1 / LIMIT.ratio) / 20)
const watchers = new Set<(there: boolean) => void>()

function found(value: boolean) {
  there = value
  watchers.forEach((w) => w(value))
  sync()
}

function load() {
  if (player) return
  const audio = (player = new Audio())
  audio.loop = true
  audio.preload = 'metadata'
  // Retoma de onde parou, também depois de fechar o app.
  audio.onloadedmetadata = () => { audio.currentTime = Number(localStorage.getItem(AT)) || 0; found(true) }
  audio.onerror = () => found(false)
  audio.ontimeupdate = () => localStorage.setItem(AT, String(audio.currentTime))
  audio.src = 'musica.m4a'
}

function setLoudness() {
  if (gain) gain.gain.value = loudness() / MAKEUP
  if (player) player.volume = gain ? 1 : Math.min(1, loudness())
}

/** Só liga o reprodutor ao Web Audio com a saída já aberta: se ela falhar, a música continua pelo caminho comum. */
async function amplify(audio: HTMLAudioElement) {
  try {
    sound = new AudioContext()
    await sound.resume()
    const amp = new GainNode(sound)
    amp.connect(new DynamicsCompressorNode(sound, LIMIT)).connect(sound.destination)
    sound.createMediaElementSource(audio).connect(amp)
    gain = amp
    setLoudness()
    sync()
  } catch { /* fica no volume do reprodutor */ }
}

function sync() {
  if (!player || !there) return
  if (!playing || holds) {
    player.pause()
    if (gain) void sound!.suspend()
    return
  }
  setLoudness()
  if (gain) void sound!.resume()
  else if (!sound) void amplify(player)
  player.play().catch((e: Error) => { if (e.name !== 'AbortError') found(false) })
}

/** Silencia a música até a devolução ser chamada. */
export function hold(): () => void {
  let held = true
  holds++
  sync()
  return () => { if (held) { held = false; holds--; sync() } }
}
/** Avisa se há música para tocar; devolve como parar de avisar. */
export function watchMusic(watcher: (there: boolean) => void): () => void {
  load()
  watchers.add(watcher)
  if (there !== null) watcher(there)
  return () => { watchers.delete(watcher) }
}
/** Toca enquanto o treino está aberto; devolve como parar. */
export function playMusic(): () => void {
  playing = true
  load()
  sync()
  return () => { playing = false; sync() }
}
export function setMusicOn(on: boolean) { if (on) localStorage.removeItem(OFF); else localStorage.setItem(OFF, '1') }
export function setMusicLevel(level: number) { localStorage.setItem(LEVEL, String(level)); setLoudness() }
