import type {
  PlanPerformanceReport,
  ReportFilter,
} from "../../domain/entities/reports";
import type { ReportRepository } from "../../domain/repositories/ReportRepository";

export class GetPlanPerformanceReportUseCase {
  private readonly reportRepository: ReportRepository;

  constructor(reportRepository: ReportRepository) {
    this.reportRepository = reportRepository;
  }

  execute(
    filter: ReportFilter,
  ): Promise<PlanPerformanceReport> {
    return this.reportRepository.getPlanPerformance(filter);
  }
}
