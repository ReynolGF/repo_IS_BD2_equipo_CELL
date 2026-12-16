/**
 * Implementación de `PlanRepository` contra la API: listado enriquecido, detalle, generación, validación, revisión y asignación.
 */

import { BaseHttpService } from "#/shared/http/BaseHttpService";
import type { HttpClient } from "#/shared/http/httpClient";
import type { Plan } from "../../domain/entities/plan";
import type {
  AssignPlanCommand,
  GeneratePlanCommand,
  PlanRepository,
  ReviewPlanCommand,
  ValidatePlanCommand,
} from "../../domain/repositories/PlanRepository";
import { PlanMapper } from "../mappers/PlanMapper";
import type { PlanInterventionAPI } from "../mappers/PlanAPI";
import {
  planAssignmentListSchema,
  planAssignmentSchema,
  planDetailSchema,
  planInterventionListSchema,
  planPageSchema,
} from "../schemas/planApi.schema";

/**
 * Servicio de planes.
 *
 * - `getAllPlans()`: `GET /plans?limit=200` y, por cada plan, `getPlanById` (detalle + intervenciones + asignaciones) — N+1 de tres peticiones por plan.
 * - `generatePlan()`: `POST /plans/generate` (mapea a `id_line`, porcentajes, cobertura, total y opcionales `id_origin_revision`, `task_ids`, `strategy`) y recarga el detalle.
 * - `validatePlan()`: `POST /plans/{id}/validate` con observaciones.
 * - `reviewPlan()`: `POST /plans/{id}/review` mapeando `aprobar`→`approve` y `rechazar`→`request_new_plan`.
 * - `assignPlan()`: `POST /plans/{id}/assignments` con `id_operator` y `assignment_date`.
 * - `loadInterventions` y `loadAssignments` degradan a `[]`/`null` si el rol no tiene acceso (operario no ve asignaciones de plan, técnico tampoco).
 */
export class PlanService extends BaseHttpService implements PlanRepository {
  constructor(http: HttpClient) {
    super(http);
  }

  async getAllPlans(): Promise<Plan[]> {
    const page = await this.getValidated("/plans?limit=200", planPageSchema);
    return Promise.all(
      page.items.map((plan) => this.getPlanById(String(plan.id_plan))),
    );
  }

  async getPlanById(planId: string): Promise<Plan> {
    const [detail, interventions, assignments] = await Promise.all([
      this.getValidated(`/plans/${planId}`, planDetailSchema),
      this.loadInterventions(planId),
      this.loadAssignments(planId),
    ]);
    return PlanMapper.toDomain(detail, interventions, assignments);
  }

  async generatePlan(plan: GeneratePlanCommand): Promise<Plan> {
    const payload: {
      id_line: number;
      criticality_level: string;
      preventive_percentage: number;
      corrective_percentage: number;
      predictive_percentage: number;
      system_coverage: number;
      total_task_count: number;
      id_origin_revision?: number;
      task_ids?: number[];
      strategy?: string;
    } = {
      id_line: Number(plan.lineId),
      criticality_level: plan.criticality,
      preventive_percentage: plan.preventivePercentage,
      corrective_percentage: plan.correctivePercentage,
      predictive_percentage: plan.predictivePercentage,
      system_coverage: plan.systemCoverage,
      total_task_count: plan.totalTaskCount,
    };
    if (plan.originRevisionId) {
      payload.id_origin_revision = Number(plan.originRevisionId);
    }
    if (plan.taskIds) {
      payload.task_ids = plan.taskIds.map((id) => Number(id));
    }
    if (plan.strategy) payload.strategy = plan.strategy;

    const created = await this.postValidated(
      "/plans/generate",
      payload,
      planDetailSchema,
    );
    return this.getPlanById(String(created.id_plan));
  }

  async validatePlan(plan: ValidatePlanCommand): Promise<Plan> {
    const payload: { observations?: string } = {};
    if (plan.observations !== undefined) {
      payload.observations = plan.observations;
    }
    await this.postValidated(
      `/plans/${plan.planId}/validate`,
      payload,
      planDetailSchema,
    );
    return this.getPlanById(plan.planId);
  }

  async reviewPlan(plan: ReviewPlanCommand): Promise<Plan> {
    const payload: {
      decision: "approve" | "request_new_plan";
      observations?: string;
      new_generation_criteria?: string;
    } = {
      decision: plan.decision === "aprobar" ? "approve" : "request_new_plan",
    };
    if (plan.observations !== undefined) {
      payload.observations = plan.observations;
    }
    if (plan.newGenerationCriteria !== undefined) {
      payload.new_generation_criteria = plan.newGenerationCriteria;
    }
    await this.postValidated(
      `/plans/${plan.planId}/review`,
      payload,
      planDetailSchema,
    );
    return this.getPlanById(plan.planId);
  }

  async assignPlan(plan: AssignPlanCommand): Promise<Plan> {
    await this.postValidated(
      `/plans/${plan.planId}/assignments`,
      {
        id_operator: Number(plan.operatorId),
        assignment_date: plan.assignmentDate,
      },
      planAssignmentSchema,
    );
    return this.getPlanById(plan.planId);
  }

  private async loadInterventions(
    planId: string,
  ): Promise<PlanInterventionAPI[]> {
    try {
      return await this.getValidated(
        `/plans/${planId}/interventions`,
        planInterventionListSchema,
      );
    } catch {
      // Sin acceso a intervenciones no se inventa avance: el plan queda con 0 tareas completadas.
      return [];
    }
  }

  private async loadAssignments(planId: string) {
    try {
      return await this.getValidated(
        `/plans/${planId}/assignments`,
        planAssignmentListSchema,
      );
    } catch {
      // El técnico no puede consultar asignaciones; null evita inventar "asignado".
      return null;
    }
  }
}
