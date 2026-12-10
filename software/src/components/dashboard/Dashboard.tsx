import { ActivityLog } from './ActivityLog'
import { StatusPanel } from './StatusPanel'

export function Dashboard() {
  return (
    <main className="dashboard">
      <p className="eyebrow">
        GRUPO 02 / TRAINEE 2026.2
      </p>

      <h1>Painel de diagnóstico</h1>

      <p className="subtitle">
        Demonstração isolada de software
      </p>

      <div className="metrics">
        <article className="metric">
          <span>TESTES NATIVOS</span>
          <strong>05/05</strong>
          <small>Aprovados</small>
        </article>

        <article className="metric">
          <span>AMBIENTE</span>
          <strong>Local</strong>
          <small>Sem conexão física</small>
        </article>

        <article className="metric">
          <span>VALIDAÇÃO</span>
          <strong>Parcial</strong>
          <small>Software isolado</small>
        </article>
      </div>

      <div className="dashboard-grid">
        <ActivityLog />
        <StatusPanel />
      </div>
    </main>
  )
}