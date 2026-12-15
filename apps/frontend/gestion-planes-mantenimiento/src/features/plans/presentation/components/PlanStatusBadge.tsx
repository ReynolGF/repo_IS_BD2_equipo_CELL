import { Badge } from '#/shared/components/Badge'
import {
  PLAN_STATUS_LABELS,
  PLAN_STATUS_TONES,
} from '../../domain/entities/plan'
import type { PlanStatus } from '../../domain/entities/plan'

export function PlanStatusBadge({ status }: { status: PlanStatus }) {
  return (
    <Badge tone={PLAN_STATUS_TONES[status]} dot={status === 'en-ejecucion'}>
      {PLAN_STATUS_LABELS[status]}
    </Badge>
  )
}
