import { useEffect, useState } from 'react'

export function useCamera(deviceId) {
  const [stream, setStream] = useState(null)
  useEffect(() => {
    if (!deviceId) return
    let s, stopped = false
    navigator.mediaDevices
      .getUserMedia({ video: { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 24, max: 30 } } })
      .then(got => {
        if (stopped) return got.getTracks().forEach(t => t.stop())
        s = got
        s.getVideoTracks()[0].onended = () => setStream(null)
        setStream(s)
      })
      .catch(() => setStream(null))
    return () => { stopped = true; s?.getTracks().forEach(t => t.stop()); setStream(null) }
  }, [deviceId])
  return stream
}
