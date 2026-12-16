/**
 * Tarjeta resumida de un plan para el tablero, con código, estado, línea, creador, fecha, avance, parámetros y operarios asignados; enlaza al detalle.
 */

import { Link } from "@tanstack/react-router";
import { CalendarDays, ChevronRight, ListChecks, UserRound } from "lucide-react";
import type { CSSProperties } from "react";
import { Avatar } from "#/shared/components/Avatar";
import { PlanStatusBadge } from "#/shared/components/DomainBadge";
import { ProgressBar } from "#/shared/components/ProgressBar";
import { formatDate } from "#/shared/utils/formatDate";
import type { Plan } from "../../domain/entities/plan";
import styles from "../styles/planes.module.css";

const STATUS_ACCENT: Record<Plan["status"], string> = {
  borrador: "var(--text-muted)",
  "pendiente-revision": "var(--warning)",
  rechazado: "var(--danger)",
  aprobado: "var(--success)",
  asignado: "var(--info)",
  "en-ejecucion": "var(--primary)",
  completado: "var(--success)",
};

/**
 * Tarjeta de plan.
 *
 * @param props - `plan`.
 * Muestra hasta tres avatares de operarios y el código derivado `PM-AAAA-NNN`.
 */
export function PlanCard({ plan }: { plan: Plan }) {
  return (
    <Link
      to="/plans/$planId"
      params={{ planId: plan.id }}
      className={styles.planCard}
      style={{ "--accent": STATUS_ACCENT[plan.status] } as CSSProperties}
    >
      <div className={styles.planCardTop}>
        <span className={styles.planCode}>{plan.code}</span>
        <PlanStatusBadge status={plan.status} />
      </div>

      <h3 className={styles.planLine}>{plan.lineName}</h3>

      <div className={styles.planMeta}>
        <span>
          <UserRound size={13} aria-hidden="true" />
          {plan.createdByName}
        </span>
        <span>
          <CalendarDays size={13} aria-hidden="true" />
          {formatDate(plan.createdAt)}
        </span>
      </div>

      <div className={styles.planProgressLabel}>
        <span>
          <ListChecks size={13} aria-hidden="true" />
          {plan.tasks.filter((task) => task.completed).length}/
          {plan.tasks.length} tareas
        </span>
        <strong>{plan.progress}%</strong>
      </div>
      <ProgressBar
        value={plan.progress}
        label={`Avance del plan ${plan.code}`}
      />

      <div className={styles.planParameters}>
        <span>{plan.parameters.preventiveShare}% prev.</span>
        <span>{plan.parameters.correctiveShare}% corr.</span>
        <span>{plan.parameters.predictiveShare}% pred.</span>
        <span>· {plan.parameters.systemCoverage}% cobertura</span>
      </div>

      <div className={styles.planCardFooter}>
        <div className={styles.operatorStack}>
          {plan.assignedOperators.length > 0 ? (
            plan.assignedOperators.slice(0, 3).map((operator) => (
              <span key={operator.id} title={operator.name}>
                <Avatar name={operator.name} soft size={26} />
              </span>
            ))
          ) : (
            <span className={styles.unassigned}>Sin operario asignado</span>
          )}
        </div>
        <ChevronRight
          size={16}
          aria-hidden="true"
          className={styles.planChevron}
        />
      </div>
    </Link>
  );
}
