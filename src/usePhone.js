import { useEffect, useState } from 'react'
import Peer from 'peerjs'

// Di laptop: menunggu HP mengirim gambar
export function usePhone(enabled) {
  const [id, setId] = useState('')
  const [stream, setStream] = useState(null)
  useEffect(() => {
    if (!enabled) return
    const peer = new Peer()
    let current
    peer.on('open', setId)
    peer.on('call', call => {
      current?.close()
      current = call
      call.answer()
      call.on('stream', setStream)
      call.on('close', () => current === call && setStream(null))
      call.peerConnection.addEventListener('connectionstatechange', () => {
        if (current === call && ['failed', 'disconnected', 'closed'].includes(call.peerConnection.connectionState)) setStream(null)
      })
    })
    return () => { peer.destroy(); setId(''); setStream(null) }
  }, [enabled])
  return [id, stream]
}
