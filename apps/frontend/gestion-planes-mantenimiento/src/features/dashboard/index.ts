import { GetDashboardSummaryUseCase } from "./application/use-cases/GetDashboardSummaryUseCase";
import { DashboardService } from "./infrastructure/services/DashboardService";

const dashboardRepository = new DashboardService();

export const getDashboardSummary = new GetDashboardSummaryUseCase(
  dashboardRepository,
);
