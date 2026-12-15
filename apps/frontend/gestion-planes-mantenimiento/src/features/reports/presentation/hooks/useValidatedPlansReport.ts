import { useQuery } from "@tanstack/react-query";
import type { ReportDays } from "../../domain/entities/reports";
import { getValidatedPlansReport } from "../..";
import { useReportContext } from "./useReportContext";

export function useValidatedPlansReport(lineId: string, days: ReportDays) {
  const { filter, enabled } = useReportContext(lineId, days);
  return useQuery({
    queryKey: ["reports", "validated-plans", filter],
    queryFn: () => getValidatedPlansReport.execute(filter),
    enabled,
  });
}
