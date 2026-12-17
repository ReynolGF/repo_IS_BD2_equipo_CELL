/**
 * Panel de planes que requieren atención (validados, aprobados o en ejecución); enlaza al detalle del plan o a ejecución según el permiso `plans.view`.
 */

import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import { Badge } from "#/shared/components/Badge";
import { ProgressBar } from "#/shared/components/ProgressBar";
import sharedStyles from "#/shared/styles/components.module.css";
import type { DashboardPriorityPlan } from "../../domain/models/DashboardSummary";
import styles from "../styles/dashboard.module.css";

interface DashboardPriorityPlansPanelProps {
  plans: DashboardPriorityPlan[];
}

/**
 * Lista de planes prioritarios con avance y estado.
 *
 * @param props - `plans`.
 * Para roles sin `plans.view` enlaza a `/execution?plan=...` en lugar del detalle del plan.
 */
export function DashboardPriorityPlansPanel({
  plans,
}: DashboardPriorityPlansPanelProps) {
  const { hasPermission } = useAuthorization();
  const canViewPlans = hasPermission("plans.view");

  return (
    <section className={sharedStyles.panel}>
      <div className={sharedStyles.panelHeader}>
        <div>
          <h2 className={sharedStyles.panelTitle}>
            Planes que requieren atención
          </h2>
          <p className={sharedStyles.panelSubtitle}>
            Revisión, asignación o ejecución en curso.
          </p>
        </div>
        <Link
          to="/plans"
          search={{ view: "board", q: "", status: "", line: "" }}
          className={styles.panelLink}
        >
          Ver todos <ArrowUpRight size={13} aria-hidden="true" />
        </Link>
      </div>
      <div className={sharedStyles.panelBody}>
        <ul className={styles.planList}>
          {plans.map((plan) => (
            <li key={plan.id}>
              {canViewPlans ? (
                <Link
                  to="/plans/$planId"
                  params={{ planId: plan.id }}
                  className={styles.planRow}
                >
                  <PlanRowContent plan={plan} />
                </Link>
              ) : (
                <Link
                  to="/execution"
                  search={{ plan: plan.id }}
                  className={styles.planRow}
                >
                  <PlanRowContent plan={plan} />
                </Link>
              )}
            </li>
          ))}
          {plans.length === 0 ? (
            <li className={styles.emptyRow}>
              No hay planes pendientes de atención.
            </li>
          ) : null}
        </ul>
      </div>
    </section>
  );
}

function PlanRowContent({ plan }: { plan: DashboardPriorityPlan }) {
  return (
    <>
      <span className={styles.planCode}>{plan.code}</span>
      <div className={styles.planInfo}>
        <strong>{plan.lineName}</strong>
        <small>
          {plan.tasksCount} tareas · {plan.createdByName}
        </small>
      </div>
      <div className={styles.planProgress}>
        <ProgressBar value={plan.progress} label={`Avance de ${plan.code}`} />
        <span>{plan.progress}%</span>
      </div>
      <Badge tone={plan.statusTone}>{plan.statusLabel}</Badge>
      <ArrowRight size={14} className={styles.planArrow} aria-hidden="true" />
    </>
  );
}
