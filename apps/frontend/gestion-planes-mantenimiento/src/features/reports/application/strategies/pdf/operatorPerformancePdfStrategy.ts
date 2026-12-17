/**
 * Estrategia del reporte 04: una petición `operator-performance` por cada plan distinto presente en las filas del reporte.
 */

import type { PdfStrategyFor } from "./ReportPdfStrategy";
import { pdfSortParams } from "./pdfSortParams";

const PDF_SORT_MAP: Record<string, string> = {
  operator: "operator",
  criticality: "criticality_level",
  tasks: "interventions",
  completed: "fulfilled",
  compliance: "compliance_rate",
};

/** Reporte 04: un PDF de desempeño por cada plan presente en el reporte. */
export const operatorPerformancePdfStrategy: PdfStrategyFor<"operator-performance"> =
  {
    kind: "operator-performance",
    buildRequests: ({ report, sort }) => {
      const planIds = [...new Set((report?.rows ?? []).map((row) => row.planId))];
      return planIds.map((planId) => ({
        kind: "operator-performance" as const,
        params: { id_plan: planId },
        ...pdfSortParams(sort, PDF_SORT_MAP),
      }));
    },
  };
