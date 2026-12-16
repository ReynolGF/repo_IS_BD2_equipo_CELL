/**
 * Tablero kanban de planes: una columna por estado (`PLAN_STATUS_ORDER`) filtrada por el estado seleccionado.
 */

import { PLAN_STATUS_LABELS, type PlanStatus } from "#/shared/types/domain";
import type { Plan } from "../../domain/entities/plan";
import { PlanCard } from "./PlanCard";
import styles from "../styles/planes.module.css";

const STATUS_ACCENT: Record<PlanStatus, string> = {
  borrador: "var(--text-muted)",
  "pendiente-revision": "var(--warning)",
  rechazado: "var(--danger)",
  aprobado: "var(--success)",
  asignado: "var(--info)",
  "en-ejecucion": "var(--primary)",
  completado: "var(--success)",
};

interface PlanBoardProps {
  plans: Plan[];
  statuses: readonly PlanStatus[];
  statusFilter: string;
}

/**
 * Tablero de planes.
 *
 * @param props - `plans`, `statuses` y `statusFilter`.
 * Renderiza `PlanCard` en la columna de su estado.
 */
export function PlanBoard({ plans, statuses, statusFilter }: PlanBoardProps) {
  return (
    <div className={styles.board} aria-label="Tablero de planes por estado">
      {statuses
        .filter((status) => !statusFilter || status === statusFilter)
        .map((status) => {
          const columnPlans = plans.filter((plan) => plan.status === status);
          return (
            <section key={status} className={styles.boardColumn}>
              <header className={styles.boardColumnHeader}>
                <span
                  className={styles.statusDot}
                  style={{ background: STATUS_ACCENT[status] }}
                  aria-hidden="true"
                />
                <h2>{PLAN_STATUS_LABELS[status]}</h2>
                <span className={styles.columnCount}>{columnPlans.length}</span>
              </header>
              <div className={styles.boardCards}>
                {columnPlans.map((plan) => (
                  <PlanCard key={plan.id} plan={plan} />
                ))}
                {columnPlans.length === 0 ? (
                  <p className={styles.boardEmpty}>
                    Sin planes en este estado.
                  </p>
                ) : null}
              </div>
            </section>
          );
        })}
    </div>
  );
}
