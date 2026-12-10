import type {
  ValidationStatus
} from '../../types/diagnostics'

const labels = {
  validated: 'Validado',
  pending: 'Pendente',
  partial: 'Parcial'
}

export function StatusBadge({
  status
}: {
  status: ValidationStatus
}) {
  return (
    <span className={`status-badge ${status}`}>
      {labels[status]}
    </span>
  )
}