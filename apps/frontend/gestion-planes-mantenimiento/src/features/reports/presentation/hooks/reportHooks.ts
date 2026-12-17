/**
 * Hooks de TanStack Query para los seis reportes; comparten `useReportContext` para construir el filtro y habilitar la consulta con sesión.
 */

import { useQuery } from "@tanstack/react-query";
import { reportKeys } from "#/shared/query/queryKeys";
import { reportUseCases } from "../../composition";
import type { ReportDays } from "../../domain/entities/reports";
import { useReportContext } from "./useReportContext";

/**
 * Consulta el reporte 01 de planes generados (`reportUseCases.getGeneratedPlans`).
 */
export function useGeneratedPlansReport(lineId: string, days: ReportDays) {
  const { filter, enabled } = useReportContext(lineId, days);
  return useQuery({
    queryKey: reportKeys.generatedPlans(filter),
    queryFn: () => reportUseCases.getGeneratedPlans(filter),
    enabled,
  });
}

/**
 * Consulta el reporte 02 de tareas más ejecutadas.
 */
export function useMostExecutedTasksReport(lineId: string, days: ReportDays) {
  const { filter, enabled } = useReportContext(lineId, days);
  return useQuery({
    queryKey: reportKeys.mostExecutedTasks(filter),
    queryFn: () => reportUseCases.getMostExecutedTasks(filter),
    enabled,
  });
}

/**
 * Consulta el reporte 03 de planes validados.
 */
export function useValidatedPlansReport(lineId: string, days: ReportDays) {
  const { filter, enabled } = useReportContext(lineId, days);
  return useQuery({
    queryKey: reportKeys.validatedPlans(filter),
    queryFn: () => reportUseCases.getValidatedPlans(filter),
    enabled,
  });
}

/**
 * Consulta el reporte 04 de desempeño de operarios.
 */
export function useOperatorSeverityReport(lineId: string, days: ReportDays) {
  const { filter, enabled } = useReportContext(lineId, days);
  return useQuery({
    queryKey: reportKeys.operatorSeverity(filter),
    queryFn: () => reportUseCases.getOperatorSeverity(filter),
    enabled,
  });
}

/**
 * Consulta el reporte 05 de desempeño por plan.
 */
export function usePlanPerformanceReport(lineId: string, days: ReportDays) {
  const { filter, enabled } = useReportContext(lineId, days);
  return useQuery({
    queryKey: reportKeys.planPerformance(filter),
    queryFn: () => reportUseCases.getPlanPerformance(filter),
    enabled,
  });
}

/**
 * Consulta el reporte 06 de criticidad y reinspecciones.
 */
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
