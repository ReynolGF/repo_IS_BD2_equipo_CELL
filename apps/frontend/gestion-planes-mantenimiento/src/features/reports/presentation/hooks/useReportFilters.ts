/**
 * Hook de estado local de filtros de reportes (línea y periodo) con las líneas cargadas vía `useLines`, acotadas a `user.lineIds` para técnico/operario, y validación de parches con Zod.
 */

import { useState } from "react";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import { useLines } from "#/features/lines/presentation/hooks/lineHooks";
import type { ReportDays } from "../../domain/entities/reports";
import { reportFilterPatchSchema } from "../../application/schemas/reportFilter.schema";

/** Estado de filtros compartido por los reportes; no duplica datos remotos. */
export function useReportFilters() {
  const [lineId, setLineId] = useState("");
  const [days, setDays] = useState<ReportDays>(90);
  const linesQuery = useLines();
  const { user } = useAuthorization();
  const canViewAllLines = user?.role === "admin" || user?.role === "boss";
  const allowedLineIds =
    !user || canViewAllLines ? null : new Set(user.lineIds);

  // El backend solo permite reportar sobre las líneas visibles para el rol:
  // admin/jefe todas; técnico sus líneas autorizadas; operario sus líneas asignadas.
  const lineOptions = (linesQuery.data ?? [])
    .filter((line) => !allowedLineIds || allowedLineIds.has(line.id))
    .map((line) => [line.id, line.name] as [string, string]);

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
