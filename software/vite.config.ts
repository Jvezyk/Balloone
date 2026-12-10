import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const hardware = process.env.BALLOONE_HARDWARE === '1'
const executable = fileURLToPath(new URL(
  '../firmware/.pio/build/native/program' + (process.platform === 'win32' ? '.exe' : ''),
  import.meta.url,
))

const benchEnv = { ...process.env }
if (process.platform === 'win32') {
  const bin = join(process.env.SystemDrive ?? 'C:', '/msys64/ucrt64/bin')
  const pathKey = Object.keys(benchEnv).find(key => key.toUpperCase() === 'PATH') ?? 'Path'
  if (existsSync(join(bin, 'g++.exe'))) benchEnv[pathKey] = [benchEnv[pathKey], bin].filter(Boolean).join(';')
}

export default defineConfig({
  define: { __BALLOONE_HARDWARE__: JSON.stringify(hardware) },
  server: {
    proxy: hardware ? {
      '/drive': 'http://192.168.4.1',
      '/stream': 'http://192.168.4.1:82',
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
        execFile(executable, ['--drive', ...axes], { timeout: 2500, windowsHide: true, env: benchEnv }, (error, output) => {
          res.statusCode = error ? 503 : 200
          res.setHeader('Content-Type', 'application/json')
          if (!error) {
            res.end(output)
            return
          }
          let detail = 'Falha ao executar program --drive. Recompile o firmware nativo.'
          if (error.code === 'ENOENT') detail = 'Programa de bancada ausente. Compile o ambiente native na pasta firmware.'
          if ((Number(error.code) >>> 0) === 0xc0000135) detail = 'DLL do compilador ausente. Inicie o Vite com a pasta bin do MSYS2 no PATH.'
          res.end(JSON.stringify({ error: detail }))
        })
      })
    },
  }],
})
