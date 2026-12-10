import { validations } from '../../mocks/demoData'
import { Panel } from '../ui/Panel'
import { StatusBadge } from '../ui/StatusBadge'

export function StatusPanel() {
  return (
    <Panel title="Validação do projeto">
      {validations.map(item => (
        <div className="validation-row" key={item.id}>
          <span>{item.name}</span>
          <StatusBadge status={item.status} />
        </div>
      ))}
    </Panel>
  )
}