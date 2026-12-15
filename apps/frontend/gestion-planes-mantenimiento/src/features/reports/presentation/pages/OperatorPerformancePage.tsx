import { Badge } from "#/shared/components/Badge";
import { DataTable } from "#/shared/components/DataTable";
import type { Column } from "#/shared/components/DataTable";
import { CriticalityBadge } from "#/shared/components/DomainBadge";
import { ProgressBar } from "#/shared/components/ProgressBar";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "#/shared/components/States";
import { formatNumber } from "#/shared/utils/formatNumber";
import type { OperatorSeverityRow } from "../../domain/entities/reports";
import { OperatorComplianceChart } from "../components/charts";
import { ReportLayout } from "../components/ReportLayout";
import { ReportSummary } from "../components/ReportSummary";
import { useOperatorSeverityReport } from "../hooks/useOperatorSeverityReport";
import { useReportFilters } from "../hooks/useReportFilters";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/reports.module.css";

export function OperatorPerformancePage() {
  const filters = useReportFilters();
  const reportQuery = useOperatorSeverityReport(filters.lineId, filters.days);
  const report = reportQuery.data;
  const disclaimer =
    "Datos recalculados desde los planes, tareas e intervenciones del backend para el período seleccionado. El cumplimiento principal es intervenciones cumplidas / intervenciones registradas; la columna de tareas cumplidas es tareas distintas con intervención cumplida / tareas del plan. También se muestran operarios asignados sin intervenciones en la ventana.";

  const columns: Column<OperatorSeverityRow>[] = [
    {
      key: "plan",
      header: "Plan",
      accessor: (row) => row.planCode,
      sortable: true,
      render: (row) => (
        <div className={styles.cellStack}>
          <strong>{row.planCode}</strong>
          <small>{row.lineName}</small>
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
      key: "criticality",
      header: "Criticidad",
      accessor: (row) => row.criticality,
      sortable: true,
      render: (row) => <CriticalityBadge criticality={row.criticality} />,
    },
    {
      key: "tasks",
      header: "Intervenciones",
      accessor: (row) => row.tasks,
      sortable: true,
      align: "center",
    },
    {
      key: "completed",
      header: "Cumplidas",
      accessor: (row) => row.completed,
      sortable: true,
      align: "center",
    },
    {
      key: "compliance",
      header: "Cumplimiento",
      accessor: (row) => row.compliance,
      sortable: true,
      width: "180px",
      render: (row) => (
        <div className={styles.complianceCell}>
          <ProgressBar
            value={row.compliance}
            tone={row.compliance >= 85 ? "success" : "warning"}
            label={`Cumplimiento de ${row.operatorName}`}
          />
          <span>{formatNumber(row.compliance, 1)}%</span>
        </div>
      ),
    },
    {
      key: "taskCompliance",
      header: "Tareas cumplidas",
      accessor: (row) => row.taskCompliance ?? -1,
      sortable: true,
      width: "190px",
      render: (row) =>
        row.taskCompliance === null ? (
          <span className="hint">No disponible</span>
        ) : (
          <div className={styles.complianceCell}>
            <ProgressBar
              value={row.taskCompliance}
              tone={row.taskCompliance >= 85 ? "success" : "warning"}
              label={`Tareas cumplidas por ${row.operatorName}`}
            />
            <span>{formatNumber(row.taskCompliance, 1)}%</span>
          </div>
        ),
    },
  ];

  const globalCompliance = report
    ? report.summary.assigned > 0
      ? Math.round((report.summary.completed / report.summary.assigned) * 100)
      : 0
    : 0;

  return (
    <ReportLayout
      reportLabel="Reporte 04 · Desempeño"
      title="Desempeño de los operarios"
      description="Compara la tasa de cumplimiento de cada operario según la criticidad de las intervenciones en los planes del alcance."
      lineId={filters.lineId}
      days={filters.days}
      lineOptions={filters.lineOptions}
      onFilterChange={filters.update}
      disclaimer={disclaimer}
    >
      {reportQuery.isPending ? (
        <LoadingState label="Calculando desempeño." />
      ) : null}
      {reportQuery.isError ? (
        <ErrorState
          message="No fue posible calcular el desempeño de los operarios."
          onRetry={() => void reportQuery.refetch()}
        />
      ) : null}

      {report ? (
        report.rows.length > 0 ? (
          <>
            <ReportSummary
              items={[
                {
                  label: "Operarios en el alcance",
                  value: formatNumber(report.summary.operators),
                },
                {
                  label: "Intervenciones registradas",
                  value: formatNumber(report.summary.assigned),
                },
                {
                  label: "Intervenciones cumplidas",
                  value: formatNumber(report.summary.completed),
                },
                {
                  label: "Cumplimiento global",
                  value: `${globalCompliance}%`,
                },
              ]}
            />

            <div className={styles.chartColumns}>
              {report.severityGroups.map((group) => (
                <section key={group.criticality} className={sharedStyles.card}>
                  <div className={sharedStyles.cardBody}>
                    <OperatorComplianceChart
                      criticality={group.criticality}
                      operators={group.operators}
                    />
                  </div>
                </section>
              ))}
            </div>

            <section className={sharedStyles.panel}>
              <div className={sharedStyles.panelHeader}>
                <div>
                  <h2 className={sharedStyles.panelTitle}>
                    Detalle por plan, operario y criticidad
                  </h2>
                  <p className={sharedStyles.panelSubtitle}>
                    Valores «cumplidas/intervenciones». Ordena por cualquier
                    columna.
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
                  getRowId={(row) =>
                    `${row.planId}-${row.operatorId}-${row.criticality}`
                  }
                  caption="Desempeño de operarios por plan y criticidad"
                  initialSort={{ key: "compliance", direction: "desc" }}
                  emptyMessage="No hay intervenciones de operarios en el alcance."
                />
              </div>
            </section>
          </>
        ) : (
          <div className={sharedStyles.panel}>
            <EmptyState
              title="Sin intervenciones registradas"
              description="No hay planes con intervenciones de operarios para los filtros actuales."
            />
          </div>
        )
      ) : null}
    </ReportLayout>
  );
}
