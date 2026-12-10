import type {
  LogEntry,
  ValidationItem
} from '../types/diagnostics'

export const logs: LogEntry[] = [
  {
    id: 1,
    level: 'INFO',
    message: 'Ambiente inicializado'
  },
  {
    id: 2,
    level: 'OK',
    message: 'Compilação nativa concluída'
  },
  {
    id: 3,
    level: 'OK',
    message: 'Cinco testes automatizados aprovados'
  },
  {
    id: 4,
    level: 'WARN',
    message: 'Integração física não avaliada'
  }
]

export const validations: ValidationItem[] = [
  {
    id: 1,
    name: 'Ambiente nativo',
    status: 'validated'
  },
  {
    id: 2,
    name: 'Módulo de logs',
    status: 'validated'
  },
  {
    id: 3,
    name: 'Testes automatizados',
    status: 'validated'
  },
  {
    id: 4,
    name: 'Integração física',
    status: 'pending'
  }
]