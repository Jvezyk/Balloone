import { useEffect, useState } from 'react'
import { ActivityLog } from './ActivityLog'
import { StatusPanel } from './StatusPanel'
import { Panel } from '../ui/Panel'

function formatElapsed(seconds: number) {
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(value => String(value).padStart(2, '0')).join(':')
}

export function Dashboard() {
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    const start = performance.now()
    const timer = window.setInterval(() => {
      setElapsed(Math.floor((performance.now() - start) / 1000))
    }, 250)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <main className="dashboard">
      <p className="eyebrow">GRUPO 02 / TRAINEE 2026.2</p>
      <div className="dashboard-heading">
        <div>
          <h1>Painel Balloone</h1>
          <p className="subtitle">Demonstração offline · Sem conexão física</p>
        </div>
        <div className="session-clock">
          <span>Tempo da sessão local</span>
          <strong>{formatElapsed(elapsed)}</strong>
        </div>
      </div>

      <div className="dashboard-grid demo-layout">
        <Panel title="Visualização da câmera">
          <div className="camera-placeholder">
            <span className="camera-label">OFFLINE</span>
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
              <rect x="2" y="5" width="14" height="14" rx="2" />
              <path d="m16 10 6-3v10l-6-3M2 2l20 20" />
            </svg>
            <strong>Sem transmissão disponível</strong>
            <small>Área reservada para apresentação visual</small>
          </div>
        </Panel>
        <Panel title="Área demonstrativa">
          <div className="demo-placeholder">
            <span className="demo-badge">MODO OFFLINE</span>
            <strong>Interface sem acionamento físico</strong>
            <p>Espaço reservado para a demonstração do layout.</p>
          </div>
        </Panel>
        <ActivityLog />
        <StatusPanel />
      </div>
    </main>
  )
}
