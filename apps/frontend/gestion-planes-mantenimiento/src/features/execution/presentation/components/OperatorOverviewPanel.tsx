/**
 * Panel de resumen del operario con sus líneas y planes asignados; cada plan navega a su selección en la página de ejecución.
 */

import { Badge } from "#/shared/components/Badge";
import type {
  OperatorLine,
  OperatorLinePlans,
} from "../../domain/entities/executionPlan";
import { EXECUTION_STATUS_META } from "../utils/executionLabels";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/execution.module.css";

interface OperatorOverviewPanelProps {
  plans: OperatorLinePlans[];
  lines: OperatorLine[];
  onSelectPlan: (planId: string) => void;
}

/** Resumen del operario: líneas y planes asignados según los endpoints del backend. */
export function OperatorOverviewPanel({
  plans,
  lines,
  onSelectPlan,
}: OperatorOverviewPanelProps) {
  return (
    <section className={sharedStyles.panel}>
      <div className={sharedStyles.panelHeader}>
        <div>
          <h2 className={sharedStyles.panelTitle}>
            Mis líneas y planes asignados
          </h2>
          <p className={sharedStyles.panelSubtitle}>
            Resumen del operario según los endpoints del backend.
            {lines.length > 0
              ? ` Líneas: ${lines.map((line) => line.name).join(", ")}.`
              : ""}
          </p>
        </div>
        <Badge tone="info">{plans.length} líneas con planes</Badge>
      </div>
      <div className={sharedStyles.panelBody}>
        {plans.length === 0 ? (
          <p className="hint">No tienes planes asignados en este momento.</p>
        ) : (
          <div className={styles.operatorOverviewList}>
            {plans.map((group) => (
              <div
                key={group.line.id}
                className={styles.operatorOverviewGroup}
              >
                <div>
                  <strong>{group.line.name}</strong>
                  <small>{group.line.process}</small>
                </div>
                <div className={styles.operatorPlanChips}>
                  {group.plans.map((entry) => (
                    <button
                      key={entry.plan.id}
                      type="button"
                      className={styles.operatorPlanChip}
                      onClick={() => onSelectPlan(entry.plan.id)}
                    >
                      <strong>{entry.plan.code}</strong>
                      <span>
                        {EXECUTION_STATUS_META[entry.plan.status].label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
