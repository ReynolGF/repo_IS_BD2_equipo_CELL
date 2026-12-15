import { useQuery } from "@tanstack/react-query";
import type { ReportDays } from "../../domain/entities/reports";
import { getGeneratedPlansReport } from "../..";
import { useReportContext } from "./useReportContext";

export function useGeneratedPlansReport(lineId: string, days: ReportDays) {
  const { filter, enabled } = useReportContext(lineId, days);
  return useQuery({
    queryKey: ["reports", "generated-plans", filter],
    queryFn: () => getGeneratedPlansReport.execute(filter),
    enabled,
  });
}
