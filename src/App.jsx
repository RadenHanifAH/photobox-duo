import { useEffect, useMemo, useRef, useState } from 'react'
import { GRIDS, FILTERS } from './grids.js'
import { compose } from './compose.js'
import { useCamera } from './useCamera.js'
import { useHost, useGuest } from './useLink.js'
import QRCode from 'qrcode'

const sleep = ms => new Promise(r => setTimeout(r, ms))

function canvas(w, h, color, letter) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  if (color) {
    const x = c.getContext('2d')
    x.fillStyle = color; x.fillRect(0, 0, w, h)
    x.fillStyle = '#fff'; x.font = '700 90px sans-serif'; x.textAlign = 'center'
    x.fillText(letter, w / 2, h * 0.65)
  }
  return c
}

function grab(video, mirror, filter) {
  const c = canvas(video.videoWidth, video.videoHeight)
  const x = c.getContext('2d')
  x.filter = filter
  if (mirror) { x.translate(c.width, 0); x.scale(-1, 1) }
  x.drawImage(video, 0, 0)
  return c
}

function Video({ stream, mirror, filter, innerRef }) {
  const own = useRef(null)
  const ref = innerRef || own
  useEffect(() => { ref.current.srcObject = stream }, [stream])
  return <video ref={ref} autoPlay playsInline muted style={{ filter, transform: mirror ? 'scaleX(-1)' : 'none' }} />
}

