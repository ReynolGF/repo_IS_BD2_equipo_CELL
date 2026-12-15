import type {
  ExecutedTaskReport,
  ReportFilter,
} from "../../domain/entities/reports";
import type { ReportRepository } from "../../domain/repositories/ReportRepository";

export class GetMostExecutedTasksReportUseCase {
  private readonly reportRepository: ReportRepository;

  constructor(reportRepository: ReportRepository) {
    this.reportRepository = reportRepository;
  }

  execute(
    filter: ReportFilter,
  ): Promise<ExecutedTaskReport> {
    return this.reportRepository.getMostExecutedTasks(filter);
  }
}
