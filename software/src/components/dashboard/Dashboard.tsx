import { useCallback, useEffect, useRef, useState } from 'react'
import { ActivityLog } from './ActivityLog'
import { StatusPanel } from './StatusPanel'
import { JoystickPreview } from './JoystickPreview'

declare const __BALLOONE_HARDWARE__: boolean

const driveKeys = new Set(['w', 'a', 's', 'd'])

function formatElapsed(seconds: number) {
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(value => String(value).padStart(2, '0')).join(':')
}

export function Dashboard() {
  const [elapsed, setElapsed] = useState(0)
  const [showDiagnostics, setShowDiagnostics] = useState(false)

  const [paused, setPaused] = useState(false)
  const [foreground, setForeground] = useState(() => !document.hidden)
  const [ready, setReady] = useState(false)
  const enabled = foreground && !paused
  const [axes, setAxes] = useState([0, 0])
  const input = useRef([0, 0])
  const [videoStats, setVideoStats] = useState('')
  const [status, setStatus] = useState('Conectando…')
  const [videoAttempt, setVideoAttempt] = useState(0)
  const frameTimer = useRef(0)
  const [cameraPaused, setCameraPaused] = useState(false)
  const [cameraError, setCameraError] = useState(false)
  const live = __BALLOONE_HARDWARE__
  const streamPath = window.location.hostname === '192.168.4.1'
    ? 'http://192.168.4.1:82/stream' : '/stream'

  const pointerAxes = useRef([0, 0])
  const pressed = useRef(new Set<string>())
  const refreshAxes = useCallback(() => {
    const keys = pressed.current
    const [throttle, steering] = pointerAxes.current
    input.current = [
      keys.has('w') || keys.has('s') ? 60 * (Number(keys.has('w')) - Number(keys.has('s'))) : throttle,
      keys.has('a') || keys.has('d') ? 40 * (Number(keys.has('d')) - Number(keys.has('a'))) : steering,
    ]
    setAxes(previous => previous[0] === input.current[0] && previous[1] === input.current[1] ? previous : [...input.current])
  }, [])

  function axis(index: number, value: number) {
    if (!enabled || !ready) return
    pointerAxes.current[index] = value
    refreshAxes()
  }

  useEffect(() => {
    const leave = () => setForeground(false)
    const enter = () => setForeground(!document.hidden)
    const rotate = () => setPaused(true)
    window.addEventListener('orientationchange', rotate)
    window.addEventListener('blur', leave)
    window.addEventListener('focus', enter)
    document.addEventListener('visibilitychange', enter)
    return () => {
      window.removeEventListener('orientationchange', rotate)
      window.removeEventListener('blur', leave)
      window.removeEventListener('focus', enter)
      document.removeEventListener('visibilitychange', enter)
    }
  }, [])

  useEffect(() => {
    if (!enabled) return
    setStatus('Conectando…')
    let closed = false
    let next = 0
    let pending: AbortController | undefined
    let acknowledged = false
    let lastResponseMs: number | undefined
    function resetInputs() {
      acknowledged = false
      setReady(false)
      setVideoStats('')
      pressed.current.clear()
      pointerAxes.current = [0, 0]
      input.current = [0, 0]
      setAxes([0, 0])
    }
    function keyDown(e: KeyboardEvent) {
      if (closed || e.defaultPrevented || e.repeat || e.isComposing || e.ctrlKey || e.altKey || e.metaKey) return
      if (e.target instanceof HTMLElement && (e.target.isContentEditable || e.target.closest('input, textarea, select'))) return
      if (e.key === 'Escape') { setPaused(true); return }
      if (!acknowledged) return
      const key = e.key.toLowerCase()
      if (!driveKeys.has(key)) return
      e.preventDefault()
      pressed.current.add(key)
      refreshAxes()
    }
    function keyUp(e: KeyboardEvent) {
      if (!closed && pressed.current.delete(e.key.toLowerCase())) refreshAxes()
    }
    async function send() {
      const [throttle, steering] = acknowledged ? input.current : [0, 0]
      const started = performance.now()
      const request = new AbortController()
      pending = request
      const timer = window.setTimeout(() => request.abort(), live && acknowledged ? 1000 : 4000)
      try {
        const r = await fetch(`/drive?throttle=${throttle}&steering=${-steering}`, {
          method: 'POST', body: '', credentials: 'omit', referrerPolicy: 'no-referrer', signal: request.signal,
        })
        if (!r.ok) {
          const detail = live ? null : await r.json().catch(() => null)
          throw new Error(detail?.error || `Comando recusado pela ESP32 (HTTP ${r.status}).`)
        }
        const output = await r.json().catch(() => null)
        if (!Number.isInteger(output?.left) || !Number.isInteger(output?.right)) {
          throw new Error('A resposta de /drive não contém os comandos das rodas.')
        }
        if (closed) return
        acknowledged = true
        setReady(true)
        if (live) setVideoStats(output.fps > 0
          ? `${output.fps} FPS na ESP · captura ${output.captureMs} ms · envio ${output.sendMs} ms · maior intervalo ${output.gapMs} ms`
            + (output.channel ? ` · canal ${output.channel} · ${(output.jpegBytes / 1024).toFixed(1)} KiB/quadro` : '')
          : output.fps === 0 ? 'aguardando amostra de vídeo' : 'firmware sem medição de FPS')
        setStatus(`Esq. ${output.left}% · Dir. ${output.right}%`)
        const now = performance.now()
        lastResponseMs = Math.round(now - started)
        next = window.setTimeout(send, Math.max(20, 100 - lastResponseMs))
      } catch (error) {
        if (!closed) {
          resetInputs()
          next = window.setTimeout(send, 750)
          const timeoutMessage = lastResponseMs === undefined
            ? 'Conexão sem resposta em 4 s.'
            : `Comando sem resposta. Última resposta em ${lastResponseMs} ms.`
          setStatus(request.signal.aborted ? timeoutMessage
            : error instanceof TypeError ? 'Falha de conexão ao enviar o comando.'
            : error instanceof Error ? error.message : 'Falha ao enviar o comando.')
        }
      } finally {
        clearTimeout(timer)
      }
    }
    void send()
    window.addEventListener('keydown', keyDown)
    window.addEventListener('keyup', keyUp)
    return () => {
      closed = true
      resetInputs()
      window.removeEventListener('keydown', keyDown)
      window.removeEventListener('keyup', keyUp)
      pending?.abort()
      clearTimeout(next)
      void fetch('/drive?throttle=0&steering=0', { method: 'POST', keepalive: true }).catch(() => {})
    }
  }, [enabled, live, refreshAxes])

  const showVideo = live && foreground && !cameraPaused
  function reconnectVideo() {
    setCameraError(true)
    clearTimeout(frameTimer.current)
    frameTimer.current = window.setTimeout(() => setVideoAttempt(n => n + 1), 1500)
  }
  useEffect(() => () => clearTimeout(frameTimer.current), [showVideo])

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
          {live && <div className="fpv-video-metrics">
            <strong>FPS da câmera</strong>
            <span>{cameraPaused ? 'câmera pausada' : cameraError ? 'vídeo desconectado'
              : paused ? 'controles pausados' : !ready ? 'aguardando resposta da ESP32'
              : videoStats || 'aguardando amostra de vídeo'}</span>
          </div>}
          <div className="fpv-hud">
            <span>CAM 01 · {live ? (cameraPaused ? 'PAUSADA' : cameraError ? 'SEM IMAGEM' : 'ESP32') : 'OFFLINE'}</span>
            <div className="fpv-hud-actions">
              {live && <button type="button" className="fpv-debug-button" aria-pressed={cameraPaused} onClick={() => {
                setCameraError(false)
                setCameraPaused(!cameraPaused)
              }}>{cameraPaused ? 'Retomar câmera' : 'Pausar câmera'}</button>}
              <span>SESSÃO {formatElapsed(elapsed)}</span>
              <button type="button" className="fpv-debug-button" aria-expanded={showDiagnostics} aria-controls="fpv-diagnostics" onClick={() => setShowDiagnostics(value => !value)}>
                {showDiagnostics ? 'Ocultar diagnóstico' : 'Diagnóstico'}
              </button>
            </div>
          </div>
          {showVideo && <img className="fpv-video-feed" draggable={false} alt="Câmera frontal do Balloone" src={`${streamPath}?v=${videoAttempt}`}
            style={{ width: '100%', flex: '1 1 0', minHeight: 0, objectFit: 'contain' }}
            onLoad={() => setCameraError(false)} onError={reconnectVideo} />}
          {(!live || (!cameraPaused && cameraError)) && <div className="fpv-camera-empty">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
              <rect x="2" y="5" width="14" height="14" rx="2" />
              <path d="m16 10 6-3v10l-6-3M2 2l20 20" />
            </svg>
            <strong>Sem transmissão disponível</strong>
            <small>{live ? 'Aguardando a OV2640' : 'Bancada sem câmera conectada'}</small>
          </div>}
          <div className="fpv-camera-caption">{live ? 'CÂMERA FRONTAL' : 'BANCADA LOCAL'}</div>
        </section>
        <section className="fpv-controls" aria-label="Controles de movimento e direção"
          onContextMenu={e => e.preventDefault()} onDragStart={e => e.preventDefault()}>
          <JoystickPreview key={String(enabled && ready) + "mov"} label="Movimento" enabled={enabled && ready} vertical value={axes[0]} change={v => axis(0, v)} />
          <div className="fpv-center">
            <button type="button" className="fpv-debug-button" onClick={() => setPaused(value => !value)}>
              {paused ? 'Retomar' : 'Parar'}</button>
            <small role="status">{paused || !foreground ? 'Parado' : status}</small>
            <small className="touch-hint">Toque e arraste. Solte para centralizar.</small>
            <small className="keyboard-hint">W/S · frente e ré<br />A/D · esquerda e direita<br />Esc · parar</small>
          </div>
          <JoystickPreview key={String(enabled && ready) + "dir"} label="Direção" enabled={enabled && ready} value={axes[1]} change={v => axis(1, v)} />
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

