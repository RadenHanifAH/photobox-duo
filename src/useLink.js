import { useEffect, useRef, useState } from 'react'
import Peer from 'peerjs'

// Laptop: menerima kamera dan perintah dari HP, lalu mengirim kamera laptop
export function useHost(enabled, camera, onCommand) {
  const [id, setId] = useState('')
  const [stream, setStream] = useState(null)
  const [conn, setConn] = useState(null)
  const latest = useRef({})
  latest.current = { camera, onCommand }
  const callRef = useRef(null)
  useEffect(() => {
    if (!enabled) return
    const peer = new Peer()
    peer.on('open', setId)
    peer.on('connection', c => {
      c.on('open', () => setConn(c))
      c.on('data', d => latest.current.onCommand(d))
      c.on('close', () => setConn(old => (old === c ? null : old)))
    })
    peer.on('call', call => {
      callRef.current?.close()
      callRef.current = call
      call.answer(latest.current.camera || undefined)
      call.on('stream', setStream)
      call.peerConnection.addEventListener('connectionstatechange', () => {
        if (callRef.current === call && ['failed', 'disconnected', 'closed'].includes(call.peerConnection.connectionState)) setStream(null)
      })
    })
    return () => { peer.destroy(); setId(''); setStream(null); setConn(null) }
  }, [enabled])
  useEffect(() => {
    const track = camera?.getVideoTracks()[0]
    const sender = callRef.current?.peerConnection?.getSenders().find(s => s.track?.kind === 'video')
    if (track) sender?.replaceTrack(track)
  }, [camera])
  return { id, stream, conn }
}

// HP: mengirim kameranya, menerima kamera laptop dan isi layar
export function useGuest(host, facing, onData) {
  const [local, setLocal] = useState(null)
  const [remote, setRemote] = useState(null)
  const [status, setStatus] = useState('Menyambungkan…')
  const conn = useRef(null)
  const handler = useRef(onData)
  handler.current = onData
  useEffect(() => {
    if (!host) return
    let peer, stream, lock, stopped = false
    const awake = () => document.visibilityState === 'visible' &&
      navigator.wakeLock?.request('screen').then(l => { lock = l }).catch(() => {})
    awake()
    document.addEventListener('visibilitychange', awake)
    navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 } } })
      .then(s => {
        if (stopped) return s.getTracks().forEach(t => t.stop())
        stream = s
        setLocal(s)
        peer = new Peer()
        peer.on('open', () => {
          const c = peer.connect(host)
          conn.current = c
          c.on('open', () => setStatus('Tersambung ke laptop. Biarkan layar HP tetap menyala.'))
          c.on('data', d => handler.current(d))
          c.on('close', () => setStatus('Sambungan terputus. Muat ulang halaman ini.'))
          peer.call(host, s).on('stream', setRemote)
        })
        peer.on('error', () => setStatus('Gagal tersambung. Pindai ulang kode QR di laptop.'))
      })
      .catch(() => setStatus('Izinkan akses kamera, lalu muat ulang.'))
    return () => {
      stopped = true
      document.removeEventListener('visibilitychange', awake)
      lock?.release()
      peer?.destroy()
      stream?.getTracks().forEach(t => t.stop())
    }
  }, [host, facing])
  return { local, remote, status, send: d => conn.current?.send(d) }
}
