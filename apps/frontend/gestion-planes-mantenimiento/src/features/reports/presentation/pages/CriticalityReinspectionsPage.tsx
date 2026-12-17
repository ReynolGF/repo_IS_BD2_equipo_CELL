/**
 * Página `/reports/criticality-reinspections`: resumen y reporte visual por línea con cumplimiento, correlación, incumplimiento y brecha de reinspección.
 */

import { EmptyState } from "#/shared/components/EmptyState";
import { formatNumber } from "#/shared/utils/formatNumber";
import { ReinspectionReport } from "../components/charts/ReinspectionReport";
import { ReportPageTemplate } from "../components/ReportPageTemplate";
import { ReportSummary } from "../components/ReportSummary";
import { useCriticalityReinspectionReport } from "../hooks/reportHooks";
import { useReportPage } from "../hooks/useReportPage";
import sharedStyles from "#/shared/styles/components.module.css";

/**
 * Reporte 06 (criticidad, cumplimiento y reinspecciones).
 *
 * Usa `useReportPage` con la estrategia `criticality-reinspections` (tres PDFs) y `ReinspectionReport`.
 */
export function CriticalityReinspectionsPage() {
  const {
    filters,
    reportQuery,
    report,
    isExporting,
    exportDisabled,
    handleExportPdf,
  } = useReportPage({
    kind: "criticality-reinspections",
    useReport: useCriticalityReinspectionReport,
    initialSort: { key: "line", direction: "asc" },
    buildPdfContext: ({ lineId }) => ({ lineId }),
  });

  return (
    <ReportPageTemplate
      filters={filters}
      reportQuery={reportQuery}
      report={report}
      onExportPdf={handleExportPdf}
      isExporting={isExporting}
      exportDisabled={exportDisabled}
      reportLabel="Reporte 06 · Criticidad y reinspecciones"
      title="Criticidad, cumplimiento y reinspecciones"
      description="Cada línea resume el cumplimiento por criticidad, las tareas con mayor incumplimiento y la brecha de reinspección frente al promedio del turno."
      disclaimer="Para admin y jefe los datos se recalculan desde los planes, tareas, intervenciones, reinspecciones y operarios de línea del backend para el período seleccionado (incluye cumplimiento por tipo de tarea). Para técnico y operario se usan los reportes JSON del backend (criticality-performance, top-non-compliance y reinspection-vs-shift), que ya aplican el alcance de líneas del rol y no incluyen el desglose por tipo de tarea."
      loadingLabel="Calculando criticidad y reinspecciones."
      errorMessage="No fue posible calcular el reporte de reinspecciones."
    >
      {(report) =>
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
      }
    </ReportPageTemplate>
  );
}
