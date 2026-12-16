/**
 * Página `/reports/validated-plans`: resumen, gráfico de validaciones por revisor, filtro local por revisor y tabla de validaciones con enlace al plan.
 */

import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Badge } from "#/shared/components/Badge";
import { DataTable } from "#/shared/components/DataTable";
import type { Column } from "#/shared/components/DataTable";
import { CriticalityBadge, PlanStatusBadge } from "#/shared/components/DomainBadge";
import { formatDate } from "#/shared/utils/formatDate";
import { formatDateTime } from "#/shared/utils/formatDateTime";
import { formatNumber } from "#/shared/utils/formatNumber";
import type {
  ValidatedPlanReport,
  ValidatedPlanReportRow,
} from "../../domain/entities/reports";
import { HorizontalBarSummary } from "../components/charts/HorizontalBarSummary";
import { ReportChartCard } from "../components/ReportChartCard";
import { ReportPageTemplate } from "../components/ReportPageTemplate";
import { ReportSummary } from "../components/ReportSummary";
import { useReportPage } from "../hooks/useReportPage";
import { useValidatedPlansReport } from "../hooks/reportHooks";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/reports.module.css";

function getReviewers(report: ValidatedPlanReport | undefined): string[] {
  return [...new Set((report?.rows ?? []).map((row) => row.reviewerName))].sort(
    (a, b) => a.localeCompare(b, "es"),
  );
}

function resolveReviewer(
  report: ValidatedPlanReport | undefined,
  reviewer: string,
): string {
  return getReviewers(report).includes(reviewer) ? reviewer : "";
}

function filterRowsByReviewer(
  report: ValidatedPlanReport | undefined,
  reviewer: string,
): ValidatedPlanReportRow[] {
  const allRows = report?.rows ?? [];
  return reviewer
    ? allRows.filter((row) => row.reviewerName === reviewer)
    : allRows;
}

function countByReviewer(rows: ValidatedPlanReportRow[]) {
  const counts = new Map<string, number>();
  rows.forEach((row) =>
    counts.set(row.reviewerName, (counts.get(row.reviewerName) ?? 0) + 1),
  );
  return [...counts.entries()].map(([label, value]) => ({
    label,
    value,
    detail: "planes validados",
  }));
}

/**
 * Reporte 03 (planes validados).
 *
 * Aplica un filtro local adicional por revisor y adapta el contexto PDF a las filas filtradas; enlaza cada plan a `/plans/$planId`.
 */
