/**
 * Hook orquestador de una página de reporte: filtros, consulta, orden de tabla, exportación PDF mediante la estrategia del reporte y cálculo de deshabilitado.
 */

import { useState } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import {
  getPdfStrategy,
  type ReportPdfContexts,
  type ReportPdfStrategyKey,
} from "../../application/strategies/pdf/pdfStrategyRegistry";
import type { ReportDays } from "../../domain/entities/reports";
import type { ReportTableSort } from "../../domain/entities/reportPdf";
import { useReportFilters } from "./useReportFilters";
import { useReportPdfExport } from "./useReportPdfExport";

/**
 * Configuración de `useReportPage`: tipo de estrategia PDF, hook de consulta, orden inicial, constructor del contexto PDF y regla opcional de deshabilitado.
 */
export interface ReportPageConfig<K extends ReportPdfStrategyKey, TReport> {
  kind: K;
  useReport: (lineId: string, days: ReportDays) => UseQueryResult<TReport>;
  initialSort: NonNullable<ReportTableSort>;
  /** Adapta los datos de la página al contexto que espera la estrategia PDF. */
  buildPdfContext: (input: {
    lineId: string;
    lineIds: string[];
    report: TReport | undefined;
    sort: ReportTableSort;
  }) => ReportPdfContexts[K];
  /** Por defecto se deshabilita la exportación mientras el reporte carga. */
  exportDisabled?: (input: {
    isPending: boolean;
    lineId: string;
    lineCount: number;
  }) => boolean;
}

/**
 * Flujo común de una página de reporte: filtros, consulta, orden de tabla,
 * exportación a PDF y estado de deshabilitado. Cada página aporta su hook de
 * consulta, orden inicial y contexto de exportación.
 */
export function useReportPage<K extends ReportPdfStrategyKey, TReport>(
  config: ReportPageConfig<K, TReport>,
) {
  const filters = useReportFilters();
  const reportQuery = config.useReport(filters.lineId, filters.days);
  const report = reportQuery.data;
  const { exportPdfs, isExporting } = useReportPdfExport();
  const [tableSort, setTableSort] = useState<ReportTableSort>({
    key: config.initialSort.key,
    direction: config.initialSort.direction,
  });

  const lineIds = filters.lineId
    ? [filters.lineId]
    : filters.lineOptions.map(([id]) => id);

  const handleExportPdf = () => {
    const strategy = getPdfStrategy(config.kind);
    const requests = strategy.buildRequests(
      config.buildPdfContext({
        lineId: filters.lineId,
        lineIds,
        report,
        sort: tableSort,
      }),
    );
    void exportPdfs(requests);
  };

  const exportDisabled = config.exportDisabled
    ? config.exportDisabled({
        isPending: reportQuery.isPending,
        lineId: filters.lineId,
        lineCount: filters.lineOptions.length,
      })
    : reportQuery.isPending;

  return {
    filters,
    reportQuery,
    report,
    tableSort,
    setTableSort,
    isExporting,
    exportDisabled,
    handleExportPdf,
  };
}
