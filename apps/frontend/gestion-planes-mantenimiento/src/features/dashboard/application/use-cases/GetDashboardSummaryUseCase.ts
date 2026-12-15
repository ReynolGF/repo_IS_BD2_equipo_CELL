import type { Role } from "#/features/auth/domain/models/Role";
import type { DashboardSummary } from "../../domain/models/DashboardSummary";
import type {
  DashboardRepository,
  DashboardScope,
} from "../../domain/repositories/DashboardRepository";

/** Agregados de panel; fórmulas demostrativas señaladas en la UI. */
export class GetDashboardSummaryUseCase {
  private readonly dashboardService: DashboardRepository;
  constructor(dashboardService: DashboardRepository) {
    this.dashboardService = dashboardService;
  }

  execute(
    role: Role,
    lineIds: string[],
    operatorId?: string,
  ): Promise<DashboardSummary> {
    const scope: DashboardScope = {
      role,
      lineIds,
      ...(operatorId ? { operatorId } : {}),
    };
    return this.dashboardService.getSummary(scope);
  }
}
