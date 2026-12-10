import type { LogEntry, LogLevel } from '../types/diagnostics'

export type LogFilter = 'ALL' | LogLevel

export function filterLogs(entries: readonly LogEntry[], filter: LogFilter) {
  return entries.filter(entry => filter === 'ALL' || entry.level === filter)
}

export function formatLogExport(entries: readonly LogEntry[]) {
  return [
    'BALLOONE - Grupo 2',
    'Registros demonstrativos de software (offline)',
    '',
    ...entries.map(entry => '[' + entry.level + '] ' + entry.message)
  ].join('\n')
}
