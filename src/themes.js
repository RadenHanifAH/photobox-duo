// Desain khusus. Koordinat ditulis pada ukuran 736 x 1104, lalu diskalakan.
const SERIF = '"Playfair Display", serif', SANS = 'Fredoka, sans-serif'
const R = (x, c, ...r) => { x.fillStyle = c; x.fillRect(...r) }
const T = (x, s, px, py, size, c = '#222', font = SANS, max = 700, align = 'center') => {
  x.fillStyle = c; x.font = `700 ${size}px ${font}`; x.textAlign = align; x.textBaseline = 'middle'
  x.fillText(s, px, py, max)
}
const dash = (x, a, b, y) => { for (let i = a; i < b; i += 12) R(x, '#555', i, y, 7, 2) }
const bars = (x, c, px, py, w, h) => { for (let i = 0; i < w; i += 8) R(x, c, px + i, py, (i * 7) % 5 + 2, h) }
const circle = (x, c, px, py, r) => { x.fillStyle = c; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill() }
const grid = (xs, ys, w, h) => ys.flatMap(y => xs.map(px => [px, y, w, h]))

function make(name, slots, paint, frame, W = 1200) {
  const k = 1200 / 736
  return {
    name, W,
    slots: slots.map(([x, y, w, h], i) => [(i + Math.floor(i / 2)) % 2 ? 'B' : 'A', x * k, y * k, w * k, h * k]),
    paint: c => { c.save(); c.scale(k, k); paint(c); c.restore() },
    frame: frame && ((c, [, x, y, w, h], i) => { c.save(); c.scale(k, k); frame(c, x / k, y / k, w / k, h / k, i); c.restore() }),
  }
}

const border = (color, n) => (x, px, py, w, h) => R(x, color, px - n, py - n, w + n * 2, h + n * 2)
const stamp = (x, px, py, w, h) => {
  R(x, '#eee', px - 14, py - 14, w + 28, h + 28)
  const side = i => (Math.floor(px / 368) ? '#6494b4' : '#1f3b52')
  for (let i = -14; i <= w + 14; i += 22) { circle(x, side(), px + i, py - 14, 7); circle(x, side(), px + i, py + h + 14, 7) }
  for (let i = -14; i <= h + 14; i += 22) { circle(x, side(), px - 14, py + i, 7); circle(x, side(), px + w + 14, py + i, 7) }
}

