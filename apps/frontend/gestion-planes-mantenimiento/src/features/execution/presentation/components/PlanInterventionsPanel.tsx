/**
 * Panel con el historial de intervenciones del plan y, para el operario, acción para solicitar reinspección de sus propias intervenciones.
 */

import { RotateCcw } from "lucide-react";
import { useState } from "react";
import { isOperator } from "#/shared/domain/auth/accessSpecs";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import { Badge } from "#/shared/components/Badge";
import { Button } from "#/shared/components/Button";
import { DataTable } from "#/shared/components/DataTable";
import type { Column } from "#/shared/components/DataTable";
import { InterventionResultBadge } from "#/shared/components/DomainBadge";
import { EmptyState } from "#/shared/components/EmptyState";
import { ErrorState } from "#/shared/components/ErrorState";
import { LoadingState } from "#/shared/components/LoadingState";
import { formatDateTime } from "#/shared/utils/formatDateTime";
import type { ExecutionIntervention } from "../../domain/entities/executionPlan";
import { usePlanInterventions } from "../hooks/usePlanInterventions";
import { InterventionReinspectionModal } from "./InterventionReinspectionModal";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/execution.module.css";

interface PlanInterventionsPanelProps {
  planId: string;
  planCode?: string;
  allowReinspectionRequest?: boolean;
}

/**
 * Historial de intervenciones.
 *
 * @param props - `planId`, `planCode` opcional y `allowReinspectionRequest`.
 * La acción de reinspección solo aparece si `allowReinspectionRequest`, el usuario es operario con `operatorId` y la intervención es suya (`row.operatorId === user.operatorId`).
 */
export function PlanInterventionsPanel({
  planId,
  planCode,
  allowReinspectionRequest = false,
}: PlanInterventionsPanelProps) {
  const query = usePlanInterventions(planId);
  const { user, can } = useAuthorization();
  const [selected, setSelected] = useState<ExecutionIntervention | null>(null);
  const canRequest =
    allowReinspectionRequest && can(isOperator) && Boolean(user?.operatorId);

  const columns: Column<ExecutionIntervention>[] = [
    {
      key: "date",
      header: "Fecha",
      accessor: (row) => row.createdAt,
      sortable: true,
      render: (row) => formatDateTime(row.createdAt),
    },
    {
      key: "task",
      header: "Tarea",
      accessor: (row) => row.taskTitle,
      sortable: true,
      render: (row) => (
        <div className={styles.interventionCell}>
          <strong>{row.taskTitle}</strong>
          <small>{row.taskId}</small>
        </div>
      ),
    },
    {
      key: "operator",
      header: "Operario",
      accessor: (row) => row.operatorName,
      sortable: true,
    },
    {
      key: "result",
      header: "Resultado",
      accessor: (row) => row.result,
      sortable: true,
      render: (row) => <InterventionResultBadge result={row.result} />,
    },
    {
      key: "notes",
      header: "Notas",
      accessor: (row) => row.notes,
      render: (row) => (
        <span className={styles.interventionNotes}>{row.notes}</span>
      ),
    },
  ];

  if (canRequest) {
    columns.push({
      key: "actions",
      header: "Acciones",
      accessor: () => "",
      render: (row) =>
        row.operatorId === user?.operatorId ? (
          <Button
            variant="subtle"
            size="small"
            icon={<RotateCcw size={13} aria-hidden="true" />}
            onClick={() => setSelected(row)}
          >
            Solicitar reinspección
          </Button>
        ) : (
          <span className={styles.muted}>—</span>
        ),
    });
  }

  return (
    <section className={sharedStyles.panel}>
      <div className={sharedStyles.panelHeader}>
        <div>
          <h2 className={sharedStyles.panelTitle}>
            Historial de intervenciones
          </h2>
          <p className={sharedStyles.panelSubtitle}>
            Intervenciones registradas{planCode ? ` en ${planCode}` : ""} según
            el backend.
          </p>
        </div>
        <Badge tone="neutral">{query.data?.length ?? 0} intervenciones</Badge>
      </div>
      <div className={sharedStyles.panelBody} style={{ paddingTop: 12 }}>
        {query.isPending ? (
          <LoadingState label="Cargando historial de intervenciones…" />
        ) : null}
        {query.isError ? (
          <ErrorState
            message="No fue posible cargar el historial de intervenciones."
            onRetry={() => void query.refetch()}
          />
        ) : null}
        {query.isSuccess ? (
          query.data.length > 0 ? (
            <DataTable
              rows={query.data}
              columns={columns}
              getRowId={(row) => row.id}
              caption={`Historial de intervenciones${planCode ? ` del plan ${planCode}` : ""}`}
              initialSort={{ key: "date", direction: "desc" }}
              emptyMessage="El plan todavía no tiene intervenciones registradas."
            />
          ) : (
            <EmptyState
              title="Sin intervenciones registradas"
              description="Cuando se registre una intervención aparecerá en este historial."
            />
          )
        ) : null}
      </div>
      <InterventionReinspectionModal
        open={Boolean(selected)}
        planId={planId}
        intervention={selected}
        onClose={() => setSelected(null)}
      />
    </section>
  );
}
