/**
 * Composition root de reportes: instancia `ReportService` (fachada que crea `ReportGateway`) con el `httpClient` global.
 */

import { httpClient } from "#/app/httpClient";
import { createReportUseCases } from "./application/reportUseCases";
import { ReportService } from "./infrastructure/services/ReportService";

/**
 * Casos de uso de reportes respaldados por `ReportService`.
 */
export const reportUseCases = createReportUseCases(
  new ReportService(httpClient),
);
