/**
 * Estrategia del reporte 02: una petición `top-tasks` por línea con `limit=100` y orden mapeado.
 */

import type { PdfStrategyFor } from "./ReportPdfStrategy";
import { pdfSortParams } from "./pdfSortParams";

const PDF_SORT_MAP: Record<string, string> = {
  id: "id_task",
  title: "description",
  executions: "executions",
  fulfilled: "fulfilled",
  complianceRate: "compliance_rate",
  criticality: "criticality_level",
  type: "type",
  equipment: "system",
};

/** Reporte 02: top 100 de tareas por línea (`kind: top-tasks`). */
export const mostExecutedTasksPdfStrategy: PdfStrategyFor<"most-executed-tasks"> =
  {
    kind: "most-executed-tasks",
    buildRequests: ({ lineIds, sort }) =>
      lineIds.map((lineId) => ({
        kind: "top-tasks" as const,
        params: { id_line: lineId, limit: 100 },
        ...pdfSortParams(sort, PDF_SORT_MAP),
      })),
  };
