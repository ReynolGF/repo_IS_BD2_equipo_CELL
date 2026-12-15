import { useQuery } from "@tanstack/react-query";
import type { ReportDays } from "../../domain/entities/reports";
import { getCriticalityReinspectionReport } from "../..";
import { useReportContext } from "./useReportContext";

export function useCriticalityReinspectionReport(
  lineId: string,
  days: ReportDays,
) {
  const { filter, enabled } = useReportContext(lineId, days);
  return useQuery({
    queryKey: ["reports", "criticality-reinspection", filter],
    queryFn: () => getCriticalityReinspectionReport.execute(filter),
    enabled,
  });
}
