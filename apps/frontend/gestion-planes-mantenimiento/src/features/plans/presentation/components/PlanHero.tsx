/**
 * Bloque hero del detalle de plan con línea, estado, avance, tareas registradas, fecha de creación y operarios (si el rol puede verlos).
 */

import { CalendarDays, Layers3, ListChecks, UserRound } from "lucide-react";
import { PlanStatusBadge } from "#/shared/components/DomainBadge";
import { ProgressBar } from "#/shared/components/ProgressBar";
import { formatDate } from "#/shared/utils/formatDate";
import type { Plan } from "../../domain/entities/plan";
import styles from "../styles/planes.module.css";

interface PlanHeroProps {
  plan: Plan;
  completedTasks: number;
  canViewAssignments: boolean;
}

/**
 * Cabecera del plan.
 *
 * @param props - `plan`, `completedTasks` y `canViewAssignments`.
 */
export function PlanHero({
  plan,
  completedTasks,
  canViewAssignments,
}: PlanHeroProps) {
  return (
    <section className={styles.detailHero}>
      <div className={styles.heroHeader}>
        <div>
          <span className={styles.heroEyebrow}>Plan de mantenimiento</span>
          <h2>{plan.lineName}</h2>
          <p>
            {plan.parameters.systemCoverage}% de cobertura de sistemas y equipos
          </p>
        </div>
        <PlanStatusBadge status={plan.status} />
      </div>

      <div className={styles.heroMetrics}>
        <div>
          <span>
            <ListChecks size={14} aria-hidden="true" /> Avance
          </span>
          <strong>{plan.progress}%</strong>
          <ProgressBar value={plan.progress} label="Avance del plan" />
        </div>
        <div>
          <span>
            <Layers3 size={14} aria-hidden="true" /> Tareas
          </span>
          <strong>
            {completedTasks}/{plan.tasks.length}
          </strong>
          <small>registradas</small>
        </div>
        <div>
          <span>
            <CalendarDays size={14} aria-hidden="true" /> Creación
          </span>
          <strong>{formatDate(plan.createdAt)}</strong>
          <small>por {plan.createdByName}</small>
        </div>
        {canViewAssignments ? (
          <div>
            <span>
              <UserRound size={14} aria-hidden="true" /> Operarios
            </span>
            <strong>{plan.assignedOperators.length}</strong>
            <small>
              {plan.assignedOperators.map((operator) => operator.name).join(", ") ||
                "Sin asignar"}
            </small>
          </div>
        ) : null}
      </div>
    </section>
  );
}
