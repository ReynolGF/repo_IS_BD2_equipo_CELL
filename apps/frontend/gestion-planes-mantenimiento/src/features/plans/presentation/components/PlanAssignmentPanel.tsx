/**
 * Panel lateral del plan con los operarios asignados y el botón para abrir la asignación.
 */

import { UserCheck } from "lucide-react";
import { Avatar } from "#/shared/components/Avatar";
import { Badge } from "#/shared/components/Badge";
import { Button } from "#/shared/components/Button";
import { formatDate } from "#/shared/utils/formatDate";
import type { Plan } from "../../domain/entities/plan";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/planes.module.css";

interface PlanAssignmentPanelProps {
  plan: Plan;
  canAssignPlan: boolean;
  onAssign: () => void;
}

/**
 * Resumen de asignaciones del plan.
 *
 * @param props - `plan`, `canAssignPlan` y `onAssign`.
 * El backend asigna el plan completo a cada operario (no reparte tareas individuales), por lo
 * que cada operario se muestra como asignado con su fecha y sin conteos de tareas inventados.
 */
export function PlanAssignmentPanel({
  plan,
  canAssignPlan,
  onAssign,
}: PlanAssignmentPanelProps) {
  return (
    <section className={sharedStyles.panel}>
      <div className={sharedStyles.panelHeader}>
        <div>
          <h2 className={sharedStyles.panelTitle}>Asignación</h2>
          <p className={sharedStyles.panelSubtitle}>
            Operarios responsables de la ejecución.
          </p>
        </div>
        <UserCheck size={17} aria-hidden="true" />
      </div>
      <div className={sharedStyles.panelBody}>
        {plan.assignedOperators.length === 0 ? (
          <p className="hint">Plan pendiente de asignación a operarios.</p>
        ) : (
          <ul className={styles.operatorList}>
            {plan.assignedOperators.map((operator) => (
              <li key={operator.id}>
                <Avatar name={operator.name} soft />
                <div>
                  <strong>{operator.name}</strong>
                  <small>Asignado el {formatDate(operator.assignedAt)}</small>
                </div>
                <Badge tone="info">Asignado</Badge>
              </li>
            ))}
          </ul>
        )}
        {canAssignPlan ? (
          <Button
            variant="subtle"
            fullWidth
            onClick={onAssign}
            icon={<UserCheck size={15} aria-hidden="true" />}
          >
            Asignar operarios
          </Button>
        ) : null}
      </div>
    </section>
  );
}
