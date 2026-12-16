/**
 * Estrategia del reporte 05: una petición `lines-comparison` para la línea seleccionada o todas las visibles.
 */

import type { PdfStrategyFor } from "./ReportPdfStrategy";
import { pdfSortParams } from "./pdfSortParams";

const PDF_SORT_MAP: Record<string, string> = {
  plan: "id_plan",
  line: "line",
  system: "system",
  tasks: "total_task_count",
  high: "high",
  medium: "medium",
  low: "low",
};

/** Reporte 05: comparación de planes de la línea seleccionada. */
export const planPerformancePdfStrategy: PdfStrategyFor<"plan-performance"> = {
  kind: "plan-performance",
  buildRequests: ({ lineId, sort }) => [
    {
      kind: "lines-comparison" as const,
      params: lineId ? { id_line: lineId } : {},
      ...pdfSortParams(sort, PDF_SORT_MAP),
    },
  ],
};
