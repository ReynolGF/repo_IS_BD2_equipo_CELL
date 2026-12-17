/**
 * Implementación de `DashboardRepository`: reúne en paralelo planes, líneas, reinspecciones pendientes, total de tareas e intervenciones de los últimos planes finales, y los agrega con `DashboardMapper`.
 */

import { BaseHttpService } from "#/shared/http/BaseHttpService";
import type { HttpClient } from "#/shared/http/httpClient";
import type { DashboardSummary } from "../../domain/models/DashboardSummary";
import type {
  DashboardRepository,
  DashboardScope,
} from "../../domain/repositories/DashboardRepository";
import { DashboardMapper } from "../mappers/DashboardMapper";
import {
  authorizationListSchema,
  dashboardInterventionListSchema,
  dashboardLinePageSchema,
  dashboardPlanPageSchema,
  operatorLinePlansSchema,
  totalPageSchema,
  type DashboardInterventionAPI,
  type DashboardLineAPI,
  type DashboardPlanAPI,
} from "../schemas/dashboardApi.schema";

/** Planes de los que se consultan las intervenciones (los más recientes). */
const INTERVENTION_PLAN_LIMIT = 30;
const INTERVENTION_STATUSES = new Set([
  "approved",
  "in_execution",
  "completed",
]);

/**
 * Servicio del panel.
 *
 * Llama a `GET /plans?limit=200` (o `GET /operators/me/plans` si el rol es operario), `GET /lines?limit=200`, `GET /reinspections?status=pending&limit=1` y calcula el total de tareas visibles (`GET /technicians/me/authorizations` + `GET /lines/{id}/tasks?limit=1`). Después consulta `GET /plans/{id}/interventions` para hasta 30 planes recientes en estados `approved`, `in_execution` o `completed` (con `Promise.allSettled`, ignorando fallos individuales). Los errores de reinspecciones o del total de tareas se degradan a `0`/`null`.
 *
 * Limitaciones: los listados se truncan a 200 elementos y las líneas no se filtran en el cliente por `scope.lineIds`.
 */
export class DashboardService
  extends BaseHttpService
  implements DashboardRepository
{
  constructor(http: HttpClient) {
    super(http);
  }

  async getSummary(scope: DashboardScope): Promise<DashboardSummary> {
    const [plans, lines, openReinspections, totalTasks] = await Promise.all([
      this.loadPlans(scope),
      this.loadLines(),
      this.loadOpenReinspections(),
      this.loadTotalTasks(scope),
    ]);
    // Alineado con el backend: admin y jefe ven todas las líneas; técnico y operario solo
    // las de su alcance (`scope.lineIds`), igual que sus planes y reinspecciones.
    const canViewAllLines = scope.role === "admin" || scope.role === "boss";
    const visibleLines = canViewAllLines
      ? lines
      : lines.filter((line) => scope.lineIds.includes(String(line.id_line)));
    const interventions = await this.loadInterventions(plans);

    return DashboardMapper.toDomain({
      plans,
      lines: visibleLines,
      interventions,
      openReinspections,
      totalTasks,
    });
  }

  /**
   * El operario no tiene permiso sobre ``GET /plans``: usa ``GET /operators/me/plans``,
   * que devuelve los planes asignados agrupados por línea.
   */
  private async loadPlans(
    scope: DashboardScope,
  ): Promise<DashboardPlanAPI[]> {
    if (scope.role === "operator") {
      const groups = await this.getValidated(
        "/operators/me/plans",
        operatorLinePlansSchema,
      );
      const unique = new Map<number, DashboardPlanAPI>();
      for (const group of groups) {
        for (const item of group.plans) {
          unique.set(item.plan.id_plan, item.plan);
        }
      }
      return [...unique.values()];
    }
    const page = await this.getValidated(
      "/plans?limit=200",
      dashboardPlanPageSchema,
    );
    return page.items;
  }

  private async loadLines(): Promise<DashboardLineAPI[]> {
    const page = await this.getValidated(
      "/lines?limit=200",
      dashboardLinePageSchema,
    );
    return page.items;
  }

  private async loadOpenReinspections(): Promise<number> {
    try {
      const page = await this.getValidated(
        "/reinspections?status=pending&limit=1",
        totalPageSchema,
      );
      return page.total;
    } catch {
      return 0;
    }
  }

  /**
   * Total de tareas del catálogo visible.
   *
   * El operario no tiene acceso al catálogo (devuelve ``null`` y la UI oculta el indicador).
   * Admin y jefe suman el total de ``GET /lines/{id}/tasks`` de todas las líneas; el técnico,
   * solo las de sus líneas autorizadas.
   */
  private async loadTotalTasks(scope: DashboardScope): Promise<number | null> {
    if (scope.role === "operator") return null;
    try {
      const linesPage = await this.getValidated(
        "/lines?limit=200",
        dashboardLinePageSchema,
      );
      let lineIds = linesPage.items.map((line) => line.id_line);

      if (scope.role === "technician") {
        try {
          const authorizations = await this.getValidated(
            "/technicians/me/authorizations",
            authorizationListSchema,
          );
          const allowed = new Set(
            authorizations.map((item) => item.id_line),
          );
          lineIds = lineIds.filter((id) => allowed.has(id));
        } catch {
          // Sin autorizaciones consultables se intenta cada línea y se omiten los 403.
        }
      }

      const totals = await Promise.all(
        lineIds.map(async (idLine) => {
          try {
            const page = await this.getValidated(
              `/lines/${idLine}/tasks?limit=1`,
              totalPageSchema,
            );
            return page.total;
          } catch {
            return 0;
          }
        }),
      );
      return totals.reduce((sum, value) => sum + value, 0);
    } catch {
      return null;
    }
  }

  private async loadInterventions(
    plans: DashboardPlanAPI[],
  ): Promise<Map<number, DashboardInterventionAPI[]>> {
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
        this.getValidated(
          `/plans/${plan.id_plan}/interventions`,
          dashboardInterventionListSchema,
        ),
      ),
    );

    const byPlan = new Map<number, DashboardInterventionAPI[]>();
    results.forEach((result, index) => {
      const plan = recent[index];
      if (plan && result.status === "fulfilled") {
        byPlan.set(plan.id_plan, result.value);
      }
    });
    return byPlan;
  }
}
