/**
 * Tabla de planes en ejecución para jefes, técnicos y administradores, con operarios (si aplica), avance, estado, reinspecciones y cierre de plan.
 */

import { Check, ClipboardList, UserRound } from "lucide-react";
import { Badge } from "#/shared/components/Badge";
import { DataTable } from "#/shared/components/DataTable";
import type { Column } from "#/shared/components/DataTable";
import { ProgressBar } from "#/shared/components/ProgressBar";
import { RowActionButton, RowActions } from "#/shared/components/RowActions";
import type { ExecutionPlan } from "../../domain/entities/executionPlan";
import { canExecuteAction } from "../../domain/state/executionWorkflow";
import { EXECUTION_STATUS_META } from "../utils/executionLabels";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/execution.module.css";

interface ExecutionOverviewTableProps {
  plans: ExecutionPlan[];
  canViewOperators: boolean;
  canClosePlans: boolean;
  isCompleting: boolean;
  onComplete: (plan: ExecutionPlan) => void;
  onOpenPlan: (plan: ExecutionPlan) => void;
}

/** Tabla general de planes en ejecución para jefes, técnicos y administradores. */
export function ExecutionOverviewTable({
  plans,
  canViewOperators,
  canClosePlans,
  isCompleting,
  onComplete,
  onOpenPlan,
}: ExecutionOverviewTableProps) {
  const overviewColumns: Column<ExecutionPlan>[] = [
    {
      key: "code",
      header: "Plan",
      accessor: (plan) => plan.code,
      sortable: true,
      render: (plan) => (
        <div className={styles.planLink}>
          <strong>{plan.code}</strong>
          <small>{plan.lineName}</small>
        </div>
      ),
    },
    ...(canViewOperators
      ? [
          {
            key: "operators",
            header: "Operarios",
            accessor: (plan: ExecutionPlan) => plan.operators.join(", "),
            sortable: true,
            render: (plan: ExecutionPlan) => (
              <span className={styles.operatorNames}>
                <UserRound size={13} aria-hidden="true" />{" "}
                {plan.operators.join(", ") || "Sin asignar"}
              </span>
            ),
          } satisfies Column<ExecutionPlan>,
        ]
      : []),
    {
      key: "tasks",
      header: "Tareas",
      accessor: (plan) =>
        `${plan.tasks.filter((task) => task.completed).length}/${plan.tasks.length}`,
      render: (plan) => (
        <span className={styles.taskCount}>
          {plan.tasks.filter((task) => task.completed).length}/
          {plan.tasks.length}
        </span>
      ),
    },
    {
      key: "progress",
      header: "Avance",
      accessor: (plan) => plan.progress,
      sortable: true,
      width: "180px",
      render: (plan) => (
        <div className={styles.progressCell}>
          <ProgressBar value={plan.progress} label={`Avance de ${plan.code}`} />
          <span>{plan.progress}%</span>
        </div>
      ),
    },
    {
      key: "status",
      header: "Estado",
      accessor: (plan) => plan.status,
      sortable: true,
      render: (plan) => (
        <Badge tone={EXECUTION_STATUS_META[plan.status].tone} dot>
          {EXECUTION_STATUS_META[plan.status].label}
        </Badge>
      ),
    },
    {
      key: "reinspections",
      header: "Reinspecciones",
      accessor: (plan) => plan.reinspections.length,
      sortable: true,
      align: "center",
      render: (plan) =>
        plan.reinspections.length > 0 ? (
          <Badge tone="warning">{plan.reinspections.length}</Badge>
        ) : (
          <span className={styles.muted}>—</span>
        ),
    },
  ];

  if (canClosePlans) {
    overviewColumns.push({
      key: "actions",
      header: "",
      accessor: () => "",
      align: "right",
      render: (plan) =>
        canExecuteAction("complete", plan.status) ? (
          <RowActions>
            <RowActionButton
              label="Cerrar plan"
              icon={<Check size={15} aria-hidden="true" />}
              disabled={isCompleting}
              onClick={() => onComplete(plan)}
            />
          </RowActions>
        ) : (
          <span className={styles.muted}>—</span>
        ),
    });
  }

  return (
    <section className={sharedStyles.panel}>
      <div className={sharedStyles.panelHeader}>
        <div>
          <h2 className={sharedStyles.panelTitle}>Planes en ejecución</h2>
          <p className={sharedStyles.panelSubtitle}>
            {canViewOperators
              ? "Asignación, avance y reinspecciones registradas. Toca una fila para abrir el plan."
              : "Avance y reinspecciones registradas. Toca una fila para abrir el plan."}
          </p>
        </div>
        <Badge tone="neutral">
          <ClipboardList size={12} aria-hidden="true" /> {plans.length} planes
        </Badge>
      </div>
      <div className={sharedStyles.panelBody} style={{ paddingTop: 12 }}>
        <DataTable
          rows={plans}
          columns={overviewColumns}
          getRowId={(plan) => plan.id}
          caption={
            canViewOperators
              ? "Planes en ejecución asignados a operarios"
              : "Planes en ejecución visibles"
          }
          initialSort={{ key: "progress", direction: "desc" }}
          onRowClick={onOpenPlan}
        />
      </div>
    </section>
  );
}
