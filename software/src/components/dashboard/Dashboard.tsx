import { useEffect, useState } from 'react'
import { ActivityLog } from './ActivityLog'
import { StatusPanel } from './StatusPanel'

function formatElapsed(seconds: number) {
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(value => String(value).padStart(2, '0')).join(':')
}

function JoystickPreview({ label }: { label: string }) {
  return (
    <figure className="stick-preview">
      <svg viewBox="0 0 160 160" aria-hidden="true">
        <circle cx="80" cy="80" r="74" className="stick-base" />
        <circle cx="80" cy="80" r="53" className="stick-ring" />
        <path d="M80 6V154M6 80H154" className="stick-axis" />
        <circle cx="80" cy="80" r="30" className="stick-knob" />
        <circle cx="80" cy="80" r="21" className="stick-center" />
      </svg>
      <figcaption>{label} · Prévia visual</figcaption>
    </figure>
  )
}

export function Dashboard() {
  const [elapsed, setElapsed] = useState(0)
  const [showDiagnostics, setShowDiagnostics] = useState(false)

  useEffect(() => {
    const start = performance.now()
    const timer = window.setInterval(() => {
      setElapsed(Math.floor((performance.now() - start) / 1000))
    }, 250)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <main className="dashboard fpv-demo">
      <div className="fpv-toolbar">
        <div>
          <p className="eyebrow">GRUPO 02 / TRAINEE 2026.2</p>
          <h1>Balloone <small> / Demo</small></h1>
        </div>
        <button type="button" className="fpv-debug-button" aria-expanded={showDiagnostics} aria-controls="fpv-diagnostics" onClick={() => setShowDiagnostics(value => !value)}>
          {showDiagnostics ? 'Ocultar diagnóstico' : 'Diagnóstico'}
        </button>
      </div>
      <div className="fpv-stage">
        <section className="fpv-camera" aria-label="Prévia da câmera">
          <div className="fpv-hud">
            <span>CAM 01 · OFFLINE</span>
            <span>SESSÃO {formatElapsed(elapsed)}</span>
          </div>
          <div className="fpv-camera-empty">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
              <rect x="2" y="5" width="14" height="14" rx="2" />
              <path d="m16 10 6-3v10l-6-3M2 2l20 20" />
            </svg>
            <strong>Sem transmissão disponível</strong>
            <small>Prévia offline, sem conexão física</small>
          </div>
          <div className="fpv-camera-caption">VISUALIZAÇÃO DEMONSTRATIVA</div>
        </section>
        <section className="fpv-controls" aria-label="Composição visual do controlador">
          <JoystickPreview label="Movimento" />
          <div className="fpv-center">
            <span className="demo-badge">OFFLINE</span>
            <small>Controles ilustrativos</small>
          </div>
          <JoystickPreview label="Direção" />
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
