function cover(x, img, dx, dy, dw, dh) {
  const s = Math.max(dw / img.width, dh / img.height)
  const sw = dw / s, sh = dh / s
  x.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, dx, dy, dw, dh)
}

const box = (x, c, ...r) => { x.fillStyle = c; x.fillRect(...r) }
const dot = (x, c, px, py, r) => { x.fillStyle = c; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill() }
function star(x, c, px, py, r) {
  x.fillStyle = c; x.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2, d = i % 2 ? r * 0.45 : r
    x.lineTo(px + Math.cos(a) * d, py + Math.sin(a) * d)
  }
  x.fill()
}

function background(x, t) {
  const { W, style: s, accent: a } = t
  box(x, t.bg, 0, 0, W, 1800)
  for (let i = 0; i < 1800; i += 80) {
    if (s === 'gingham') { box(x, 'rgba(214,40,57,.3)', 0, i, W, 40); box(x, 'rgba(214,40,57,.3)', i, 0, 40, 1800) }
    if (s === 'stripe') box(x, 'rgba(255,255,255,.15)', 0, i, W, 14)
    if (s === 'curtain') box(x, 'rgba(0,0,0,.28)', i, 0, 34, 1800)
    if (s === 'news') box(x, 'rgba(0,0,0,.08)', 0, i, W, 3)
    for (let j = 0; j < W; j += 80) {
      const n = (i * 7 + j * 3) % 400
      if (s === 'dots') dot(x, '#222', j + 20, i + 20, 11)
      if (s === 'sparkle') star(x, a, j + (n % 60), i + 20, 6 + (n % 12))
      if (s === 'confetti') dot(x, n % 160 ? a : '#fff', j + (n % 70), i + (n % 50), 9)
      if (s === 'checker' && (i + j) % 160 === 0) box(x, a, j, i, 80, 80)
    }
  }
  if (s === 'rays') for (let i = 0; i < 24; i += 2) {
    x.fillStyle = 'rgba(255,255,255,.12)'; x.beginPath(); x.moveTo(W / 2, 900)
    x.arc(W / 2, 900, 1600, (i * Math.PI) / 12, ((i + 1) * Math.PI) / 12); x.fill()
  }
}

function extras(x, t) {
  const { W, style: s, accent: a } = t
  if (s === 'frame') { x.strokeStyle = a; x.lineWidth = 6; x.strokeRect(10, 10, W - 20, 1780) }
  if (s === 'film') for (let y = 10; y < 1800; y += 50) { box(x, a, 6, y, 18, 26); box(x, a, W - 24, y, 18, 26) }
  if (s === 'ticket') for (let i = 0; i < 70; i++) box(x, a, W / 2 - 210 + i * 6, 1745, i % 3 ? 2 : 4, 45)
  if (s === 'arcade') { box(x, a, 0, 1640, W, 160); ['#ffd23f', '#3ecf6e', '#ff5a5f'].forEach((c, i) => dot(x, c, W - 190 + i * 65, 1675, 22)) }
  if (s === 'news') { box(x, t.ink, 30, 165, W - 60, 6); box(x, t.ink, 30, 20, W - 60, 3) }
}

export function compose(t, shots, scale = 1) {
  const c = document.createElement('canvas')
  c.width = t.W * scale; c.height = 1800 * scale
  const x = c.getContext('2d')
  x.scale(scale, scale)
  const used = { A: 0, B: 0 }
  if (t.paint) {
    t.paint(x)
    t.slots.forEach((slot, i) => {
      const [cam, sx, sy, w, h] = slot
      t.frame?.(x, slot, i)
      cover(x, shots[used[cam]++][cam], sx, sy, w, h)
    })
    return c.toDataURL('image/png')
  }
  background(x, t)
  extras(x, t)
  t.slots.forEach(([cam, sx, sy, w, h]) => {
    box(x, t.accent, sx - 10, sy - 10, w + 20, h + 20)
    box(x, '#fff', sx - 5, sy - 5, w + 10, h + 10)
    cover(x, shots[used[cam]++][cam], sx, sy, w, h)
    if (['stripe', 'sparkle', 'curtain'].includes(t.style)) { star(x, t.accent, sx, sy, 30); star(x, t.accent, sx + w, sy + h, 30) }
  })
  const text = (str, y, size, font) => {
    x.font = `700 ${size}px ${font}`
    x.textAlign = 'center'; x.textBaseline = 'middle'
    x.lineWidth = 10; x.lineJoin = 'round'; x.strokeStyle = t.bg
    x.strokeText(str, t.W / 2, y, t.W - 50)
    x.fillStyle = t.ink; x.fillText(str, t.W / 2, y, t.W - 50)
  }
  text(t.title, 95, t.W / 12, '"Playfair Display", serif')
  text(t.sub, 1700, t.W / 24, 'Fredoka, sans-serif')
  return c.toDataURL('image/png')
}
