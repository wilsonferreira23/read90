// Gera build/icon.icns a partir de design/logo.svg (o R marcador), sobre o quadrado escuro da logo oficial (design/logo.webp).
// Uso: node build/icone.mjs [pasta-para-PNGs]   (macOS, sem dependências)
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { crc32, deflateSync } from 'node:zlib'

// Medidas do original: quadrado de 1107 × 1092 em (72, 83); letra em (339,3, 343,6).
const TILE = 1100, LETTER = [339.3 - 75.5, 343.6 - 79]
const CREAM = [252, 243, 225], TOP = [35, 34, 40], BOTTOM = [10, 9, 19]
// Quadro padrão do macOS: 824 em uma tela de 1024.
const CONTENT = 824 / 1024

/** Curvas do path (M, L, C e Z absolutos) em polígonos. */
function outlines(d) {
  const shapes = []
  let points
  for (const [, command, args] of d.matchAll(/([MLCZ])([^MLCZ]*)/g)) {
    const n = args.trim().split(/[\s,]+/).filter(Boolean).map(Number)
    if (command === 'M') shapes.push(points = [n])
    if (command === 'L') points.push(n)
    if (command === 'C') {
      const a = points.at(-1)
      for (let i = 1; i <= 24; i++) {
        const t = i / 24, u = 1 - t
        points.push([0, 1].map(k => u ** 3 * a[k] + 3 * u * u * t * n[k] + 3 * u * t * t * n[k + 2] + t ** 3 * n[k + 4]))
      }
    }
  }
  return shapes
}
/** Distância com sinal até a borda, negativa dentro (regra par-ímpar). */
function distance(shapes, x, y) {
  let best = Infinity, inside = false
  for (const points of shapes) for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, ay] = points[j], [bx, by] = points[i], dx = bx - ax, dy = by - ay
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)))
    best = Math.min(best, (x - ax - t * dx) ** 2 + (y - ay - t * dy) ** 2)
    if ((ay > y) !== (by > y) && x < dx * (y - ay) / dy + ax) inside = !inside
  }
  return inside ? -Math.sqrt(best) : Math.sqrt(best)
}
const E = 290, A = 122, T = TILE
const tile = outlines(`M0 ${E} C0 ${A} ${A} 0 ${E} 0 L${T - E} 0 C${T - A} 0 ${T} ${A} ${T} ${E} L${T} ${T - E} C${T} ${T - A} ${T - A} ${T} ${T - E} ${T} L${E} ${T} C${A} ${T} 0 ${T - A} 0 ${T - E} Z`)
const letter = outlines(/ d="([^"]+)"/.exec(readFileSync(join(import.meta.dirname, '../design/logo.svg'), 'utf8'))[1])
  .map(points => points.map(([x, y]) => [x + LETTER[0], y + LETTER[1]]))

function png(size) {
  const scale = size * CONTENT / TILE, margin = size * (1 - CONTENT) / 2
  const cover = d => Math.min(1, Math.max(0, 0.5 - d * scale))
  const rows = Buffer.alloc((size * 4 + 1) * size)
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = (i + 0.5 - margin) / scale, y = (j + 0.5 - margin) / scale, edge = distance(tile, x, y)
    const alpha = cover(edge)
    if (!alpha) continue
    const ink = cover(distance(letter, x, y)), fall = Math.min(1, Math.max(0, y / TILE)) ** 0.6
    // Fio de luz do original na borda, mais forte em cima.
    const light = Math.max(0, 1 - Math.abs(edge + 4) / 6) * (0.28 - 0.18 * fall)
    const at = j * (size * 4 + 1) + 1 + i * 4
    for (let k = 0; k < 3; k++) {
      const base = TOP[k] + (BOTTOM[k] - TOP[k]) * fall, lit = base + (255 - base) * light
      rows[at + k] = Math.round(lit + (CREAM[k] - lit) * ink)
    }
    rows[at + 3] = Math.round(alpha * 255)
  }
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8)
    out.writeUInt32BE(data.length); body.copy(out, 4); out.writeUInt32BE(crc32(body), body.length + 4)
    return out
  }
  const head = Buffer.alloc(13); head.writeUInt32BE(size); head.writeUInt32BE(size, 4); head.set([8, 6], 8)
  return Buffer.concat([Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'), chunk('IHDR', head), chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))])
}

const dir = mkdtempSync(join(tmpdir(), 'read90-icone-')), set = join(dir, 'icon.iconset'), images = {}
mkdirSync(set)
for (const size of [16, 32, 64, 128, 256, 512, 1024]) images[size] = png(size)
for (const size of [16, 32, 128, 256, 512]) {
  writeFileSync(join(set, `icon_${size}x${size}.png`), images[size])
  writeFileSync(join(set, `icon_${size}x${size}@2x.png`), images[size * 2])
}
execFileSync('/usr/bin/iconutil', ['-c', 'icns', set, '-o', join(import.meta.dirname, 'icon.icns')])
if (process.argv[2]) for (const size of [16, 32, 128, 512, 1024]) writeFileSync(join(process.argv[2], `icone-${size}.png`), images[size])
rmSync(dir, { recursive: true })