export default function App({ host }) {
  const isPhone = Boolean(host)
  const [mode, setMode] = useState(isPhone ? 2 : 1)
  const [facing, setFacing] = useState('user')
  const cancel = useRef(false)
  const [devices, setDevices] = useState([])
  const [ids, setIds] = useState({ A: '', B: '' })
  const [mirror, setMirror] = useState({ A: true, B: false })
  const [grid, setGrid] = useState(0)
  const [filter, setFilter] = useState('none')
  const [delay, setDelay] = useState(3)
  const [count, setCount] = useState('')
  const [busy, setBusy] = useState(false)
  const [shots, setShots] = useState([])
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [fontsReady, setFontsReady] = useState(false)
  const [source, setSource] = useState('local')
  const usingPhone = mode === 2 && source === 'phone'
  const [address, setAddress] = useState(['localhost', '127.0.0.1'].includes(location.hostname) ? `${location.protocol}//${__LAN__}:${location.port}` : location.origin)
  const [qr, setQr] = useState('')
  const [copied, setCopied] = useState(false)
  const local = { A: useCamera(isPhone ? '' : ids.A), B: useCamera(!isPhone && mode === 2 && source === 'local' && ids.B !== ids.A ? ids.B : '') }
  const command = useRef(() => {})
  const pc = useHost(!isPhone && usingPhone, local.A, d => command.current(d))
  const phone = useGuest(host, facing, d => {
    if ('grid' in d) { setGrid(d.grid); setFilter(d.filter); setDelay(d.delay); setBusy(d.busy); setCount(d.count); setMirror(d.mirror) }
    if ('shots' in d) setShots(d.shots)
    if ('result' in d) setResult(d.result)
  })
  const peerId = pc.id
  const link = peerId ? `${address}/?remote=${peerId}` : ''
  useEffect(() => { if (link) QRCode.toDataURL(link, { width: 220 }).then(setQr); else setQr('') }, [link])
  const copyLink = () => navigator.clipboard.writeText(link)
    .then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000) })
    .catch(() => setError('Link tidak bisa disalin. Salin manual dari teks di bawah QR.'))
  const shareLink = () => navigator.share({ title: 'Photobox Duo', url: link }).catch(() => {})
  const streams = isPhone ? { A: phone.remote, B: phone.local } : { A: local.A, B: usingPhone ? pc.stream : local.B }
  const videos = { A: useRef(null), B: useRef(null) }
  const live = useRef(streams)
  live.current = streams
  const stage = useRef(null)

  const theme = useMemo(() => {
    const t = GRIDS[grid]
    return mode === 2 ? t : { ...t, slots: t.slots.map(s => ['A', ...s.slice(1)]) }
  }, [grid, mode])

  const thumbs = useMemo(() => {
    const shot = { A: canvas(200, 200, '#b98a8f', '☺'), B: canvas(200, 200, '#8f7a5a', '☺') }
    return GRIDS.map(g => compose(g, Array(8).fill(shot), 0.15))
  }, [fontsReady])

  const frame = useMemo(() => {
    const empty = canvas(2, 2)
    return compose(theme, Array(8).fill({ A: empty, B: empty }), 0.4)
  }, [theme, fontsReady])

  useEffect(() => {
    Promise.all([document.fonts.load('700 40px Fredoka'), document.fonts.load('700 40px "Playfair Display"')])
      .finally(() => setFontsReady(true))
    if (isPhone) return
    const list = async () => {
      const cams = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput')
      setDevices(cams)
      setIds(old => {
        const has = id => cams.some(c => c.deviceId === id)
        const A = has(old.A) ? old.A : cams[0]?.deviceId || ''
        const B = has(old.B) ? old.B : (cams.find(c => c.deviceId !== A)?.deviceId || A)
        return { A, B }
      })
    }
    navigator.mediaDevices.getUserMedia({ video: true })
      .then(s => { s.getTracks().forEach(t => t.stop()); return list() })
      .catch(() => setError('Kamera tidak bisa dibuka. Izinkan akses kamera di browser, lalu muat ulang.'))
    navigator.mediaDevices.addEventListener('devicechange', list)
    return () => navigator.mediaDevices.removeEventListener('devicechange', list)
  }, [])

  const reset = () => { setShots([]); setResult(null) }

  async function start() {
    const total = Math.max(...['A', 'B'].map(c => theme.slots.filter(s => s[0] === c).length))
    const taken = []
    cancel.current = false
    setBusy(true); reset(); setError('')
    stage.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    for (let i = 0; i < total; i++) {
      for (let n = delay; n > 0 && !cancel.current; n--) { setCount(`Foto ${i + 1}/${total}: ${n}`); await sleep(1000) }
      if (cancel.current) break
      const shot = {}
      for (const k of ['A', 'B']) {
        const v = videos[k].current
        if (live.current[k] && v?.videoWidth) shot[k] = grab(v, mirror[k], filter)
      }
      if (!shot.A && !shot.B) { setError('Kamera tidak mengirim gambar. Cek sambungannya, lalu mulai lagi.'); break }
      taken.push({ A: shot.A || shot.B, B: shot.B || shot.A })
      setShots(taken.map(s => ({ A: s.A.toDataURL('image/jpeg'), B: s.B.toDataURL('image/jpeg'), raw: s })))
      setCount('Cekrek!'); await sleep(600)
    }
    if (cancel.current) reset()
    else if (taken.length === total) setResult({ url: compose(theme, taken), strip: theme.W === 600 })
    setCount(''); setBusy(false)
  }

  // Perintah dari HP dijalankan di laptop
  command.current = d => {
    if (d.cancel) cancel.current = true
    if (busy) return
    if (d.grid !== undefined) { setGrid(d.grid); reset() }
    if (d.filter !== undefined) setFilter(d.filter)
    if (d.delay !== undefined) setDelay(d.delay)
    if (d.start) start()
  }
  useEffect(() => { pc.conn?.send({ grid, filter, delay, busy, count, mirror }) }, [pc.conn, grid, filter, delay, busy, count, mirror])
  useEffect(() => { pc.conn?.send({ shots: shots.map(({ A, B }) => ({ A, B })) }) }, [pc.conn, shots])
  useEffect(() => { pc.conn?.send({ result }) }, [pc.conn, result])

  // Di HP tombol mengirim perintah, di laptop langsung mengubah
  const chooseGrid = i => isPhone ? phone.send({ grid: i }) : (setGrid(i), reset())
  const chooseFilter = f => isPhone ? phone.send({ filter: f }) : setFilter(f)
  const chooseDelay = n => isPhone ? phone.send({ delay: n }) : setDelay(n)
  const startShoot = () => isPhone ? phone.send({ start: true }) : start()
  const cancelShoot = () => { if (isPhone) phone.send({ cancel: true }); else cancel.current = true }

  const used = { A: 0, B: 0 }
  const keys = mode === 2 ? ['A', 'B'] : ['A']
  const picker = k => (
    <label>Kamera {k}
      <select value={ids[k]} disabled={busy} onChange={e => setIds({ ...ids, [k]: e.target.value })}>
        {devices.map((d, i) => <option key={d.deviceId} value={d.deviceId}>{d.label || `Kamera ${i + 1}`}</option>)}
      </select>
    </label>
  )
  const mirrorBox = k => <label><input type="checkbox" checked={mirror[k]} onChange={e => setMirror({ ...mirror, [k]: e.target.checked })} /> Cermin {k}</label>

  return (
    <main>
      <h1>Photobox</h1>
      <div className="layout">
        <section className="panel camera" ref={stage}>
          {error && <p>{error}</p>}
          <p className="count" aria-live="polite">{count}</p>
          <div className="frame" style={{ aspectRatio: `${theme.W} / 1800` }}>
            <img src={frame} alt="Pratinjau grid" />
            {theme.slots.map(([cam, x, y, w, h], i) => {
              const k = used[cam]++
              const src = streams[cam] ? cam : cam === 'A' ? 'B' : 'A'
              return (
                <div key={i} className="slot" style={{ left: `${x / theme.W * 100}%`, top: `${y / 18}%`, width: `${w / theme.W * 100}%`, height: `${h / 18}%` }}>
                  {shots[k] ? <img src={shots[k][cam]} alt={`Foto ${k + 1}`} />
                    : <Video stream={streams[src]} mirror={mirror[src]} filter={filter} />}
                </div>
              )
            })}
          </div>
          <div className="source">{keys.map(k => <Video key={k} innerRef={videos[k]} stream={streams[k]} />)}</div>
          <label>Timer
            <select value={delay} disabled={busy} onChange={e => chooseDelay(Number(e.target.value))}>
              {[3, 5, 10].map(n => <option key={n} value={n}>{n} detik</option>)}
            </select>
          </label>
          <button className="go" disabled={busy || !(streams.A || streams.B)} onClick={startShoot}>{result ? 'Foto ulang' : 'Mulai foto'}</button>
          {busy && <button onClick={cancelShoot}>Batal</button>}
        </section>

        {isPhone ? (
          <section className="panel count-box">
            <p>{phone.status}</p>
            <button disabled={busy} onClick={() => setFacing(facing === 'user' ? 'environment' : 'user')}>Balik kamera</button>
          </section>
        ) : (
        <section className="panel count-box">
          <h2>Jumlah kamera</h2>
          {[1, 2].map(n => <button key={n} disabled={busy} aria-pressed={mode === n} onClick={() => { setMode(n); reset() }}>{n} kamera</button>)}
          <div>{picker('A')}{mirrorBox('A')}</div>
          {mode === 2 && <>
            <label>Kamera B dari
              <select value={source} disabled={busy} onChange={e => setSource(e.target.value)}>
                <option value="local">Laptop ini</option>
                <option value="phone">Perangkat lain (link / QR)</option>
              </select>
            </label>
            {mirrorBox('B')}
            {source === 'local' ? <div>{picker('B')}</div>
              : <div>
                  {pc.media === 'connected' ? <p>Perangkat lain tersambung.</p> : <>
                    {pc.media && <p>{pc.media === 'failed' ? 'Video gagal tersambung. Coba pakai Wi-Fi yang sama.' : 'Menyambungkan video…'}</p>}
                    {qr ? <img className="qr" src={qr} alt="Kode QR untuk perangkat lain" /> : <p>Menyiapkan link…</p>}
                  </>}
                  {link && <>
                    <button onClick={copyLink}>{copied ? 'Tersalin' : 'Salin link'}</button>
                    {navigator.share && <button onClick={shareLink}>Bagikan</button>}
                    <p className="link">{link}</p>
                  </>}
                  {['localhost', '127.0.0.1'].includes(location.hostname) &&
                    <label>Alamat untuk perangkat lain <input value={address} onChange={e => setAddress(e.target.value)} /></label>}
                </div>}
          </>}
        </section>
        )}

        <section className="panel filter-box">
          <h2>Filter</h2>
          {FILTERS.map(([name, css]) => <button key={name} disabled={busy} aria-pressed={filter === css} onClick={() => chooseFilter(css)}>{name}</button>)}
        </section>

        <section className="panel grid-box">
          <h2>Grid</h2>
          <div className="grids">
            {GRIDS.map((g, i) => (
              <button key={g.name} disabled={busy} aria-pressed={i === grid} onClick={() => chooseGrid(i)}>
                <img src={thumbs[i]} alt="" />{g.name}
              </button>
            ))}
          </div>
        </section>

        <section className="panel result-box">
          <h2>Hasil</h2>
          {result ? <>
            <div className="sheet">
              <img src={result.url} alt="Hasil foto" />
              {result.strip && <img className="copy" src={result.url} alt="" />}
            </div>
            <a href={result.url} download="photobox.png">Unduh foto</a>
            <button onClick={() => window.print()}>Cetak 4R</button>
          </> : <p>Hasil foto muncul di sini setelah kamu klik Mulai foto.</p>}
        </section>
      </div>
    </main>
  )
}