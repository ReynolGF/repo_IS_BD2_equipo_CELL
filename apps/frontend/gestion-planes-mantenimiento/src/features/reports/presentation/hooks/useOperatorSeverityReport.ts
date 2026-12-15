import { useQuery } from "@tanstack/react-query";
import type { ReportDays } from "../../domain/entities/reports";
import { getOperatorSeverityReport } from "../..";
import { useReportContext } from "./useReportContext";

export function useOperatorSeverityReport(lineId: string, days: ReportDays) {
  const { filter, enabled } = useReportContext(lineId, days);
  return useQuery({
    queryKey: ["reports", "operator-severity", filter],
    queryFn: () => getOperatorSeverityReport.execute(filter),
    enabled,
  });
}
