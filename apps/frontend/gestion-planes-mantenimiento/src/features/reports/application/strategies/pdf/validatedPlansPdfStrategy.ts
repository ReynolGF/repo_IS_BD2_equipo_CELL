/**
 * Estrategia del reporte 03: una petición `validated-plans` por cada revisor distinto presente en las filas visibles.
 */

import type { PdfStrategyFor } from "./ReportPdfStrategy";
import { pdfSortParams } from "./pdfSortParams";

const PDF_SORT_MAP: Record<string, string> = {
  plan: "id_plan",
  line: "line",
  date: "validation_date",
  observations: "observations",
  status: "status",
};

/** Reporte 03: un PDF de planes validados por cada revisor visible. */
export const validatedPlansPdfStrategy: PdfStrategyFor<"validated-plans"> = {
  kind: "validated-plans",
  buildRequests: ({ rows, sort }) => {
    const reviewerIds = [...new Set(rows.map((row) => row.reviewerId))];
    return reviewerIds.map((reviewerId) => ({
      kind: "validated-plans" as const,
      params: { id_technician: reviewerId },
      ...pdfSortParams(sort, PDF_SORT_MAP),
    }));
  },
};
