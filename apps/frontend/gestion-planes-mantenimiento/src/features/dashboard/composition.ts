/**
 * Composition root del panel: crea los casos de uso del dashboard con `DashboardService` y el `httpClient` global.
 */

import { httpClient } from "#/app/httpClient";
import { createDashboardUseCases } from "./application/dashboardUseCases";
import { DashboardService } from "./infrastructure/services/DashboardService";

/**
 * Casos de uso del panel (`getSummary`) con `DashboardService` como repositorio.
 */
export const dashboardUseCases = createDashboardUseCases(
  new DashboardService(httpClient),
);
