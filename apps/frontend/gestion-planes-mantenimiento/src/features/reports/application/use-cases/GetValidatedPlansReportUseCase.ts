import type {
  ReportFilter,
  ValidatedPlanReport,
} from "../../domain/entities/reports";
import type { ReportRepository } from "../../domain/repositories/ReportRepository";

export class GetValidatedPlansReportUseCase {
  private readonly reportRepository: ReportRepository;

  constructor(reportRepository: ReportRepository) {
    this.reportRepository = reportRepository;
  }

  execute(
    filter: ReportFilter,
  ): Promise<ValidatedPlanReport> {
    return this.reportRepository.getValidatedPlans(filter);
  }
}
