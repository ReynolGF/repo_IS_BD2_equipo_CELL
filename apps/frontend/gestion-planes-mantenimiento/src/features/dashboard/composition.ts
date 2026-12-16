import { httpClient } from "#/app/httpClient";
import { createDashboardUseCases } from "./application/dashboardUseCases";
import { DashboardService } from "./infrastructure/services/DashboardService";

export const dashboardUseCases = createDashboardUseCases(
  new DashboardService(httpClient),
);
