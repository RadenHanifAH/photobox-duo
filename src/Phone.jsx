import { useEffect, useRef, useState } from "react";
import Peer from "peerjs";

// Halaman di HP: mengirim gambar kamera ke laptop
export default function Phone({ host }) {
  const [facing, setFacing] = useState("user");
  const [status, setStatus] = useState("Menyambungkan…");
  const video = useRef(null);
  useEffect(() => {
    let peer,
      stream,
      stopped = false;
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus(
        `Kamera diblokir browser. Aktifkan flag Chrome untuk ${location.origin}, lalu buka alamat ini di Chrome.`,
      );
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 } } })
      .then((s) => {
        if (stopped) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        video.current.srcObject = s;
        peer = new Peer();
        peer.on("open", () => {
          const call = peer.call(host, s);
          call.on("close", () =>
            setStatus("Sambungan terputus. Muat ulang halaman ini."),
          );
          setStatus("Kamera terkirim. Biarkan layar ini tetap terbuka.");
        });
        peer.on("error", () =>
          setStatus("Gagal tersambung. Pindai ulang kode QR di laptop."),
        );
      })
      .catch(() => setStatus("Izinkan akses kamera, lalu muat ulang."));
    return () => {
      stopped = true;
      peer?.destroy();
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [host, facing]);
  return (
    <main className="panel phone">
      <p>{status}</p>
      <video ref={video} autoPlay playsInline muted />
      <button
        onClick={() => setFacing(facing === "user" ? "environment" : "user")}
      >
        Balik kamera
      </button>
    </main>
  );
}
