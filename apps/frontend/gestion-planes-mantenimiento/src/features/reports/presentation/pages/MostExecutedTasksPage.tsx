import { Badge } from "#/shared/components/Badge";
import { DataTable } from "#/shared/components/DataTable";
import type { Column } from "#/shared/components/DataTable";
import {
  CriticalityBadge,
  TaskTypeBadge,
} from "#/shared/components/DomainBadge";
import { ErrorState, LoadingState } from "#/shared/components/States";
import { formatDateTime } from "#/shared/utils/formatDateTime";
import { formatNumber } from "#/shared/utils/formatNumber";
import type { ExecutedTaskReportRow } from "../../domain/entities/reports";
import { EquipmentSeverityChart } from "../components/charts";
import { ReportLayout } from "../components/ReportLayout";
import { ReportSummary } from "../components/ReportSummary";
import { useMostExecutedTasksReport } from "../hooks/useMostExecutedTasksReport";
import { useReportFilters } from "../hooks/useReportFilters";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/reports.module.css";

export function MostExecutedTasksPage() {
  const filters = useReportFilters();
  const reportQuery = useMostExecutedTasksReport(filters.lineId, filters.days);
  const report = reportQuery.data;
  const disclaimer =
    "Datos recalculados desde los planes, tareas e intervenciones del backend para el período seleccionado (intervenciones registradas en la ventana). Se muestran hasta 100 tareas por línea, con técnico creador, planes donde aparece la tarea y fecha de la última ejecución. El backend no guarda duración ni fecha de creación de las tareas.";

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
          ? "No disponible"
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
          <span className={styles.strongCell}>No disponible</span>
        ),
    },
    {
      key: "lastExecutedAt",
      header: "Última ejecución",
      accessor: (row) => row.lastExecutedAt,
      sortable: true,
      render: (row) =>
        row.lastExecutedAt ? formatDateTime(row.lastExecutedAt) : "No disponible",
    },
  ];

  return (
    <ReportLayout
      reportLabel="Reporte 02 · Tareas ejecutadas"
      title="Tareas más ejecutadas en planes finales"
      description="Ranking de tareas por ejecuciones registradas en planes finales, con criticidad, tipo y sistema."
      lineId={filters.lineId}
      days={filters.days}
      lineOptions={filters.lineOptions}
      onFilterChange={filters.update}
      disclaimer={disclaimer}
    >
      {reportQuery.isPending ? (
        <LoadingState label="Calculando tareas ejecutadas." />
      ) : null}
      {reportQuery.isError ? (
        <ErrorState
          message="No fue posible calcular las tareas ejecutadas."
          onRetry={() => void reportQuery.refetch()}
        />
      ) : null}

      {report ? (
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
                  El orden cambia con el filtro de línea; el backend no filtra
                  por período.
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
                emptyMessage="No hay ejecuciones para los filtros seleccionados."
              />
            </div>
          </section>
        </>
      ) : null}
    </ReportLayout>
  );
}
