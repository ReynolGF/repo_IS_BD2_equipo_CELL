import { useState } from "react";
import { useLines } from "#/features/lines/presentation/hooks/lineHooks";
import type { ReportDays } from "../../domain/entities/reports";
import { reportFilterPatchSchema } from "../../application/schemas/reportFilter.schema";

/** Estado de filtros compartido por los reportes; no duplica datos remotos. */
export function useReportFilters() {
  const [lineId, setLineId] = useState("");
  const [days, setDays] = useState<ReportDays>(90);
  const linesQuery = useLines();

  const lineOptions = (linesQuery.data ?? []).map(
    (line) => [line.id, line.name] as [string, string],
  );

  const update = (patch: { lineId?: string; days?: ReportDays }) => {
    const parsed = reportFilterPatchSchema.safeParse(patch);
    if (!parsed.success) return;
    if (parsed.data.days !== undefined) setDays(parsed.data.days);
    if (parsed.data.lineId !== undefined) {
      const nextLineId = parsed.data.lineId;
      if (nextLineId === "") {
        setLineId("");
      } else if (lineOptions.some(([id]) => id === nextLineId)) {
        setLineId(nextLineId);
      }
    }
  };

  return { lineId, days, lineOptions, update };
}
