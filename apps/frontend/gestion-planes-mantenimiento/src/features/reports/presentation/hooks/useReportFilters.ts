import { useState } from "react";
import { useLines } from "#/features/lines/presentation/hooks/useLines";
import type { ReportDays } from "../../domain/entities/reports";

/** Estado de filtros compartido por los reportes; no duplica datos remotos. */
export function useReportFilters() {
  const [lineId, setLineId] = useState("");
  const [days, setDays] = useState<ReportDays>(90);
  const linesQuery = useLines();

  const lineOptions = (linesQuery.data ?? []).map(
    (line) => [line.id, line.name] as [string, string],
  );

  const update = (patch: { lineId?: string; days?: ReportDays }) => {
    if (patch.lineId !== undefined) setLineId(patch.lineId);
    if (patch.days !== undefined) setDays(patch.days);
  };

  return { lineId, days, lineOptions, update };
}
