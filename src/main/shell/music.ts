// A música é um arquivo do aluno em <dados>/Musica, fora do pacote. Um endereço fixo, sem caminho vindo da tela. Sem electron.
import { lstat, open } from 'node:fs/promises'
import { dirname, join } from 'node:path'

const CHUNK = 1 << 16

/** Responde com o arquivo ou um trecho dele (Range), lendo aos poucos. 404 sem arquivo ou com link no caminho. */
export async function serveMusic(dataDir: string, range: string | null): Promise<Response> {
  const path = join(dataDir, 'Musica', 'musica.m4a')
  let size: number
  try {
    // lstat não segue links.
    const file = await lstat(path)
    if (!(await lstat(dirname(path))).isDirectory() || !file.isFile() || !file.size) return new Response(null, { status: 404 })
    size = file.size
  } catch { return new Response(null, { status: 404 }) }
  const asked = range === null ? null : /^bytes=(\d*)-(\d*)$/.exec(range)
  let start = 0, end = size - 1
  if (asked) {
    const [, from, to] = asked
    if (from) { start = Number(from); if (to) end = Math.min(Number(to), end) }
    else start = Math.max(size - Number(to), 0)
  }
  if (range !== null && (!asked || !(asked[1] || asked[2]) || start > end)) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } })
  const handle = await open(path, 'r')
  let at = start
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      const buffer = new Uint8Array(Math.min(CHUNK, end + 1 - at))
      const { bytesRead } = await handle.read(buffer, 0, buffer.length, at)
      at += bytesRead
      if (bytesRead) controller.enqueue(buffer.subarray(0, bytesRead))
      if (!bytesRead || at > end) { await handle.close(); controller.close() }
    },
    cancel: () => handle.close(),
  })
  return new Response(body, {
    status: asked ? 206 : 200,
    headers: { 'content-type': 'audio/mp4', 'accept-ranges': 'bytes', 'content-length': String(end - start + 1), 'x-content-type-options': 'nosniff', ...(asked ? { 'content-range': `bytes ${start}-${end}/${size}` } : {}) },
  })
}
