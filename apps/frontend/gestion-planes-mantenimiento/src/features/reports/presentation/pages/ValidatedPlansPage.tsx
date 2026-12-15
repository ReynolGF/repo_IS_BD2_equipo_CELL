import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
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
import { formatDateTime } from "#/shared/utils/formatDateTime";
import { formatNumber } from "#/shared/utils/formatNumber";
import type { ValidatedPlanReportRow } from "../../domain/entities/reports";
import { HorizontalBarSummary } from "../components/charts";
import { ReportChartCard } from "../components/ReportChartCard";
import { ReportLayout } from "../components/ReportLayout";
import { ReportSummary } from "../components/ReportSummary";
import { useReportFilters } from "../hooks/useReportFilters";
import { useValidatedPlansReport } from "../hooks/useValidatedPlansReport";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/reports.module.css";

export function ValidatedPlansPage() {
  const filters = useReportFilters();
  const reportQuery = useValidatedPlansReport(filters.lineId, filters.days);
  const report = reportQuery.data;
  const [reviewer, setReviewer] = useState("");

  const reviewers = useMemo(
    () =>
      [...new Set((report?.rows ?? []).map((row) => row.reviewerName))].sort(
        (a, b) => a.localeCompare(b, "es"),
      ),
    [report],
  );
  const activeReviewer =
    reviewer && reviewers.includes(reviewer) ? reviewer : "";
  const rows = useMemo(
    () =>
      activeReviewer
        ? (report?.rows ?? []).filter(
            (row) => row.reviewerName === activeReviewer,
          )
        : (report?.rows ?? []),
    [report, activeReviewer],
  );
  const chartData = useMemo(() => {
    const counts = new Map<string, number>();
    rows.forEach((row) =>
      counts.set(row.reviewerName, (counts.get(row.reviewerName) ?? 0) + 1),
    );
    return [...counts.entries()].map(([label, value]) => ({
      label,
      value,
      detail: "planes validados",
    }));
  }, [rows]);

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
          <span className={styles.strongCell}>No disponible</span>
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
          <span className={styles.strongCell}>No disponible</span>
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
        <Badge tone={PLAN_STATUS_TONES[row.planStatus]}>
          {PLAN_STATUS_LABELS[row.planStatus]}
        </Badge>
      ),
    },
  ];

  return (
    <ReportLayout
      reportLabel="Reporte 03 · Validaciones"
      title="Planes validados por revisor"
      description="Consulta qué planes validó cada revisor, cuándo y con qué observaciones quedaron en el expediente."
      lineId={filters.lineId}
      days={filters.days}
      lineOptions={filters.lineOptions}
      onFilterChange={filters.update}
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
      disclaimer="Datos tomados del reporte de planes validados por técnico del backend para cada revisor. El nombre del plan no existe en el backend; se muestra el código derivado PM-AAAA-NNN y, cuando el rol puede consultar planes, la fecha de creación, el creador y la criticidad. El filtro por línea y por período se aplica en el cliente sobre la línea y la fecha de validación."
    >
      {reportQuery.isPending ? (
        <LoadingState label="Calculando validaciones." />
      ) : null}
      {reportQuery.isError ? (
        <ErrorState
          message="No fue posible recuperar los planes validados."
          onRetry={() => void reportQuery.refetch()}
        />
      ) : null}

      {report ? (
        <>
          <ReportSummary
            items={[
              {
                label: "Planes validados",
                value: formatNumber(report.summary.validated),
              },
              {
                label: "Revisores",
                value: formatNumber(report.summary.reviewers),
              },
              {
                label: "Última validación",
                value: report.summary.latest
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
            action={<Badge tone="neutral">Aprobaciones</Badge>}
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
                emptyMessage="No hay planes validados en el período y línea seleccionados."
              />
            </div>
          </section>
        </>
      ) : null}
    </ReportLayout>
  );
}
