import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './style.css'

const host = new URLSearchParams(location.search).get('remote')
createRoot(document.getElementById('root')).render(<App host={host} />)
