import { httpClient } from "#/app/httpClient";
import { createReportUseCases } from "./application/reportUseCases";
import { ReportService } from "./infrastructure/services/ReportService";

export const reportUseCases = createReportUseCases(
  new ReportService(httpClient),
);
