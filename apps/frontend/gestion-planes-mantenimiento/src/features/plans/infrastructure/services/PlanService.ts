import { HttpClient } from "#/shared/http/httpClient";
import type { Plan } from "../../domain/entities/plan";
import type { AssignPlanCommand } from "../../domain/repositories/AssignPlanCommand";
import type { GeneratePlanCommand } from "../../domain/repositories/GeneratePlanCommand";
import type { PlanRepository } from "../../domain/repositories/PlanRepository";
import type { ReviewPlanCommand } from "../../domain/repositories/ReviewPlanCommand";
import type { UpdatePlanCommand } from "../../domain/repositories/UpdatePlanCommand";
import type { ValidatePlanCommand } from "../../domain/repositories/ValidatePlanCommand";
import { PlanMapper } from "../mappers/PlanMapper";
import type {
  PlanAssignmentAPI,
  PlanDetailAPI,
  PlanInterventionAPI,
  PlanSummaryAPI,
} from "../mappers/PlanAPI";

const httpClient = new HttpClient();

interface Page<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

const NO_EDIT =
  "El backend no expone edición ni eliminación de planes: solo generación y transiciones de estado (validar, revisar, asignar).";

export class PlanService implements PlanRepository {
  async getAllPlans(): Promise<Plan[]> {
    const { data } =
      await httpClient.get<Page<PlanSummaryAPI>>("/plans?limit=200");
    return Promise.all(
      data.items.map((plan) => this.getPlanById(String(plan.id_plan))),
    );
  }

  async getPlanById(planId: string): Promise<Plan> {
    const [{ data: detail }, interventions, assignments] = await Promise.all([
      httpClient.get<PlanDetailAPI>(`/plans/${planId}`),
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

    const { data } = await httpClient.post<PlanDetailAPI>(
      "/plans/generate",
      payload,
    );
    return this.getPlanById(String(data.id_plan));
  }

  async validatePlan(plan: ValidatePlanCommand): Promise<Plan> {
    await httpClient.post<PlanDetailAPI>(`/plans/${plan.planId}/validate`, {
      observations: plan.observations,
    });
    return this.getPlanById(plan.planId);
  }

  async reviewPlan(plan: ReviewPlanCommand): Promise<Plan> {
    await httpClient.post<PlanDetailAPI>(`/plans/${plan.planId}/review`, {
      decision: plan.decision === "aprobar" ? "approve" : "request_new_plan",
      observations: plan.observations,
      new_generation_criteria: plan.newGenerationCriteria,
    });
    return this.getPlanById(plan.planId);
  }

  async assignPlan(plan: AssignPlanCommand): Promise<Plan> {
    await httpClient.post(`/plans/${plan.planId}/assignments`, {
      id_operator: Number(plan.operatorId),
      assignment_date: plan.assignmentDate,
    });
    return this.getPlanById(plan.planId);
  }

  async updatePlan(_plan: UpdatePlanCommand): Promise<Plan> {
    throw new Error(NO_EDIT);
  }

  async deletePlan(_planId: string): Promise<void> {
    throw new Error(NO_EDIT);
  }

  private async loadInterventions(
    planId: string,
  ): Promise<PlanInterventionAPI[]> {
    try {
      const { data } = await httpClient.get<PlanInterventionAPI[]>(
        `/plans/${planId}/interventions`,
      );
      return data;
    } catch {
      // Sin acceso a intervenciones no se inventa avance: el plan queda con 0 tareas completadas.
      return [];
    }
  }

  private async loadAssignments(
    planId: string,
  ): Promise<PlanAssignmentAPI[] | null> {
    try {
      const { data } = await httpClient.get<PlanAssignmentAPI[]>(
        `/plans/${planId}/assignments`,
      );
      return data;
    } catch {
      // El técnico no puede consultar asignaciones; null evita inventar “asignado”.
      return null;
    }
  }
}