export const EXTRA = [
  make('Struk Kenangan', [[22, 305, 316, 198], [394, 30, 316, 370], [22, 511, 316, 199], [394, 414, 316, 384], [22, 717, 316, 199]], x => {
    R(x, '#ececec', 0, 0, 736, 1104)
    T(x, '♥ RECEIPT ♥', 180, 100, 56, '#222', SERIF, 320)
    ;[160, 196, 288, 932].forEach(y => dash(x, 10, 350, y))
    ;['99 ×  inside jokes', '1 ×  quality time', '∞ ×  happiness'].forEach((s, i) => T(x, s, 30, 218 + i * 22, 17, '#222', SANS, 300, 'left'))
    ;['SUBTOTAL : priceless', 'DISCOUNT : 100% good vibes', 'TOTAL : thank you ♡'].forEach((s, i) => T(x, s, 400, 855 + i * 28, 19, '#333', SANS, 310, 'left'))
    dash(x, 385, 720, 822); dash(x, 385, 720, 948)
    T(x, 'Moments are non-refundable', 554, 1000, 20)
    T(x, 'see you in the next frame!', 180, 960, 18); bars(x, '#111', 20, 985, 320, 90)
  }, border('#333', 3)),
  make('Boarding Pass', grid([36, 382], [408, 724], 320, 298), x => {
    R(x, '#fff', 0, 0, 736, 1104); R(x, '#83333a', 0, 0, 736, 74); R(x, '#83333a', 0, 1032, 736, 72)
    T(x, 'DUO AIR ✈', 262, 40, 34, '#fff'); T(x, 'BDG ✈ JOY', 628, 40, 28, '#fff', SANS, 180)
    T(x, 'BDG ✈ JOY', 260, 195, 90, '#111', SANS, 470)
    R(x, '#999', 522, 74, 2, 314); R(x, '#999', 0, 388, 736, 2)
    ;['FLIGHT  PB 2026', 'GATE  15', 'SEAT  18A'].forEach((s, i) => T(x, s, 545, 130 + i * 45, 20, '#222', SANS, 110, 'left'))
    bars(x, '#111', 672, 95, 36, 260); bars(x, '#111', 36, 312, 125, 38)
    T(x, 'DESTINATION: HAPPINESS    ✈    PHOTOBOX DUO', 368, 1068, 22, '#fff')
  }),
  make('Photodump', grid([53, 372], [347, 649], 311, 285), x => {
    R(x, '#e4e2dd', 0, 0, 736, 1104)
    ;[58, 68, 158, 205, 326, 332].forEach(y => R(x, '#333', 55, y, 626, 3))
    T(x, 'PHOTODUMP', 368, 117, 76, '#111')
    T(x, 'SPECIAL EDITION  ✱  SPECIAL EDITION  ✱  SPECIAL EDITION', 368, 183, 15, '#333', 'monospace', 600)
    T(x, 'THE ART OF EMBRACING', 368, 245, 46, '#333', SERIF, 624)
    T(x, 'STILLNESS IN YOUR LIFE', 368, 293, 46, '#333', SERIF, 624)
    ;['Some moments are loud, others are quiet and soft.', 'In the photobooth, a small pause becomes a memory,', 'framed in light and untouched by time.'].forEach((s, i) => T(x, s, 368, 965 + i * 28, 18, '#444', SERIF, 620))
  }),
  make('Breaking News', [[34, 307, 670, 425], ...[34, 260, 487].map(px => [px, 889, 216, 137])], x => {
    R(x, '#e6e2d8', 0, 0, 736, 1104)
    ;[75, 82, 165, 172, 1040, 1048].forEach(y => R(x, '#111', 34, y, 668, 3))
    T(x, 'Photobooth', 36, 122, 22, '#111', SERIF, 140, 'left'); T(x, 'vol 12.3', 702, 122, 22, '#111', SERIF, 120, 'right')
    T(x, '‖ BREAKING NEWS ‖', 368, 124, 40, '#111', SERIF, 350)
    T(x, 'PHOTOBOOTH', 368, 242, 96, '#111', SANS, 640)
    ;['Photobooth adalah layanan foto instan untuk berpose', 'bersama dan langsung membawa pulang kenangannya.', 'Dua kamera, dua sudut, satu cerita yang seru.', 'Edisi hari ini: senyum paling lebar.'].forEach((s, i) => T(x, s, 368, 768 + i * 29, 23, '#222', SERIF, 660))
  }),
  make('Perangko Biru', grid([38, 406], [44, 321, 598], 292, 225), x => {
    R(x, '#1f3b52', 0, 0, 368, 1104); R(x, '#6494b4', 368, 0, 368, 1104)
    ;[36, 404].forEach(px => { bars(x, '#fff', px, 877, 296, 70); T(x, 'I love you', px + 70, 1052, 28, '#fff', SERIF); T(x, 'our moment', px + 240, 1052, 24, '#fff') })
  }, stamp),
  make('Exclusive', [198, 416, 634, 852].map(y => [28, y, 312, 200]), x => {
    R(x, '#f7f8f3', 0, 0, 368, 1104)
    T(x, 'EXCLUSIVE', 184, 66, 84, '#111', SERIF, 344)
    R(x, '#111', 0, 133, 368, 2); R(x, '#111', 0, 175, 368, 2)
    T(x, '08/08    POSE, CLICK, REPEAT    2026', 184, 155, 15, '#111', SANS, 340)
    R(x, '#111', 0, 1122 - 40, 368, 2); T(x, 'duo ☺ duo ☺ duo ☺', 184, 1096, 16, '#111', SANS, 340)
    R(x, '#111', 366, 0, 2, 1104)
  }, null, 600),
  make('Surat Udara', grid([52, 424], [70, 305, 540, 775], 262, 185), x => {
    R(x, '#e3cfa8', 0, 0, 736, 1104)
    x.save(); x.beginPath(); x.rect(0, 0, 736, 1104); x.rect(22, 22, 692, 1060); x.clip('evenodd')
    for (let i = -1104, n = 0; i < 1100; i += 36, n++) {
      x.fillStyle = n % 2 ? '#2f4391' : '#b32626'; x.beginPath()
      x.moveTo(i, 0); x.lineTo(i + 22, 0); x.lineTo(i + 1126, 1104); x.lineTo(i + 1104, 1104); x.fill()
    }
    x.restore()
    ;[183, 553].forEach(px => T(x, 'photo post', px, 1030, 42, '#1a1a1a'))
  }, (x, px, py, w, h, i) => {
    const c = [0, 3, 4, 7].includes(i) ? '#2f4391' : '#b32626'
    R(x, c, px - 11, py - 11, w + 22, h + 22)
    for (let j = 0; j <= w; j += 16) { circle(x, c, px + j, py - 11, 5); circle(x, c, px + j, py + h + 11, 5) }
  }),
  make('Rock Debut', [[45, 125, 297, 200], [411, 125, 297, 200], [45, 385, 297, 205], [411, 385, 297, 205], [45, 635, 297, 205], [411, 635, 297, 205]], x => {
    R(x, '#b51218', 0, 0, 368, 1104); R(x, '#141012', 368, 0, 368, 1104)
    for (let i = 0; i < 1104; i += 16) for (let j = 0; j < 736; j += 16) circle(x, 'rgba(0,0,0,.25)', j, i, 3)
    ;[184, 552].forEach(px => { T(x, 'PHOTO', px, 48, 30, '#fff', SERIF); T(x, 'PLACE', px, 80, 30, '#fff', SERIF) })
    ;[[25, 200], [350, 130], [715, 560], [330, 900], [390, 1070]].forEach(([px, py]) => T(x, '★ ♪', px, py, 34, '#fff'))
    R(x, '#c8232c', 400, 857, 160, 34); T(x, 'DEBUT DAY', 480, 875, 24, '#fff')
    T(x, 'FROM S', 190, 940, 56, '#fff'); T(x, 'TO X', 190, 1010, 56, '#fff')
    T(x, 'FROM S', 552, 955, 74, '#fff', SANS, 330); T(x, 'TO X', 552, 1035, 90, '#fff', SANS, 330)
  }, border('#fff', 10)),
]
