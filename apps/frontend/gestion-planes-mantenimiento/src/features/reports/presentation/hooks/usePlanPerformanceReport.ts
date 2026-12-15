import { useQuery } from "@tanstack/react-query";
import type { ReportDays } from "../../domain/entities/reports";
import { getPlanPerformanceReport } from "../..";
import { useReportContext } from "./useReportContext";

export function usePlanPerformanceReport(lineId: string, days: ReportDays) {
  const { filter, enabled } = useReportContext(lineId, days);
  return useQuery({
    queryKey: ["reports", "plan-performance", filter],
    queryFn: () => getPlanPerformanceReport.execute(filter),
    enabled,
  });
}
