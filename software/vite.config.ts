import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { execFile } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const hardware = process.env.BALLOONE_HARDWARE === '1'
const executable = fileURLToPath(new URL(
  '../firmware/.pio/build/native/program' + (process.platform === 'win32' ? '.exe' : ''),
  import.meta.url,
))

export default defineConfig({
  define: { __BALLOONE_HARDWARE__: JSON.stringify(hardware) },
  server: {
    proxy: hardware ? {
      '/drive': 'http://192.168.4.1',
      '/frame': 'http://192.168.4.1:81',
    } : {},
  },
  plugins: [react(), {
    name: 'balloone-native-drive',
    configureServer(server) {
      if (hardware) return
      server.middlewares.use('/drive', (req, res) => {
        const params = new URL(req.url ?? '/', 'http://localhost').searchParams
        const axes = ['throttle', 'steering'].map(key => params.get(key) ?? '')
        if (req.method !== 'POST' || !axes.every(axis => /^-?\d{1,3}$/.test(axis) && Math.abs(Number(axis)) <= 100)) {
          res.statusCode = 400
          res.end()
          return
        }
        execFile(executable, ['--drive', ...axes], { timeout: 1000 }, (error, output) => {
          res.statusCode = error ? 503 : 200
          res.setHeader('Content-Type', 'application/json')
          res.end(error ? '{}' : output)
        })
      })
    },
  }],
})
