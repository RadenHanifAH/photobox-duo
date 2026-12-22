// Slot: [kamera, x, y, lebar, tinggi] pada kanvas W x 1800
const HEAD = 190, FOOT = 170, G = 34
function layout(kind) {
  const W = kind === 'strip' ? 600 : 1200
  const h = 1800 - HEAD - FOOT
  if (kind === 'hero') {
    const top = h * 0.66
    return { W, slots: [['A', G, HEAD, W - G * 2, top], ...[0, 1, 2].map(i => ['B', G + i * 388, HEAD + top + G, 356, h - top - G])] }
  }
  const [cols, rows] = { strip: [1, 4], quad: [2, 2], six: [2, 3], eight: [2, 4] }[kind]
  const w = (W - G * (cols + 1)) / cols, sh = (h - G * (rows - 1)) / rows
  return { W, slots: Array.from({ length: cols * rows }, (_, i) => {
    const c = i % cols, r = Math.floor(i / cols)
    return [(c + r) % 2 ? 'B' : 'A', G + c * (w + G), HEAD + r * (sh + G), w, sh]
  }) }
}

// nama, layout, latar, warna teks, aksen, motif, judul, subjudul
import { EXTRA } from './themes.js'

const BASIC = [
  ['Merah Gold', 'six', '#6e0f1f', '#fff', '#d4af37', 'sparkle', 'Golden Moments', 'photobox duo'],
  ['Wedding Ivory', 'strip', '#fffaf0', '#6e0f1f', '#c9a227', 'frame', 'Forever', 'our special day'],
  ['Velvet Curtain', 'quad', '#7a1022', '#f6d97a', '#d4af37', 'curtain', 'Showtime', 'smile please'],
  ['Tiket Pesawat', 'quad', '#f7f3ea', '#6e0f1f', '#6e0f1f', 'ticket', 'BDG  ✈  JOY', 'boarding pass'],
  ['Arcade Merah', 'strip', '#a3172b', '#ffe27a', '#2450b5', 'arcade', 'PLAYER 2', 'press start'],
  ['Arcade Biru', 'strip', '#2450b5', '#ffe27a', '#c9243b', 'arcade', 'PLAYER 1', 'press start'],
  ['Koran Lama', 'hero', '#e9e2cf', '#1c1a17', '#1c1a17', 'news', 'The Daily Smile', 'edisi spesial'],
  ['Roll Film', 'strip', '#151112', '#fff', '#fff', 'film', 'Memories', 'take 24'],
  ['Denim Bintang', 'eight', '#3d5a80', '#fff', '#f57c00', 'stripe', 'Senyum Dulu!', 'bestie day'],
  ['Retro Bola', 'quad', '#fff', '#14276b', '#e8641b', 'checker', 'MATCH DAY', 'sejak 1996'],
  ['Pop Biru', 'six', '#1f5fbf', '#fff', '#e63946', 'rays', 'PHOTOBOX!', 'seru bareng'],
  ['Scrapbook Hijau', 'six', '#6b8f3a', '#fff', '#f4e04d', 'confetti', 'Moments', 'keep your favorite'],
  ['Polkadot Pink', 'six', '#ffd1e0', '#a3154a', '#e0245e', 'dots', 'Bestie Forever', 'xoxo'],
  ['Gingham Ceri', 'quad', '#fff8ee', '#9b0f1b', '#c1121f', 'gingham', 'Sweet Day', 'cherry on top'],
  ['Langit Malam', 'eight', '#241c4f', '#fff', '#ffd84d', 'sparkle', 'Main Character', 'under the stars'],
  ['Arsip Vintage', 'hero', '#d9c7a3', '#3b2a1a', '#3b2a1a', 'ticket', 'L’Archive', 'kunjungan kita'],
  ['Putih Bersih', 'six', '#fff', '#222', '#d4af37', 'frame', 'haru hari', 'a good day'],
  ['Hitam Emas', 'hero', '#111', '#e6c35c', '#e6c35c', 'frame', 'Gala Night', 'black tie'],
  ['Pesta Ulang Tahun', 'quad', '#fff3c4', '#6e0f1f', '#e8641b', 'confetti', 'Happy Birthday', 'make a wish'],
  ['Wisuda', 'eight', '#4a0a16', '#fff', '#d4af37', 'rays', 'Graduation', 'kita berhasil'],
].map(([name, kind, bg, ink, accent, style, title, sub]) => ({ name, bg, ink, accent, style, title, sub, ...layout(kind) }))

export const GRIDS = [...EXTRA, ...BASIC]

export const FILTERS = [
  ['Asli', 'none'], ['Hitam Putih', 'grayscale(1) contrast(1.1)'], ['Sepia', 'sepia(.85)'],
  ['Hangat', 'sepia(.25) saturate(1.35)'], ['Sejuk', 'hue-rotate(12deg) saturate(.9) brightness(1.05)'],
  ['Vintage', 'sepia(.4) contrast(.85) brightness(1.1)'], ['Cerah', 'brightness(1.18) saturate(1.1)'],
  ['Vivid', 'saturate(1.7) contrast(1.1)'], ['Lembut', 'brightness(1.1) contrast(.88) blur(.6px)'],
]
