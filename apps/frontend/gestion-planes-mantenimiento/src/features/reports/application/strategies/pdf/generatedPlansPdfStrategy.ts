/**
 * Estrategia del reporte 01: genera una petición `line-plans` por línea visible (o la seleccionada) con el orden mapeado.
 */

import type { PdfStrategyFor } from "./ReportPdfStrategy";
import { pdfSortParams } from "./pdfSortParams";

const PDF_SORT_MAP: Record<string, string> = {
  code: "id_plan",
  status: "status",
  criticality: "criticality_level",
  creator: "creator",
  createdAt: "creation_date",
  tasks: "total_task_count",
};

/** Reporte 01: un PDF de planes por línea (`kind: line-plans`). */
export const generatedPlansPdfStrategy: PdfStrategyFor<"generated-plans"> = {
  kind: "generated-plans",
  buildRequests: ({ lineIds, sort }) =>
    lineIds.map((lineId) => ({
      kind: "line-plans" as const,
      params: { id_line: lineId },
      ...pdfSortParams(sort, PDF_SORT_MAP),
    })),
};
