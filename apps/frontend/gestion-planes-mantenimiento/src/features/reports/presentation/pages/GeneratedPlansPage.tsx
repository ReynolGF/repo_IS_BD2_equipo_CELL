import { Badge } from "#/shared/components/Badge";
import { DataTable } from "#/shared/components/DataTable";
import type { Column } from "#/shared/components/DataTable";
import { CriticalityBadge } from "#/shared/components/DomainBadge";
import { ErrorState, LoadingState } from "#/shared/components/States";
import {
  PLAN_STATUS_LABELS,
  PLAN_STATUS_TONES,
} from "#/features/plans/domain/entities/plan";
import { formatDate } from "#/shared/utils/formatDate";
import { formatNumber } from "#/shared/utils/formatNumber";
import type { GeneratedPlanReportRow } from "../../domain/entities/reports";
import { HorizontalBarSummary } from "../components/charts";
import { ReportChartCard } from "../components/ReportChartCard";
import { ReportLayout } from "../components/ReportLayout";
import { ReportSummary } from "../components/ReportSummary";
import { useGeneratedPlansReport } from "../hooks/useGeneratedPlansReport";
import { useReportFilters } from "../hooks/useReportFilters";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/reports.module.css";

export function GeneratedPlansPage() {
  const filters = useReportFilters();
  const reportQuery = useGeneratedPlansReport(filters.lineId, filters.days);
  const report = reportQuery.data;

  const columns: Column<GeneratedPlanReportRow>[] = [
    {
      key: "code",
      header: "Plan",
      accessor: (row) => row.code,
      sortable: true,
      render: (row) => <strong className={styles.codeCell}>{row.code}</strong>,
    },
    {
      key: "line",
      header: "Línea",
      accessor: (row) => row.lineName,
      sortable: true,
    },
    {
      key: "status",
      header: "Estado",
      accessor: (row) => row.status,
      sortable: true,
      render: (row) => (
        <Badge tone={PLAN_STATUS_TONES[row.status]}>
          {PLAN_STATUS_LABELS[row.status]}
        </Badge>
      ),
    },
    {
      key: "criticality",
      header: "Criticidad",
      accessor: (row) => row.criticality,
      sortable: true,
      render: (row) => <CriticalityBadge criticality={row.criticality} />,
    },
    {
      key: "creator",
      header: "Creador",
      accessor: (row) => row.createdByName,
      sortable: true,
    },
    {
      key: "createdAt",
      header: "Fecha de creación",
      accessor: (row) => row.createdAt,
      sortable: true,
      render: (row) => formatDate(row.createdAt),
    },
    {
      key: "tasks",
      header: "Total tareas",
      accessor: (row) => row.tasksCount,
      sortable: true,
      align: "center",
    },
    {
      key: "mix",
      header: "Distribución",
      accessor: (row) =>
        `${row.preventiveShare}-${row.correctiveShare}-${row.predictiveShare}`,
      render: (row) => (
        <span className={styles.mixValues}>
          <span>{row.preventiveShare}%</span>
          <span>{row.correctiveShare}%</span>
          <span>{row.predictiveShare}%</span>
        </span>
      ),
    },
    {
      key: "systems",
      header: "Sistemas",
      accessor: (row) => row.systems.join(", "),
      render: (row) =>
        row.systems.length > 0 ? (
          <span className={styles.systemsCell} title={row.systems.join(", ")}>
            {row.systems.join(", ")}
          </span>
        ) : (
          <span className={styles.strongCell}>No disponible</span>
        ),
    },
    {
      key: "balance",
      header: "Equilibrio",
      accessor: (row) =>
        row.balance === null ? "No disponible" : row.balance ? "Sí" : "No",
      sortable: true,
      align: "center",
      render: (row) =>
        row.balance === null ? (
          <span className={styles.strongCell}>No disponible</span>
        ) : (
          <Badge tone={row.balance ? "success" : "warning"}>
            {row.balance ? "Sí" : "No"}
          </Badge>
        ),
    },
  ];

  return (
    <ReportLayout
      reportLabel="Reporte 01 · Planes automáticos"
      title="Planes generados automáticamente por línea"
      description="Identifica quién generó cada plan, cuándo y con qué parámetros persistidos de tipo, cobertura y cantidad."
      lineId={filters.lineId}
      days={filters.days}
      lineOptions={filters.lineOptions}
      onFilterChange={filters.update}
      disclaimer="Datos tomados de los reportes de planes por línea y comparación de planes del backend. El nombre del plan no existe en el backend; se muestra el código derivado PM-AAAA-NNN junto con su estado y criticidad. El equilibrio y los sistemas cubiertos provienen del reporte de comparación. El período se filtra en el cliente por fecha de creación."
    >
      {reportQuery.isPending ? (
        <LoadingState label="Calculando reporte." />
      ) : null}
      {reportQuery.isError ? (
        <ErrorState
          message="No fue posible generar el reporte de planes."
          onRetry={() => void reportQuery.refetch()}
        />
      ) : null}

      {report ? (
        <>
          <ReportSummary
            items={[
              {
                label: "Planes generados",
                value: formatNumber(report.summary.plans),
              },
              {
                label: "Tareas incluidas",
                value: formatNumber(report.summary.tasks),
              },
              {
                label: "Líneas cubiertas",
                value: formatNumber(report.summary.lines),
                helper: "según filtro y autorización",
              },
              {
                label: "Período",
                value: `${filters.days} días`,
                helper: "fecha de creación del plan",
              },
            ]}
          />

          <ReportChartCard
            title="Planes por línea"
            subtitle="Cantidad de planes creados en la ventana seleccionada."
            action={<Badge tone="neutral">Resumen gráfico</Badge>}
          >
            <HorizontalBarSummary
              data={report.chart.map((item) => ({
                ...item,
                detail: "planes automáticos",
              }))}
              ariaLabel="Cantidad de planes generados por línea"
              caption="Comparación según los filtros seleccionados"
            />
          </ReportChartCard>

          <section className={sharedStyles.panel}>
            <div className={sharedStyles.panelHeader}>
              <div>
                <h2 className={sharedStyles.panelTitle}>Detalle de planes</h2>
                <p className={sharedStyles.panelSubtitle}>
                  Ordena por cualquier columna y exporta el resultado visible.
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
                getRowId={(row) => row.id}
                caption="Planes generados automáticamente por línea"
                initialSort={{ key: "createdAt", direction: "desc" }}
                emptyMessage="No se generaron planes en el período y línea seleccionados."
              />
            </div>
          </section>
        </>
      ) : null}
    </ReportLayout>
  );
}
