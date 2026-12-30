// Música de fundo do treino: o arquivo do aluno, em repetição. Cala enquanto alguém segura o silêncio (narração, áudio, ditado).
/** Preferências deste Mac. Sem escolha, a música vem ligada. */
const OFF = 'music-off', VOLUME = 'music-volume', AT = 'music-at'
export const musicOn = () => !localStorage.getItem(OFF)
export const musicVolume = () => Number(localStorage.getItem(VOLUME) ?? 0.3)

let player: HTMLAudioElement | null = null
/** null enquanto carrega; false sem arquivo ou ilegível. */
let there: boolean | null = null
let playing = false
let holds = 0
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

function sync() {
  if (!player || !there) return
  if (!playing || holds) return player.pause()
  player.volume = musicVolume()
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
export function setMusicVolume(v: number) { localStorage.setItem(VOLUME, String(v)); if (player) player.volume = v }
