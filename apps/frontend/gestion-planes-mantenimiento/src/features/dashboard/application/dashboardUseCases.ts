import type { DashboardSummary } from "../domain/models/DashboardSummary";
import type {
  DashboardRepository,
  DashboardScope,
} from "../domain/repositories/DashboardRepository";

export function createDashboardUseCases(repository: DashboardRepository) {
  return {
    getSummary: (scope: DashboardScope): Promise<DashboardSummary> =>
      repository.getSummary(scope),
  };
}
