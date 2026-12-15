import type {
  OperatorSeverityReport,
  ReportFilter,
} from "../../domain/entities/reports";
import type { ReportRepository } from "../../domain/repositories/ReportRepository";

export class GetOperatorSeverityReportUseCase {
  private readonly reportRepository: ReportRepository;

  constructor(reportRepository: ReportRepository) {
    this.reportRepository = reportRepository;
  }

  execute(
    filter: ReportFilter,
  ): Promise<OperatorSeverityReport> {
    return this.reportRepository.getOperatorSeverity(filter);
  }
}
