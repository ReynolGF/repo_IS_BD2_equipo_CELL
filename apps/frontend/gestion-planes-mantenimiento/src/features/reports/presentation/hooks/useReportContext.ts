import { useMemo } from "react";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import type { ReportDays, ReportFilter } from "../../domain/entities/reports";

export function useReportContext(lineId: string, days: ReportDays) {
  const { user } = useAuthorization();
  const filter: ReportFilter = useMemo(
    () => ({ days, ...(lineId ? { lineId } : {}) }),
    [days, lineId],
  );
  return { filter, enabled: Boolean(user) };
}
