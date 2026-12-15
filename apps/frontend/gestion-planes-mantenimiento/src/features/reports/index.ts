import { GetCriticalityReinspectionReportUseCase } from "./application/use-cases/GetCriticalityReinspectionReportUseCase";
import { GetGeneratedPlansReportUseCase } from "./application/use-cases/GetGeneratedPlansReportUseCase";
import { GetMostExecutedTasksReportUseCase } from "./application/use-cases/GetMostExecutedTasksReportUseCase";
import { GetOperatorSeverityReportUseCase } from "./application/use-cases/GetOperatorSeverityReportUseCase";
import { GetPlanPerformanceReportUseCase } from "./application/use-cases/GetPlanPerformanceReportUseCase";
import { GetValidatedPlansReportUseCase } from "./application/use-cases/GetValidatedPlansReportUseCase";
import { ReportService } from "./infrastructure/services/ReportService";

const reportRepository = new ReportService();

export const getGeneratedPlansReport = new GetGeneratedPlansReportUseCase(
  reportRepository,
);
export const getMostExecutedTasksReport = new GetMostExecutedTasksReportUseCase(
  reportRepository,
);
export const getValidatedPlansReport = new GetValidatedPlansReportUseCase(
  reportRepository,
);
export const getOperatorSeverityReport = new GetOperatorSeverityReportUseCase(
  reportRepository,
);
export const getPlanPerformanceReport = new GetPlanPerformanceReportUseCase(
  reportRepository,
);
export const getCriticalityReinspectionReport =
  new GetCriticalityReinspectionReportUseCase(reportRepository);

export { ReportsIndexPage } from "./presentation/pages/ReportsIndexPage";
export { GeneratedPlansPage } from "./presentation/pages/GeneratedPlansPage";
export { MostExecutedTasksPage } from "./presentation/pages/MostExecutedTasksPage";
export { ValidatedPlansPage } from "./presentation/pages/ValidatedPlansPage";
export { OperatorPerformancePage } from "./presentation/pages/OperatorPerformancePage";
export { PlanPerformancePage } from "./presentation/pages/PlanPerformancePage";
export { CriticalityReinspectionsPage } from "./presentation/pages/CriticalityReinspectionsPage";
export type {
  CriticalityReinspectionReport,
  ExecutedTaskReport,
  GeneratedPlanReport,
  OperatorSeverityReport,
  PlanPerformanceReport,
  ReportDays,
  ReportFilter,
  ValidatedPlanReport,
} from "./domain/entities/reports";
