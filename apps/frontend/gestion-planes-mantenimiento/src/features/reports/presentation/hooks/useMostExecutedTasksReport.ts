import { useQuery } from "@tanstack/react-query";
import type { ReportDays } from "../../domain/entities/reports";
import { getMostExecutedTasksReport } from "../..";
import { useReportContext } from "./useReportContext";

export function useMostExecutedTasksReport(lineId: string, days: ReportDays) {
  const { filter, enabled } = useReportContext(lineId, days);
  return useQuery({
    queryKey: ["reports", "executed-tasks", filter],
    queryFn: () => getMostExecutedTasksReport.execute(filter),
    enabled,
  });
}
