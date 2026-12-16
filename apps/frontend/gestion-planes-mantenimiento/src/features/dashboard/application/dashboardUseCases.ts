/**
 * Caso de uso único del panel: delega la obtención del resumen en `DashboardRepository`.
 */

import type { DashboardSummary } from "../domain/models/DashboardSummary";
import type {
  DashboardRepository,
  DashboardScope,
} from "../domain/repositories/DashboardRepository";

/**
 * Crea los casos de uso del panel.
 *
 * @param repository - Repositorio de resumen (`DashboardService` en producción).
 * @returns `{ getSummary(scope) }` que delega en `repository.getSummary`.
 */
export function createDashboardUseCases(repository: DashboardRepository) {
  return {
    getSummary: (scope: DashboardScope): Promise<DashboardSummary> =>
      repository.getSummary(scope),
  };
}
