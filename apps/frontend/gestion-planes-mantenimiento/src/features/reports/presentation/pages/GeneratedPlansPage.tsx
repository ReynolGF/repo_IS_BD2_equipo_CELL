/**
 * Página `/reports/generated-plans`: resumen, gráfico de planes por línea y tabla de planes generados con equilibrio y sistemas; orden de tabla sincronizado con la exportación PDF.
 */

import { Badge } from "#/shared/components/Badge";
import { DataTable } from "#/shared/components/DataTable";
import type { Column } from "#/shared/components/DataTable";
import { CriticalityBadge, PlanStatusBadge } from "#/shared/components/DomainBadge";
import { formatDate } from "#/shared/utils/formatDate";
import { formatNumber } from "#/shared/utils/formatNumber";
import type { GeneratedPlanReportRow } from "../../domain/entities/reports";
import { HorizontalBarSummary } from "../components/charts/HorizontalBarSummary";
import { ReportChartCard } from "../components/ReportChartCard";
import { ReportPageTemplate } from "../components/ReportPageTemplate";
import { ReportSummary } from "../components/ReportSummary";
import { useGeneratedPlansReport } from "../hooks/reportHooks";
import { useReportPage } from "../hooks/useReportPage";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/reports.module.css";

/**
 * Reporte 01 (planes generados).
 *
 * Usa `useReportPage` con la estrategia `generated-plans`; deshabilita la exportación si no hay líneas visibles o la consulta está pendiente.
 */
export function GeneratedPlansPage() {
  const {
    filters,
    reportQuery,
    report,
    setTableSort,
    isExporting,
    exportDisabled,
    handleExportPdf,
  } = useReportPage({
    kind: "generated-plans",
    useReport: useGeneratedPlansReport,
    initialSort: { key: "createdAt", direction: "desc" },
    buildPdfContext: ({ lineId, lineIds, sort }) => ({
      lineId,
      lineIds,
      sort,
    }),
    exportDisabled: ({ isPending, lineId, lineCount }) =>
      isPending || (!lineId && lineCount === 0),
  });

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
        <PlanStatusBadge status={row.status} />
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
          <span className={styles.strongCell}>—</span>
        ),
    },
    {
      key: "balance",
      header: "Equilibrio",
      accessor: (row) =>
        row.balance === null ? "—" : row.balance ? "Sí" : "No",
      sortable: true,
      align: "center",
      render: (row) =>
        row.balance === null ? (
          <span className={styles.strongCell}>—</span>
        ) : (
          <Badge tone={row.balance ? "success" : "warning"}>
            {row.balance ? "Sí" : "No"}
          </Badge>
        ),
    },
  ];

  return (
    <ReportPageTemplate
      filters={filters}
      reportQuery={reportQuery}
      report={report}
      onExportPdf={handleExportPdf}
      isExporting={isExporting}
      exportDisabled={exportDisabled}
      reportLabel="Reporte 01 · Planes automáticos"
      title="Planes generados automáticamente por línea"
      description="Identifica quién generó cada plan, cuándo y con qué parámetros persistidos de tipo, cobertura y cantidad."
      disclaimer="Datos tomados de los reportes de planes por línea y comparación de planes del backend. El código del plan se deriva como PM-AAAA-NNN y se muestra junto con su estado y criticidad. El equilibrio y los sistemas cubiertos provienen del reporte de comparación. El período se filtra en el cliente por fecha de creación."
      loadingLabel="Calculando reporte."
      errorMessage="No fue posible generar el reporte de planes."
    >
      {(report) => (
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
                onSortChange={setTableSort}
                emptyMessage="No se generaron planes en el período y línea seleccionados."
              />
            </div>
          </section>
        </>
      )}
    </ReportPageTemplate>
  );
}
