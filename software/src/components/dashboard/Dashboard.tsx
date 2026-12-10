import { useEffect, useRef, useState } from 'react'
import { ActivityLog } from './ActivityLog'
import { StatusPanel } from './StatusPanel'
import { JoystickPreview } from './JoystickPreview'

declare const __BALLOONE_HARDWARE__: boolean

function formatElapsed(seconds: number) {
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(value => String(value).padStart(2, '0')).join(':')
}

export function Dashboard() {
  const [elapsed, setElapsed] = useState(0)
  const [showDiagnostics, setShowDiagnostics] = useState(false)

  const [enabled, setEnabled] = useState(false)
  const [axes, setAxes] = useState([0, 0])
  const input = useRef([0, 0])
  const [status, setStatus] = useState('Parado')
  const [frame, setFrame] = useState(0)
  const frameTimer = useRef(0)
  const [cameraError, setCameraError] = useState(false)
  const live = __BALLOONE_HARDWARE__

  function axis(index: number, value: number) {
    if (!enabled) return
    input.current[index] = value
    setAxes([...input.current])
  }

  useEffect(() => {
    if (!enabled) return
    let closed = false
    let next = 0
    function stop() {
      closed = true
      input.current = [0, 0]
      setAxes([0, 0])
      setEnabled(false)
      setStatus('Parado')
    }
    function visibility() { if (document.hidden) stop() }
    async function send() {
      const [throttle, steering] = input.current
      try {
        const r = await fetch(`/drive?throttle=${throttle}&steering=${steering}`, {
          method: 'POST', signal: AbortSignal.timeout(live ? 1000 : 4000),
        })
        if (!r.ok) {
          const detail = !live && await r.json().catch(() => null)
          throw new Error(detail?.error || 'Sem resposta do firmware')
        }
        const output = await r.json()
        if (closed) return
        setStatus(`Esq. ${output.left}% · Dir. ${output.right}%`)
        next = window.setTimeout(send, 80)
      } catch (error) {
        if (!closed) {
          stop()
          setStatus(error instanceof Error && error.name === 'Error' ? error.message : 'Sem resposta do firmware')
        }
      }
    }
    void send()
    window.addEventListener('blur', stop)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      closed = true
      input.current = [0, 0]
      setAxes([0, 0])
      clearTimeout(next)
      window.removeEventListener('blur', stop)
      document.removeEventListener('visibilitychange', visibility)
      void fetch('/drive?throttle=0&steering=0', { method: 'POST', keepalive: true }).catch(() => {})
    }
  }, [enabled, live])

  function nextFrame(failed: boolean) {
    setCameraError(failed)
    clearTimeout(frameTimer.current)
    frameTimer.current = window.setTimeout(() => setFrame(n => n + 1), failed ? 1500 : 80)
  }
  useEffect(() => () => clearTimeout(frameTimer.current), [])

  useEffect(() => {
    const start = performance.now()
    const timer = window.setInterval(() => {
      setElapsed(Math.floor((performance.now() - start) / 1000))
    }, 250)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <main className="dashboard fpv-demo">
      <div className="fpv-stage">
        <section className="fpv-camera" aria-label="Prévia da câmera">
          <div className="fpv-hud">
            <span>CAM 01 · {live ? (cameraError ? 'SEM IMAGEM' : 'ESP32') : 'OFFLINE'}</span>
            <div className="fpv-hud-actions">
              <span>SESSÃO {formatElapsed(elapsed)}</span>
              <button type="button" className="fpv-debug-button" aria-expanded={showDiagnostics} aria-controls="fpv-diagnostics" onClick={() => setShowDiagnostics(value => !value)}>
                {showDiagnostics ? 'Ocultar diagnóstico' : 'Diagnóstico'}
              </button>
            </div>
          </div>
          {live && <img alt="Câmera frontal do Balloone" src={`/frame?t=${frame}`}
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
            onLoad={() => nextFrame(false)} onError={() => nextFrame(true)} />}
          {(!live || cameraError) && <div className="fpv-camera-empty">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
              <rect x="2" y="5" width="14" height="14" rx="2" />
              <path d="m16 10 6-3v10l-6-3M2 2l20 20" />
            </svg>
            <strong>Sem transmissão disponível</strong>
            <small>{live ? 'Aguardando a OV2640' : 'Bancada sem câmera conectada'}</small>
          </div>}
          <div className="fpv-camera-caption">{live ? 'CÂMERA FRONTAL' : 'BANCADA LOCAL'}</div>
        </section>
        <section className="fpv-controls" aria-label="Composição visual do controlador">
          <JoystickPreview label="Movimento" vertical value={axes[0]} change={v => axis(0, v)} />
          <div className="fpv-center">
            <button type="button" className="fpv-debug-button" onClick={() => {
              setStatus('Parado')
              setEnabled(v => !v)
            }}>{enabled ? 'Parar' : live ? 'Ativar carrinho' : 'Testar controles'}</button>
            <small>{status}</small>
          </div>
          <JoystickPreview label="Direção" value={axes[1]} change={v => axis(1, v)} />
        </section>
        <section id="fpv-diagnostics" className="fpv-diagnostics" hidden={!showDiagnostics} aria-label="Diagnóstico demonstrativo">
          <div className="fpv-overlay-heading">
            <h2>Diagnóstico da sessão</h2>
            <button type="button" className="fpv-debug-button" onClick={() => setShowDiagnostics(false)}>Fechar</button>
          </div>
          <ActivityLog />
          <StatusPanel />
        </section>
      </div>
    </main>
  )
}

