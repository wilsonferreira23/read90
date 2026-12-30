// ZIP mínimo (deflate, sem zip64) para o backup ser um arquivo que o Finder abre. O Node do Electron 45 ainda não traz API de ZIP.
import { crc32, deflateRawSync, inflateRawSync } from 'node:zlib'

const LOCAL = 0x04034b50, CENTRAL = 0x02014b50, END = 0x06054b50

export function zip(files: Record<string, Buffer>): Buffer {
  const parts: Buffer[] = [], central: Buffer[] = []
  let offset = 0
  const entries = Object.entries(files)
  for (const [name, data] of entries) {
    const path = Buffer.from(name), body = deflateRawSync(data)
    // Campos comuns aos dois cabeçalhos: versão, UTF-8, deflate, data fixa 1980-01-01, CRC e tamanhos.
    const common = Buffer.alloc(26)
    common.writeUInt16LE(20, 0); common.writeUInt16LE(0x0800, 2); common.writeUInt16LE(8, 4); common.writeUInt16LE(0x21, 8)
    common.writeUInt32LE(crc32(data), 10); common.writeUInt32LE(body.length, 14); common.writeUInt32LE(data.length, 18)
    common.writeUInt16LE(path.length, 22)
    const sig = Buffer.alloc(4); sig.writeUInt32LE(LOCAL)
    parts.push(sig, common, path, body)
    const head = Buffer.alloc(6), tail = Buffer.alloc(14)
    head.writeUInt32LE(CENTRAL); head.writeUInt16LE(20, 4)
    tail.writeUInt32LE(offset, 10)
    central.push(head, common, tail, path)
    offset += 30 + path.length + body.length
  }
  const directory = Buffer.concat(central), end = Buffer.alloc(22)
  end.writeUInt32LE(END); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10)
  end.writeUInt32LE(directory.length, 12); end.writeUInt32LE(offset, 16)
  return Buffer.concat([...parts, directory, end])
}

/** Lança para qualquer arquivo truncado, adulterado ou grande demais. Só devolve os nomes pedidos. */
export function unzip(file: Buffer, names: string[], maxBytes: number): Record<string, Buffer> {
  const end = file.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]))
  if (end < 0) throw new Error('ZIP sem índice')
  const out: Record<string, Buffer> = {}
  let at = file.readUInt32LE(end + 16)
  for (let i = file.readUInt16LE(end + 10); i > 0; i--) {
    if (file.readUInt32LE(at) !== CENTRAL) throw new Error('Índice do ZIP inválido')
    const method = file.readUInt16LE(at + 10), crc = file.readUInt32LE(at + 16), packed = file.readUInt32LE(at + 20), size = file.readUInt32LE(at + 24)
    const nameLength = file.readUInt16LE(at + 28), local = file.readUInt32LE(at + 42)
    const name = file.toString('utf8', at + 46, at + 46 + nameLength)
    if (names.includes(name)) {
      if (size > maxBytes) throw new Error('Conteúdo grande demais')
      const start = local + 30 + file.readUInt16LE(local + 26) + file.readUInt16LE(local + 28)
      const body = file.subarray(start, start + packed)
      const data = method === 0 ? body : inflateRawSync(body, { maxOutputLength: Math.max(size, 1) })
      if (data.length !== size || crc32(data) !== crc) throw new Error('Conteúdo do ZIP corrompido')
      out[name] = data
    }
    at += 46 + nameLength + file.readUInt16LE(at + 30) + file.readUInt16LE(at + 32)
  }
  return out
}
