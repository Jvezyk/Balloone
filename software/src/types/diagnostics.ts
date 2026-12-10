export type LogLevel = 'INFO' | 'OK' | 'WARN' | 'ERROR'

export type ValidationStatus =
  | 'validated'
  | 'pending'
  | 'partial'

export interface LogEntry {
  id: number
  level: LogLevel
  message: string
}

export interface ValidationItem {
  id: number
  name: string
  status: ValidationStatus
}