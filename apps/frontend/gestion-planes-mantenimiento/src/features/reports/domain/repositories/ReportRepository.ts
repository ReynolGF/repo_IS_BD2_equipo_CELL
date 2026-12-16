import type {
  CriticalityReinspectionReport,
  ExecutedTaskReport,
  GeneratedPlanReport,
  OperatorSeverityReport,
  PlanPerformanceReport,
  ReportFilter,
  ValidatedPlanReport,
} from "../entities/reports";
import type { ReportPdfFile, ReportPdfOptions } from "../entities/reportPdf";

export interface ReportRepository {
  getGeneratedPlans(filter: ReportFilter): Promise<GeneratedPlanReport>;
  getMostExecutedTasks(filter: ReportFilter): Promise<ExecutedTaskReport>;
  getValidatedPlans(filter: ReportFilter): Promise<ValidatedPlanReport>;
  getOperatorSeverity(filter: ReportFilter): Promise<OperatorSeverityReport>;
  getPlanPerformance(filter: ReportFilter): Promise<PlanPerformanceReport>;
  getCriticalityReinspection(
    filter: ReportFilter,
  ): Promise<CriticalityReinspectionReport>;
  getReportPdf(options: ReportPdfOptions): Promise<ReportPdfFile>;
}
