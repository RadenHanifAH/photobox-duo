import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import Phone from './Phone.jsx'
import './style.css'

const host = new URLSearchParams(location.search).get('remote')
const blocked = !navigator.mediaDevices?.getUserMedia

createRoot(document.getElementById('root')).render(
  blocked ? (
    <main className="panel">
      <h2>Kamera masih diblokir</h2>
      <p>Buka chrome://flags, aktifkan "Insecure origins treated as secure",
        isi {location.origin}, lalu tekan Relaunch.</p>
    </main>
  ) : host ? <Phone host={host} /> : <App />
)