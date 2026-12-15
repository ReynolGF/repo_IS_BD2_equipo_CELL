import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "#/shared/components/States";
import { formatNumber } from "#/shared/utils/formatNumber";
import { ReinspectionReport } from "../components/charts";
import { ReportLayout } from "../components/ReportLayout";
import { ReportSummary } from "../components/ReportSummary";
import { useCriticalityReinspectionReport } from "../hooks/useCriticalityReinspectionReport";
import { useReportFilters } from "../hooks/useReportFilters";
import sharedStyles from "#/shared/styles/components.module.css";

export function CriticalityReinspectionsPage() {
  const filters = useReportFilters();
  const reportQuery = useCriticalityReinspectionReport(
    filters.lineId,
    filters.days,
  );
  const report = reportQuery.data;
  const disclaimer =
    "Datos recalculados desde los planes, tareas, intervenciones, reinspecciones y operarios de línea del backend para el período seleccionado. Incluye cumplimiento por criticidad, correlación de Pearson, cumplimiento por tipo de tarea, top 10 de incumplimiento y brecha de reinspección con la cantidad de operarios del turno.";

  return (
    <ReportLayout
      reportLabel="Reporte 06 · Criticidad y reinspecciones"
      title="Criticidad, cumplimiento y reinspecciones"
      description="Cada línea resume el cumplimiento por criticidad, las tareas con mayor incumplimiento y la brecha de reinspección frente al promedio del turno."
      lineId={filters.lineId}
      days={filters.days}
      lineOptions={filters.lineOptions}
      onFilterChange={filters.update}
      disclaimer={disclaimer}
    >
      {reportQuery.isPending ? (
        <LoadingState label="Calculando criticidad y reinspecciones." />
      ) : null}
      {reportQuery.isError ? (
        <ErrorState
          message="No fue posible calcular el reporte de reinspecciones."
          onRetry={() => void reportQuery.refetch()}
        />
      ) : null}

      {report ? (
        report.lines.length > 0 ? (
          <>
            <ReportSummary
              items={[
                {
                  label: "Líneas analizadas",
                  value: formatNumber(report.summary.lines),
                },
                {
                  label: "Intervenciones del alcance",
                  value: formatNumber(report.summary.interventions),
                },
                {
                  label: "Reinspecciones",
                  value: formatNumber(report.summary.reinspections),
                },
                {
                  label: "Período",
                  value: `${filters.days} días`,
                  helper: "intervenciones y reinspecciones de la ventana",
                },
              ]}
            />

            <ReinspectionReport lines={report.lines} />
          </>
        ) : (
          <div className={sharedStyles.panel}>
            <EmptyState
              title="Sin líneas para analizar"
              description="No hay información de reportes para las líneas seleccionadas."
            />
          </div>
        )
      ) : null}
    </ReportLayout>
  );
}
