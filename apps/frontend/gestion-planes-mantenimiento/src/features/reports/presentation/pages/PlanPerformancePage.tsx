import { Badge } from "#/shared/components/Badge";
import { DataTable } from "#/shared/components/DataTable";
import type { Column } from "#/shared/components/DataTable";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "#/shared/components/States";
import { TASK_TYPE_LABELS } from "#/shared/types/domain";
import { formatNumber } from "#/shared/utils/formatNumber";
import type { PlanPerformanceRow } from "../../domain/entities/reports";
import { PlanPerformance, SYSTEM_PIE_TONES } from "../components/charts";
import { ReportLayout } from "../components/ReportLayout";
import { ReportSummary } from "../components/ReportSummary";
import { usePlanPerformanceReport } from "../hooks/usePlanPerformanceReport";
import { useReportFilters } from "../hooks/useReportFilters";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/reports.module.css";

export function PlanPerformancePage() {
  const filters = useReportFilters();
  const reportQuery = usePlanPerformanceReport(filters.lineId, filters.days);
  const report = reportQuery.data;
  const disclaimer =
    "Datos tomados del reporte de comparación de planes y del detalle de cada plan. El nombre del plan no existe en el backend; se muestra el código derivado PM-AAAA-NNN, creador, fecha de creación, motivos de desequilibrio y el cruce de criticidad por sistema dentro de cada plan. El período filtra en el cliente por fecha de creación del plan.";

  const columns: Column<PlanPerformanceRow>[] = [
    {
      key: "plan",
      header: "Plan",
      accessor: (row) => row.planCode,
      sortable: true,
      render: (row) => (
        <div className={styles.cellStack}>
          <strong>{row.planCode}</strong>
        </div>
      ),
    },
    {
      key: "line",
      header: "Línea",
      accessor: (row) => row.lineName,
      sortable: true,
    },
    {
      key: "system",
      header: "Sistema",
      accessor: (row) => row.systemName,
      sortable: true,
      render: (row) => (
        <strong className={styles.strongCell}>{row.systemName}</strong>
      ),
    },
    {
      key: "tasks",
      header: "Tareas",
      accessor: (row) => row.tasks,
      sortable: true,
      align: "center",
      render: (row) => (
        <span className={styles.numberHighlight}>{row.tasks}</span>
      ),
    },
    {
      key: "high",
      header: "Alta",
      accessor: (row) => row.counts?.high ?? -1,
      sortable: true,
      align: "center",
      render: (row) =>
        row.counts ? (
          <span className={styles.criticalityPair}>{row.counts.high}</span>
        ) : (
          "—"
        ),
    },
    {
      key: "medium",
      header: "Media",
      accessor: (row) => row.counts?.medium ?? -1,
      sortable: true,
      align: "center",
      render: (row) =>
        row.counts ? (
          <span className={styles.criticalityPair}>{row.counts.medium}</span>
        ) : (
          "—"
        ),
    },
    {
      key: "low",
      header: "Baja",
      accessor: (row) => row.counts?.low ?? -1,
      sortable: true,
      align: "center",
      render: (row) =>
        row.counts ? (
          <span className={styles.criticalityPair}>{row.counts.low}</span>
        ) : (
          "—"
        ),
    },
  ];

  return (
    <ReportLayout
      reportLabel="Reporte 05 · Desempeño por plan"
      title="Desempeño por plan"
      description="Cada tarjeta resume un plan: línea, tareas por sistema, total y distribución real por tipo de mantenimiento y por sistema."
      lineId={filters.lineId}
      days={filters.days}
      lineOptions={filters.lineOptions}
      onFilterChange={filters.update}
      disclaimer={disclaimer}
    >
      {reportQuery.isPending ? (
        <LoadingState label="Calculando desempeño por plan." />
      ) : null}
      {reportQuery.isError ? (
        <ErrorState
          message="No fue posible calcular el desempeño por plan."
          onRetry={() => void reportQuery.refetch()}
        />
      ) : null}

      {report ? (
        report.plans.length > 0 ? (
          <>
            <ReportSummary
              items={[
                {
                  label: "Planes analizados",
                  value: formatNumber(report.summary.plans),
                },
                {
                  label: "Tareas incluidas",
                  value: formatNumber(report.summary.tasks),
                },
                {
                  label: "Sistemas cubiertos",
                  value: formatNumber(report.summary.systems),
                },
                {
                  label: "Período",
                  value: `${filters.days} días`,
                  helper: "fecha de creación del plan",
                },
              ]}
            />

            <PlanPerformance
              plans={report.plans.map((plan) => ({
                ...plan,
                mix: plan.mix.map((item) => ({
                  label: TASK_TYPE_LABELS[item.type],
                  value: item.value,
                  tone: item.type,
                })),
                systemShare: plan.systemShare.map((item, index) => ({
                  label: item.name,
                  value: item.value,
                  tone: SYSTEM_PIE_TONES[index % SYSTEM_PIE_TONES.length],
                })),
              }))}
            />

            <section className={sharedStyles.panel}>
              <div className={sharedStyles.panelHeader}>
                <div>
                  <h2 className={sharedStyles.panelTitle}>
                    Detalle por plan y sistema
                  </h2>
                  <p className={sharedStyles.panelSubtitle}>
                    Totales por sistema y desglose de tareas por criticidad
                    obtenidos del detalle de cada plan.
                  </p>
                </div>
                <Badge tone="neutral">{report.rows.length} filas</Badge>
              </div>
              <div
                className={sharedStyles.panelBody}
                style={{ paddingTop: 12 }}
              >
                <DataTable
                  rows={report.rows}
                  columns={columns}
                  getRowId={(row) => `${row.planId}-${row.systemName}`}
                  caption="Desempeño por plan y sistema"
                  initialSort={{ key: "plan", direction: "asc" }}
                  emptyMessage="No hay planes con tareas para los filtros seleccionados."
                />
              </div>
            </section>
          </>
        ) : (
          <div className={sharedStyles.panel}>
            <EmptyState
              title="Sin planes con tareas"
              description="No hay planes con tareas para la línea seleccionada."
            />
          </div>
        )
      ) : null}
    </ReportLayout>
  );
}
