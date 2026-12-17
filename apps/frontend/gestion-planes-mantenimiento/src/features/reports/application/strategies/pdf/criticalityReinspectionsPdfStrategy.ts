/**
 * Estrategia del reporte 06: encadena tres PDFs (`criticality-performance`, `top-non-compliance` y `reinspection-vs-shift`).
 */

import type { PdfStrategyFor } from "./ReportPdfStrategy";

/** Reporte 06: tres PDFs de criticidad, incumplimiento y reinspección vs turno. */
export const criticalityReinspectionsPdfStrategy: PdfStrategyFor<"criticality-reinspections"> =
  {
    kind: "criticality-reinspections",
    buildRequests: ({ lineId }) => {
      const params = lineId ? { id_line: lineId } : {};
      return [
        { kind: "criticality-performance", params },
        { kind: "top-non-compliance", params },
        { kind: "reinspection-vs-shift", params },
      ];
    },
  };
