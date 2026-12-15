import type {
  CriticalityReinspectionReport,
  ReportFilter,
} from "../../domain/entities/reports";
import type { ReportRepository } from "../../domain/repositories/ReportRepository";

export class GetCriticalityReinspectionReportUseCase {
  private readonly reportRepository: ReportRepository;

  constructor(reportRepository: ReportRepository) {
    this.reportRepository = reportRepository;
  }

  execute(
    filter: ReportFilter,
  ): Promise<CriticalityReinspectionReport> {
    return this.reportRepository.getCriticalityReinspection(filter);
  }
}
