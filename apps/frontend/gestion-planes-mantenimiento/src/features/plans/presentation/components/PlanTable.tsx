/**
 * Vista de tabla de planes con columnas de código, creador, fecha, tareas, cobertura, mezcla, avance y estado; cada fila abre el detalle.
 */

import { Loader2 } from "lucide-react";
import { DataTable } from "#/shared/components/DataTable";
import type { Column } from "#/shared/components/DataTable";
import { PlanStatusBadge } from "#/shared/components/DomainBadge";
import { ProgressBar } from "#/shared/components/ProgressBar";
import { formatDate } from "#/shared/utils/formatDate";
import type { Plan } from "../../domain/entities/plan";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/planes.module.css";

interface PlanTableProps {
  plans: Plan[];
  isFetching: boolean;
  onOpenPlan: (plan: Plan) => void;
}

const COLUMNS: Column<Plan>[] = [
  {
    key: "code",
    header: "Plan",
    accessor: (plan) => plan.code,
    sortable: true,
    render: (plan) => (
      <div className={styles.tableLink}>
        <strong>{plan.code}</strong>
        <small>{plan.lineName}</small>
      </div>
    ),
  },
  {
    key: "creator",
    header: "Creador",
    accessor: (plan) => plan.createdByName,
    sortable: true,
  },
  {
    key: "createdAt",
    header: "Creación",
    accessor: (plan) => plan.createdAt,
    sortable: true,
    render: (plan) => formatDate(plan.createdAt),
  },
  {
    key: "tasks",
    header: "Tareas",
    accessor: (plan) => plan.tasks.length,
    sortable: true,
    align: "center",
  },
  {
    key: "coverage",
    header: "Cobertura",
    accessor: (plan) => plan.parameters.systemCoverage,
    sortable: true,
    align: "center",
    render: (plan) => `${plan.parameters.systemCoverage}%`,
  },
  {
    key: "mix",
    header: "Mezcla P/C/Pd",
    accessor: (plan) =>
      plan.parameters.preventiveShare + plan.parameters.correctiveShare,
    render: (plan) => (
      <span className={styles.mixCell}>
        {plan.parameters.preventiveShare}/{plan.parameters.correctiveShare}/
        {plan.parameters.predictiveShare}
      </span>
    ),
  },
  {
    key: "progress",
    header: "Avance",
    accessor: (plan) => plan.progress,
    sortable: true,
    width: "150px",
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
    render: (plan) => <PlanStatusBadge status={plan.status} />,
  },
];

/**
 * Tabla de planes.
 *
 * @param props - `plans`, `isFetching` y `onOpenPlan`.
 * Usa `DataTable` con orden local.
 */
export function PlanTable({ plans, isFetching, onOpenPlan }: PlanTableProps) {
  return (
    <section className={sharedStyles.panel}>
      <div className={sharedStyles.panelHeader}>
        <div>
          <h2 className={sharedStyles.panelTitle}>Todos los planes</h2>
          <p className={sharedStyles.panelSubtitle}>
            Toca una fila para abrir el plan. Ordena por cualquier columna; el
            alcance depende de tu rol y líneas autorizadas.
          </p>
        </div>
        {isFetching ? (
          <Loader2
            size={16}
            className="spin"
            aria-label="Actualizando planes"
          />
        ) : null}
      </div>
      <div className={sharedStyles.panelBody} style={{ paddingTop: 12 }}>
        <DataTable
          rows={plans}
          columns={COLUMNS}
          getRowId={(plan) => plan.id}
          caption="Planes de mantenimiento accesibles"
          initialSort={{ key: "createdAt", direction: "desc" }}
          onRowClick={onOpenPlan}
        />
      </div>
    </section>
  );
}
