import { useEffect, useRef, useState } from 'react'
import Peer from 'peerjs'

// Server TURN meneruskan video kalau dua perangkat tidak bisa tersambung langsung (beda jaringan).
// Isi lewat environment variable: VITE_TURN_URLS (pisahkan dengan koma), VITE_TURN_USERNAME, VITE_TURN_CREDENTIAL
const { VITE_TURN_URLS: urls, VITE_TURN_USERNAME: username, VITE_TURN_CREDENTIAL: credential } = import.meta.env
const options = urls
  ? { config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: urls.split(','), username, credential }] } }
  : undefined

// Laptop: menerima kamera dan perintah dari HP, lalu mengirim kamera laptop
export function useHost(enabled, camera, onCommand) {
  const [id, setId] = useState('')
  const [stream, setStream] = useState(null)
  const [conn, setConn] = useState(null)
  const [media, setMedia] = useState('')
  const latest = useRef({})
  latest.current = { camera, onCommand }
  const callRef = useRef(null)
  useEffect(() => {
    if (!enabled) return
    let timer
    const peer = new Peer(options)
    peer.on('open', setId)
    // Sambungan ke server PeerJS bisa putus saat menunggu, sambungkan lagi
    peer.on('disconnected', () => {
      clearTimeout(timer)
      timer = setTimeout(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect() }, 2000)
    })
    peer.on('connection', c => {
      c.on('open', () => setConn(c))
      c.on('data', d => latest.current.onCommand(d))
      c.on('close', () => setConn(old => (old === c ? null : old)))
    })
    peer.on('call', call => {
      callRef.current?.close()
      callRef.current = call
      setMedia('connecting')
      call.answer(latest.current.camera || undefined)
      call.on('stream', setStream)
      call.peerConnection.addEventListener('connectionstatechange', () => {
        if (callRef.current !== call) return
        const state = call.peerConnection.connectionState
        setMedia(state)
        if (state === 'connected' && call.remoteStream) setStream(call.remoteStream)
        if (['failed', 'disconnected', 'closed'].includes(state)) setStream(null)
      })
    })
    return () => { clearTimeout(timer); peer.destroy(); setId(''); setStream(null); setConn(null); setMedia('') }
  }, [enabled])
  useEffect(() => {
    const track = camera?.getVideoTracks()[0]
    const sender = callRef.current?.peerConnection?.getSenders().find(s => s.track?.kind === 'video')
    if (track) sender?.replaceTrack(track)
  }, [camera])
  return { id, stream, conn, media }
}

// HP: mengirim kameranya, menerima kamera laptop dan isi layar
export function useGuest(host, facing, onData) {
  const [local, setLocal] = useState(null)
  const [remote, setRemote] = useState(null)
  const [status, setStatus] = useState('Menghubungi server…')
  const [cameraError, setCameraError] = useState('')
  const conn = useRef(null)
  const callRef = useRef(null)
  const camera = useRef(null)
  const startCall = useRef(() => {})
  const handler = useRef(onData)
  handler.current = onData

  // Sambungan: langsung dimulai, tidak menunggu kamera
  useEffect(() => {
    if (!host) return
    let peer, timer, retryTimer, lock, attempt = 0, stopped = false

    const awake = () => document.visibilityState === 'visible' &&
      navigator.wakeLock?.request('screen').then(l => { lock = l }).catch(() => {})
    awake()
    document.addEventListener('visibilitychange', awake)

    const drop = () => {
      clearTimeout(timer)
      const old = peer
      peer = null
      conn.current = null
      callRef.current = null
      old?.destroy()
    }

    const retry = () => {
      if (stopped || !peer) return
      attempt++
      drop()
      setRemote(null)
      setStatus('Sambungan macet, mencoba lagi…')
      retryTimer = setTimeout(connect, 1000)
    }

    // Batas tunggu makin panjang tiap percobaan, supaya jaringan lambat tetap sempat tersambung
    const watch = () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        const state = callRef.current?.peerConnection?.connectionState
        if (!conn.current?.open || (callRef.current && state !== 'connected')) retry()
      }, Math.min(8000 + attempt * 4000, 30000))
    }

    const call = () => {
      if (!peer?.open || !camera.current || callRef.current) return
      const p = peer
      const c = p.call(host, camera.current)
      callRef.current = c
      c.on('stream', s => { if (p === peer) setRemote(s) })
      c.peerConnection.addEventListener('connectionstatechange', () => {
        if (p === peer && ['failed', 'closed'].includes(c.peerConnection.connectionState)) retry()
      })
      watch()
    }
    startCall.current = call

    function connect() {
      const p = new Peer(options)
      peer = p
      watch()
      p.on('open', () => {
        if (p !== peer || conn.current) return
        setStatus('Menyambungkan ke laptop…')
        const c = p.connect(host)
        conn.current = c
        c.on('open', () => setStatus('Tersambung ke laptop. Biarkan layar ini tetap menyala.'))
        c.on('data', d => handler.current(d))
        c.on('close', () => { if (p === peer) retry() })
        call()
      })
      p.on('error', () => {
        if (p !== peer) return
        retry()
      })
    }
    connect()

    return () => {
      stopped = true
      clearTimeout(retryTimer)
      document.removeEventListener('visibilitychange', awake)
      lock?.release()
      drop()
    }
  }, [host])

  // Kamera: saat dibalik, hanya gambarnya yang diganti tanpa menyambung ulang
  useEffect(() => {
    if (!host) return
    let stream, stopped = false
    setCameraError('')
    navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 24, max: 30 } } })
      .then(s => {
        if (stopped) return s.getTracks().forEach(t => t.stop())
        stream = s
        camera.current = s
        setLocal(s)
        const sender = callRef.current?.peerConnection?.getSenders().find(x => x.track?.kind === 'video')
        if (sender) sender.replaceTrack(s.getVideoTracks()[0])
        else startCall.current()
      })
      .catch(() => setCameraError('Izinkan akses kamera, lalu muat ulang.'))
    return () => {
      stopped = true
      camera.current = null
      stream?.getTracks().forEach(t => t.stop())
    }
  }, [host, facing])

  const send = d => { if (conn.current?.open) conn.current.send(d) }
  return { local, remote, status: cameraError || status, send }
}
