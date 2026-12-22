import os from 'node:os'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const ips = Object.values(os.networkInterfaces()).flat()
  .filter(n => n.family === 'IPv4' && !n.internal).map(n => n.address)
const lan = ips.find(ip => ip.startsWith('192.168.')) || ips[0] || 'localhost'

export default defineConfig({
  plugins: [react()],
  define: { __LAN__: JSON.stringify(lan) },
})