export function ValidatedPlansPage() {
  const [reviewer, setReviewer] = useState("");
  const {
    filters,
    reportQuery,
    report,
    setTableSort,
    isExporting,
    exportDisabled,
    handleExportPdf,
  } = useReportPage<"validated-plans", ValidatedPlanReport>({
    kind: "validated-plans",
    useReport: useValidatedPlansReport,
    initialSort: { key: "date", direction: "desc" },
    buildPdfContext: ({ report: currentReport, sort }) => ({
      rows: filterRowsByReviewer(
        currentReport,
        resolveReviewer(currentReport, reviewer),
      ),
      sort,
    }),
  });

  const reviewers = getReviewers(report);
  const activeReviewer = resolveReviewer(report, reviewer);
  const rows = filterRowsByReviewer(report, activeReviewer);
  const chartData = countByReviewer(rows);

  const columns: Column<ValidatedPlanReportRow>[] = [
    {
      key: "plan",
      header: "Plan",
      accessor: (row) => row.planCode,
      sortable: true,
      render: (row) => (
        <Link
          to="/plans/$planId"
          params={{ planId: row.planId }}
          className={styles.planCell}
        >
          <strong>{row.planCode}</strong>
          {row.planCreatedAt ? (
            <small>{formatDate(row.planCreatedAt)}</small>
          ) : null}
        </Link>
      ),
    },
    {
      key: "line",
      header: "Línea",
      accessor: (row) => row.lineName,
      sortable: true,
    },
    {
      key: "creator",
      header: "Creador del plan",
      accessor: (row) => row.planCreatedByName ?? "",
      sortable: true,
      render: (row) =>
        row.planCreatedByName ? (
          row.planCreatedByName
        ) : (
          <span className={styles.strongCell}>—</span>
        ),
    },
    {
      key: "criticality",
      header: "Criticidad",
      accessor: (row) => row.planCriticality ?? "",
      sortable: true,
      render: (row) =>
        row.planCriticality ? (
          <CriticalityBadge criticality={row.planCriticality} />
        ) : (
          <span className={styles.strongCell}>—</span>
        ),
    },
    {
      key: "reviewer",
      header: "Revisor",
      accessor: (row) => row.reviewerName,
      sortable: true,
    },
    {
      key: "date",
      header: "Fecha de validación",
      accessor: (row) => row.reviewedAt,
      sortable: true,
      render: (row) => formatDateTime(row.reviewedAt),
    },
    {
      key: "observations",
      header: "Observaciones",
      accessor: (row) => row.observations,
      render: (row) => (
        <p className={styles.observations}>{row.observations}</p>
      ),
    },
    {
      key: "status",
      header: "Estado",
      accessor: (row) => row.planStatus,
      sortable: true,
      render: (row) => (
        <PlanStatusBadge status={row.planStatus} />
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
      reportLabel="Reporte 03 · Validaciones"
      title="Planes validados por revisor"
      description="Consulta qué planes validó cada revisor, cuándo y con qué observaciones quedaron en el expediente."
      disclaimer="Datos tomados de las validaciones registradas en el detalle de cada plan accesible para tu rol (el backend acota las líneas visibles: admin y jefe todas; técnico sus líneas autorizadas; operario sus planes asignados). El código del plan se deriva como PM-AAAA-NNN; el filtro por línea y por período se aplica en el cliente sobre la línea y la fecha de validación."
      loadingLabel="Calculando validaciones."
      errorMessage="No fue posible recuperar los planes validados."
      filterControls={
        <select
          className="select"
          style={{ width: "auto", minWidth: 210 }}
          aria-label="Filtrar por revisor"
          value={activeReviewer}
          onChange={(event) => setReviewer(event.target.value)}
        >
          <option value="">Todos los revisores</option>
          {reviewers.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      }
    >
      {() => (
        <>
          <ReportSummary
            items={[
              {
                label: "Planes validados",
                value: formatNumber(report?.summary.validated ?? 0),
              },
              {
                label: "Revisores",
                value: formatNumber(report?.summary.reviewers ?? 0),
              },
              {
                label: "Última validación",
                value: report?.summary.latest
                  ? formatDateTime(report.summary.latest)
                  : "Sin datos",
              },
              {
                label: "Ventana",
                value: `${filters.days} días`,
                helper: "fecha de la validación",
              },
            ]}
          />

          <ReportChartCard
            title="Validaciones por revisor"
            subtitle="Distribución de validaciones en la ventana."
            action={<Badge tone="neutral">Validaciones</Badge>}
          >
            <HorizontalBarSummary
              data={chartData}
              ariaLabel="Cantidad de validaciones por revisor"
              caption={
                activeReviewer
                  ? `Revisor: ${activeReviewer}`
                  : "Todos los revisores"
              }
            />
          </ReportChartCard>

          <section className={sharedStyles.panel}>
            <div className={sharedStyles.panelHeader}>
              <div>
                <h2 className={sharedStyles.panelTitle}>
                  Validaciones registradas
                </h2>
                <p className={sharedStyles.panelSubtitle}>
                  Ordena por fecha, revisor o plan; la exportación conserva el
                  orden visible.
                </p>
              </div>
              <Badge tone="neutral">{rows.length} filas</Badge>
            </div>
            <div
              className={sharedStyles.panelBody}
              style={{ paddingTop: 12 }}
            >
              <DataTable
                rows={rows}
                columns={columns}
                getRowId={(row) =>
                  `${row.planId}-${row.reviewedAt.toISOString()}-${row.reviewerName}-${row.lineName}`
                }
                caption="Planes validados por revisor"
                initialSort={{ key: "date", direction: "desc" }}
                onSortChange={setTableSort}
                emptyMessage="No hay planes validados en el período y línea seleccionados."
              />
            </div>
          </section>
        </>
      )}
    </ReportPageTemplate>
  );
}
