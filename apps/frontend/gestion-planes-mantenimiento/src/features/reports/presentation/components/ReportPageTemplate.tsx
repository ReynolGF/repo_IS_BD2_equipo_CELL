/**
 * Plantilla común de páginas de reporte: combina `ReportLayout` con estados de carga/error y renderiza el contenido específico cuando hay datos.
 */

import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { ErrorState } from "#/shared/components/ErrorState";
import { LoadingState } from "#/shared/components/LoadingState";
import type { ReportDays } from "../../domain/entities/reports";
import { ReportLayout } from "./ReportLayout";

/**
 * Estado de filtros que consume la plantilla: `lineId`, `days`, `lineOptions` y `update`.
 */
export interface ReportFiltersState {
  lineId: string;
  days: ReportDays;
  lineOptions: Array<[string, string]>;
  update: (patch: { lineId?: string; days?: ReportDays }) => void;
}

interface ReportPageTemplateProps<TReport> {
  filters: ReportFiltersState;
  reportQuery: UseQueryResult<TReport>;
  report: TReport | undefined;
  onExportPdf: () => void;
  isExporting: boolean;
  exportDisabled: boolean;
  reportLabel: string;
  title: string;
  description: string;
  disclaimer: string;
  filterControls?: ReactNode;
  loadingLabel: string;
  errorMessage: string;
  /** Contenido específico del reporte cuando ya hay datos. */
  children: (report: TReport) => ReactNode;
}

/**
 * Estructura visual común de las páginas de reporte: layout, estados de
 * carga/error y exportación; cada reporte concreto aporta su contenido.
 */
export function ReportPageTemplate<TReport>({
  filters,
  reportQuery,
  report,
  onExportPdf,
  isExporting,
  exportDisabled,
  reportLabel,
  title,
  description,
  disclaimer,
  filterControls,
  loadingLabel,
  errorMessage,
  children,
}: ReportPageTemplateProps<TReport>) {
  return (
    <ReportLayout
      reportLabel={reportLabel}
      title={title}
      description={description}
      lineId={filters.lineId}
      days={filters.days}
      lineOptions={filters.lineOptions}
      onFilterChange={filters.update}
      onExportPdf={onExportPdf}
      isExporting={isExporting}
      exportDisabled={exportDisabled}
      filterControls={filterControls}
      disclaimer={disclaimer}
    >
      {reportQuery.isPending ? <LoadingState label={loadingLabel} /> : null}
      {reportQuery.isError ? (
        <ErrorState
          message={errorMessage}
          onRetry={() => void reportQuery.refetch()}
        />
      ) : null}
      {report ? children(report) : null}
    </ReportLayout>
  );
}
