import { useQuery } from "@tanstack/react-query";
import { reportKeys } from "#/shared/query/queryKeys";
import { reportUseCases } from "../../composition";
import type { ReportDays } from "../../domain/entities/reports";
import { useReportContext } from "./useReportContext";

export function useGeneratedPlansReport(lineId: string, days: ReportDays) {
  const { filter, enabled } = useReportContext(lineId, days);
  return useQuery({
    queryKey: reportKeys.generatedPlans(filter),
    queryFn: () => reportUseCases.getGeneratedPlans(filter),
    enabled,
  });
}

export function useMostExecutedTasksReport(lineId: string, days: ReportDays) {
  const { filter, enabled } = useReportContext(lineId, days);
  return useQuery({
    queryKey: reportKeys.mostExecutedTasks(filter),
    queryFn: () => reportUseCases.getMostExecutedTasks(filter),
    enabled,
  });
}

export function useValidatedPlansReport(lineId: string, days: ReportDays) {
  const { filter, enabled } = useReportContext(lineId, days);
  return useQuery({
    queryKey: reportKeys.validatedPlans(filter),
    queryFn: () => reportUseCases.getValidatedPlans(filter),
    enabled,
  });
}

export function useOperatorSeverityReport(lineId: string, days: ReportDays) {
  const { filter, enabled } = useReportContext(lineId, days);
  return useQuery({
    queryKey: reportKeys.operatorSeverity(filter),
    queryFn: () => reportUseCases.getOperatorSeverity(filter),
    enabled,
  });
}

export function usePlanPerformanceReport(lineId: string, days: ReportDays) {
  const { filter, enabled } = useReportContext(lineId, days);
  return useQuery({
    queryKey: reportKeys.planPerformance(filter),
    queryFn: () => reportUseCases.getPlanPerformance(filter),
    enabled,
  });
}

export function useCriticalityReinspectionReport(
  lineId: string,
  days: ReportDays,
) {
  const { filter, enabled } = useReportContext(lineId, days);
  return useQuery({
    queryKey: reportKeys.criticalityReinspection(filter),
    queryFn: () => reportUseCases.getCriticalityReinspection(filter),
    enabled,
  });
}
