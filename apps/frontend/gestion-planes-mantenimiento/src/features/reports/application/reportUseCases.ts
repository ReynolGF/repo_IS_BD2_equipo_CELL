/**
 * Casos de uso de reportes: validan el filtro común (`lineId?`, `days`) con Zod antes de delegar en `ReportRepository`; la exportación PDF delega sin validación adicional.
 */

import { validateSchema } from "#/shared/validations/validateSchema";
import type { ReportPdfFile, ReportPdfOptions } from "../domain/entities/reportPdf";
import type {
  CriticalityReinspectionReport,
  ExecutedTaskReport,
  GeneratedPlanReport,
  OperatorSeverityReport,
  PlanPerformanceReport,
  ReportFilter,
  ValidatedPlanReport,
} from "../domain/entities/reports";
import type { ReportRepository } from "../domain/repositories/ReportRepository";
import { reportFilterSchema } from "./schemas/reportFilter.schema";

/**
 * Crea los casos de uso de reportes.
 *
 * @param repository - `ReportRepository`.
 * @returns `getGeneratedPlans`, `getMostExecutedTasks`, `getValidatedPlans`, `getOperatorSeverity`, `getPlanPerformance`, `getCriticalityReinspection` (todas validan el filtro con `reportFilterSchema`) y `exportReportPdf`.
 */
export function createReportUseCases(repository: ReportRepository) {
  const validatedFilter = (filter: ReportFilter): ReportFilter =>
    validateSchema(reportFilterSchema, filter);

  return {
    getGeneratedPlans: (filter: ReportFilter): Promise<GeneratedPlanReport> =>
      repository.getGeneratedPlans(validatedFilter(filter)),
    getMostExecutedTasks: (filter: ReportFilter): Promise<ExecutedTaskReport> =>
      repository.getMostExecutedTasks(validatedFilter(filter)),
    getValidatedPlans: (filter: ReportFilter): Promise<ValidatedPlanReport> =>
      repository.getValidatedPlans(validatedFilter(filter)),
    getOperatorSeverity: (filter: ReportFilter): Promise<OperatorSeverityReport> =>
      repository.getOperatorSeverity(validatedFilter(filter)),
    getPlanPerformance: (filter: ReportFilter): Promise<PlanPerformanceReport> =>
      repository.getPlanPerformance(validatedFilter(filter)),
    getCriticalityReinspection: (
      filter: ReportFilter,
    ): Promise<CriticalityReinspectionReport> =>
      repository.getCriticalityReinspection(validatedFilter(filter)),
    exportReportPdf: (options: ReportPdfOptions): Promise<ReportPdfFile> =>
      repository.getReportPdf(options),
  };
}
