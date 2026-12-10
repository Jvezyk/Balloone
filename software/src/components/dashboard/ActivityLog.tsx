import { useState } from 'react'
import { logs } from '../../mocks/demoData'
import type { LogLevel } from '../../types/diagnostics'
import { Panel } from '../ui/Panel'

type Filter = 'ALL' | LogLevel

const filters: Filter[] = [
  'ALL',
  'INFO',
  'OK',
  'WARN',
  'ERROR'
]

export function ActivityLog() {
  const [filter, setFilter] = useState<Filter>('ALL')
  const [entries, setEntries] = useState([...logs])

  const filteredLogs = entries.filter(
    log => filter === 'ALL' || log.level === filter
  )

  function exportLogs() {
    const content = [
      'BALLOONE - Grupo 2',
      'Registros demonstrativos de software',
      '',
      ...filteredLogs.map(
        log => `[${log.level}] ${log.message}`
      )
    ].join('\n')

    const blob = new Blob([content], {
      type: 'text/plain;charset=utf-8'
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = 'balloone-diagnostico.txt'
    link.click()

    URL.revokeObjectURL(url)
  }

  function restoreLogs() {
    setEntries([...logs])
    setFilter('ALL')
  }

  return (
    <Panel title="Registro de eventos">
      <div className="log-toolbar">
        <div className="log-filters">
          {filters.map(item => (
            <button
              key={item}
              type="button"
              className={
                `filter-button ${filter === item ? 'active' : ''}`
              }
              aria-pressed={filter === item}
              onClick={() => setFilter(item)}
            >
              {item === 'ALL' ? 'Todos' : item}
            </button>
          ))}
        </div>
      </div>

      <div className="activity-log" aria-live="polite">
        {filteredLogs.length === 0 ? (
          <p className="empty-state">
            Nenhum evento encontrado.
          </p>
        ) : (
          filteredLogs.map(log => (
            <div className="log-entry" key={log.id}>
              <span className={`log-level ${log.level}`}>
                {log.level}
              </span>

              <span>{log.message}</span>
            </div>
          ))
        )}
      </div>

      <div className="log-footer">
        <span>
          {filteredLogs.length} de {entries.length} eventos
        </span>

        <div className="log-actions">
          <button
            type="button"
            onClick={restoreLogs}
          >
            Restaurar
          </button>

          <button
            type="button"
            onClick={() => setEntries([])}
            disabled={entries.length === 0}
          >
            Limpar
          </button>

          <button
            type="button"
            onClick={exportLogs}
            disabled={filteredLogs.length === 0}
          >
            Exportar
          </button>
        </div>
      </div>
    </Panel>
  )
}