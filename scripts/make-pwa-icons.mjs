#!/usr/bin/env node
/** Tiny PNG writer — teal Game Maniac icons for PWA (no native deps). */
import { deflateSync } from 'node:zlib'
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'icons')
mkdirSync(outDir, { recursive: true })

function crc32(buf) {
  let c = ~0
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i]
    for (let k = 0; k < 8; k++) c = c & 1 ? (0xedb88320 ^ (c >>> 1)) : c >>> 1
  }
  return ~c >>> 0
}

function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const typeBuf = Buffer.from(type)
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])))
  return Buffer.concat([len, typeBuf, data, crcBuf])
}

function png(size, paint) {
  const raw = Buffer.alloc((size * 4 + 1) * size)
  for (let y = 0; y < size; y++) {
    const row = y * (size * 4 + 1)
    raw[row] = 0
    for (let x = 0; x < size; x++) {
      const [r, g, b, a] = paint(x, y, size)
      const i = row + 1 + x * 4
      raw[i] = r
      raw[i + 1] = g
      raw[i + 2] = b
      raw[i + 3] = a
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

function iconPaint(x, y, size, { maskable = false } = {}) {
  const pad = maskable ? size * 0.12 : 0
  const s = size - pad * 2
  const nx = (x - pad) / s
  const ny = (y - pad) / s
  // background
  if (maskable && (nx < 0 || ny < 0 || nx > 1 || ny > 1)) return [238, 243, 240, 255]
  const inRound =
    Math.hypot(nx - 0.5, ny - 0.5) < 0.48 || maskable
  if (!inRound && !maskable) return [0, 0, 0, 0]
  // teal fill
  let r = 15,
    g = 118,
    b = 110
  // soft highlight
  if (ny < 0.35) {
    r = 20
    g = 140
    b = 130
  }
  // gamepad smile arc
  const smile =
    Math.abs(ny - (0.62 + 0.08 * Math.sin((nx - 0.5) * Math.PI))) < 0.035 &&
    nx > 0.28 &&
    nx < 0.72
  // eyes
  const eyeL = Math.hypot(nx - 0.35, ny - 0.42) < 0.045
  const eyeR = Math.hypot(nx - 0.65, ny - 0.42) < 0.045
  // antenna bar
  const bar = nx > 0.42 && nx < 0.58 && ny > 0.22 && ny < 0.32
  if (smile || bar) return [255, 255, 255, 255]
  if (eyeL || eyeR) return [153, 246, 228, 255]
  return [r, g, b, 255]
}

for (const size of [180, 192, 512]) {
  writeFileSync(join(outDir, `icon-${size}.png`), png(size, (x, y, s) => iconPaint(x, y, s)))
}
writeFileSync(
  join(outDir, 'icon-512-maskable.png'),
  png(512, (x, y, s) => iconPaint(x, y, s, { maskable: true })),
)
console.log('Wrote PWA icons to public/icons/')
