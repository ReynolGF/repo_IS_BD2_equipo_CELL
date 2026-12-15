import type {
  GeneratedPlanReport,
  ReportFilter,
} from "../../domain/entities/reports";
import type { ReportRepository } from "../../domain/repositories/ReportRepository";

export class GetGeneratedPlansReportUseCase {
  private readonly reportRepository: ReportRepository;

  constructor(reportRepository: ReportRepository) {
    this.reportRepository = reportRepository;
  }

  execute(
    filter: ReportFilter,
  ): Promise<GeneratedPlanReport> {
    return this.reportRepository.getGeneratedPlans(filter);
  }
}
