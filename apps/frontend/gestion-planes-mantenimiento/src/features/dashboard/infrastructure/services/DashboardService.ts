import type { LineAPI } from "#/features/lines/infrastructure/mappers/LineAPI";
import { HttpClient } from "#/shared/http/httpClient";
import type { DashboardSummary } from "../../domain/models/DashboardSummary";
import type {
  DashboardRepository,
  DashboardScope,
} from "../../domain/repositories/DashboardRepository";
import type {
  OperatorLinePlansAPI,
  PageAPI,
  PlanInterventionAPI,
  PlanSummaryAPI,
} from "../mappers/DashboardAPI";
import { DashboardMapper } from "../mappers/DashboardMapper";

const httpClient = new HttpClient();

/** Planes de los que se consultan las intervenciones (los más recientes). */
const INTERVENTION_PLAN_LIMIT = 30;
const INTERVENTION_STATUSES = new Set([
  "approved",
  "in_execution",
  "completed",
]);

export class DashboardService implements DashboardRepository {
  async getSummary(scope: DashboardScope): Promise<DashboardSummary> {
    const [plans, lines, openReinspections, totalTasks] = await Promise.all([
      this.loadPlans(scope),
      this.loadLines(),
      this.loadOpenReinspections(),
      this.loadTotalTasks(scope),
    ]);
    const interventions = await this.loadInterventions(plans);

    return DashboardMapper.toDomain({
      plans,
      lines,
      interventions,
      openReinspections,
      totalTasks,
    });
  }

  /**
   * El operario no tiene permiso sobre ``GET /plans``: usa ``GET /operators/me/plans``,
   * que devuelve los planes asignados agrupados por línea.
   */
  private async loadPlans(scope: DashboardScope): Promise<PlanSummaryAPI[]> {
    if (scope.role === "operator") {
      const { data } = await httpClient.get<OperatorLinePlansAPI[]>(
        "/operators/me/plans",
      );
      const unique = new Map<number, PlanSummaryAPI>();
      for (const group of data) {
        for (const item of group.plans)
          unique.set(item.plan.id_plan, item.plan);
      }
      return [...unique.values()];
    }
    const { data } =
      await httpClient.get<PageAPI<PlanSummaryAPI>>("/plans?limit=200");
    return data.items;
  }

  private async loadLines(): Promise<LineAPI[]> {
    const { data } = await httpClient.get<PageAPI<LineAPI>>("/lines?limit=200");
    return data.items;
  }

  private async loadOpenReinspections(): Promise<number> {
    try {
      const { data } = await httpClient.get<PageAPI<unknown>>(
        "/reinspections?status=pending&limit=1",
      );
      return data.total;
    } catch {
      return 0;
    }
  }

  /** ``GET /tasks`` lista las tareas del técnico autenticado; otros roles no tienen acceso. */
  private async loadTotalTasks(scope: DashboardScope): Promise<number | null> {
    if (scope.role !== "technician") return null;
    try {
      const { data } = await httpClient.get<PageAPI<unknown>>("/tasks?limit=1");
      return data.total;
    } catch {
      return null;
    }
  }

  private async loadInterventions(
    plans: PlanSummaryAPI[],
  ): Promise<Map<number, PlanInterventionAPI[]>> {
    const recent = plans
      .filter((plan) => INTERVENTION_STATUSES.has(plan.status))
      .sort(
        (a, b) =>
          new Date(b.creation_date).getTime() -
          new Date(a.creation_date).getTime(),
      )
      .slice(0, INTERVENTION_PLAN_LIMIT);

    const results = await Promise.allSettled(
      recent.map((plan) =>
        httpClient.get<PlanInterventionAPI[]>(
          `/plans/${plan.id_plan}/interventions`,
        ),
      ),
    );

    const byPlan = new Map<number, PlanInterventionAPI[]>();
    results.forEach((result, index) => {
      const plan = recent[index];
      if (plan && result.status === "fulfilled") {
        byPlan.set(plan.id_plan, result.value.data);
      }
    });
    return byPlan;
  }
}
