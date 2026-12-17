/**
 * Página `/reports/most-executed-tasks`: resumen, gráfico de ejecuciones por equipo y criticidad y ranking de tareas ejecutadas.
 */

import { Badge } from "#/shared/components/Badge";
import { DataTable } from "#/shared/components/DataTable";
import type { Column } from "#/shared/components/DataTable";
import { CriticalityBadge, TaskTypeBadge } from "#/shared/components/DomainBadge";
import { formatDateTime } from "#/shared/utils/formatDateTime";
import { formatNumber } from "#/shared/utils/formatNumber";
import type { ExecutedTaskReportRow } from "../../domain/entities/reports";
import { EquipmentSeverityChart } from "../components/charts/EquipmentSeverityChart";
import { ReportPageTemplate } from "../components/ReportPageTemplate";
import { ReportSummary } from "../components/ReportSummary";
import { useMostExecutedTasksReport } from "../hooks/reportHooks";
import { useReportPage } from "../hooks/useReportPage";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/reports.module.css";

/**
 * Reporte 02 (tareas más ejecutadas).
 *
 * Usa `useReportPage` con la estrategia `most-executed-tasks` y `EquipmentSeverityChart`.
 */
export function MostExecutedTasksPage() {
  const {
    filters,
    reportQuery,
    report,
    setTableSort,
    isExporting,
    exportDisabled,
    handleExportPdf,
  } = useReportPage({
    kind: "most-executed-tasks",
    useReport: useMostExecutedTasksReport,
    initialSort: { key: "executions", direction: "desc" },
    buildPdfContext: ({ lineId, lineIds, sort }) => ({
      lineId,
      lineIds,
      sort,
    }),
    exportDisabled: ({ isPending, lineId, lineCount }) =>
      isPending || (!lineId && lineCount === 0),
  });

  const disclaimer =
    "Datos recalculados desde los planes, tareas e intervenciones del backend para el período seleccionado (intervenciones registradas en la ventana). Se muestran hasta 100 tareas por línea, con técnico creador, planes donde aparece la tarea y fecha de la última ejecución. Para roles sin acceso al listado de planes (operario) se usa el reporte top-tasks del backend por cada línea visible, que no incluye creador, planes ni última ejecución.";

  const columns: Column<ExecutedTaskReportRow>[] = [
    {
      key: "id",
      header: "ID",
      accessor: (row) => row.taskId,
      sortable: true,
      render: (row) => (
        <span className={styles.planCell}>
          <strong>{row.taskId}</strong>
        </span>
      ),
    },
    {
      key: "title",
      header: "Tarea",
      accessor: (row) => row.title,
      sortable: true,
      render: (row) => (
        <strong className={styles.strongCell}>{row.title}</strong>
      ),
    },
    {
      key: "executions",
      header: "Ejecuciones",
      accessor: (row) => row.executions,
      sortable: true,
      align: "center",
      render: (row) => (
        <span className={styles.numberHighlight}>{row.executions}</span>
      ),
    },
    {
      key: "fulfilled",
      header: "Cumplidas",
      accessor: (row) => row.fulfilled,
      sortable: true,
      align: "center",
    },
    {
      key: "complianceRate",
      header: "% cumplimiento",
      accessor: (row) => row.complianceRate ?? 0,
      sortable: true,
      align: "center",
      render: (row) =>
        row.complianceRate === null
          ? "—"
          : `${formatNumber(row.complianceRate, 1)}%`,
    },
    {
      key: "criticality",
      header: "Criticidad",
      accessor: (row) => row.criticality,
      sortable: true,
      render: (row) => <CriticalityBadge criticality={row.criticality} />,
    },
    {
      key: "type",
      header: "Tipo",
      accessor: (row) => row.type,
      sortable: true,
      render: (row) => <TaskTypeBadge type={row.type} />,
    },
    {
      key: "equipment",
      header: "Sistema",
      accessor: (row) => row.equipmentName,
      sortable: true,
    },
    {
      key: "line",
      header: "Línea",
      accessor: (row) => row.lineName,
      sortable: true,
    },
    {
      key: "creator",
      header: "Técnico creador",
      accessor: (row) => row.creatorName,
      sortable: true,
    },
    {
      key: "plans",
      header: "Planes",
      accessor: (row) => row.planCodes.join(", "),
      render: (row) =>
        row.planCodes.length > 0 ? (
          <span
            className={styles.systemsCell}
            title={row.planCodes.join(", ")}
          >
            {row.planCodes.join(", ")}
          </span>
        ) : (
          <span className={styles.strongCell}>—</span>
        ),
    },
    {
      key: "lastExecutedAt",
      header: "Última ejecución",
      accessor: (row) => row.lastExecutedAt,
      sortable: true,
      render: (row) =>
        row.lastExecutedAt ? formatDateTime(row.lastExecutedAt) : "—",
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
      reportLabel="Reporte 02 · Tareas ejecutadas"
      title="Tareas más ejecutadas en planes finales"
      description="Ranking de tareas por ejecuciones registradas en planes finales, con criticidad, tipo y sistema."
      disclaimer={disclaimer}
      loadingLabel="Calculando tareas ejecutadas."
      errorMessage="No fue posible calcular las tareas ejecutadas."
    >
      {(report) => (
        <>
          <ReportSummary
            items={[
              {
                label: "Tareas del ranking",
                value: formatNumber(report.summary.tasks),
              },
              {
                label: "Ejecuciones registradas",
                value: formatNumber(report.summary.executions),
              },
              {
                label: "Sistemas con ejecuciones",
                value: formatNumber(report.summary.systems),
              },
              {
                label: "Período",
                value: `${filters.days} días`,
                helper: "intervenciones registradas en la ventana",
              },
            ]}
          />

          <section className={sharedStyles.card}>
            <div className={sharedStyles.cardBody}>
              <EquipmentSeverityChart
                equipment={report.equipment.map((row) => ({
                  name: row.name,
                  line: row.lineName,
                  counts: row.counts,
                }))}
              />
            </div>
          </section>

          <section className={sharedStyles.panel}>
            <div className={sharedStyles.panelHeader}>
              <div>
                <h2 className={sharedStyles.panelTitle}>Ranking de tareas</h2>
                <p className={sharedStyles.panelSubtitle}>
                  El orden cambia con el filtro de línea y el período
                  seleccionado.
                </p>
              </div>
              <Badge tone="neutral">{report.rows.length} tareas</Badge>
            </div>
            <div
              className={sharedStyles.panelBody}
              style={{ paddingTop: 12 }}
            >
              <DataTable
                rows={report.rows}
                columns={columns}
                getRowId={(row) => `${row.lineName}-${row.taskId}`}
                caption="Tareas más ejecutadas en planes finales"
                initialSort={{ key: "executions", direction: "desc" }}
                onSortChange={setTableSort}
                emptyMessage="No hay ejecuciones para los filtros seleccionados."
              />
            </div>
          </section>
        </>
      )}
    </ReportPageTemplate>
  );
}
