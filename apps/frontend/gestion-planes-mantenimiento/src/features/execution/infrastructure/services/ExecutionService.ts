/**
 * Implementación de `ExecutionRepository` contra los endpoints existentes de planes, asignaciones, intervenciones y reinspecciones (el backend no tiene `/execution/*`).
 */

import type { z } from "zod";
import { BaseHttpService } from "#/shared/http/BaseHttpService";
import type { HttpClient } from "#/shared/http/httpClient";
import { pageSchema } from "#/shared/validations/api.schemas";
import type {
  CompatReinspectionFilters,
  ExecutionIntervention,
  ExecutionPlan,
  ExecutionReinspection,
  OperatorLine,
  OperatorLinePlans,
  SupportTechnician,
} from "../../domain/entities/executionPlan";
import type {
  ExecutionRepository,
  ExecutionScope,
  RecordInterventionCommand,
  RequestInterventionReinspectionCommand,
  ResolveReinspectionCommand,
} from "../../domain/repositories/ExecutionRepository";
import {
  ExecutionMapper,
  resultToBackend,
  type PlanReference,
} from "../mappers/ExecutionMapper";
import type {
  AssignmentAPI,
  InterventionAPI,
  PlanDetailAPI,
  PlanReadAPI,
  ReinspectionAPI,
} from "../mappers/ExecutionAPI";
import {
  assignmentListSchema,
  interventionListSchema,
  interventionSchema,
  lineReadSchema,
  operatorLinePlansSchema,
  planDetailSchema,
  planReadSchema,
  reinspectionSchema,
} from "../schemas/executionApi.schema";

const EXECUTION_PLAN_STATUSES = new Set([
  "approved",
  "in_execution",
  "completed",
]);

/**
 * Servicio de ejecución contra la API FastAPI.
 *
 * Usa solo endpoints existentes en el backend: planes, asignaciones, intervenciones por plan e
 * reinspecciones. El backend no expone edición/eliminación de intervenciones o reinspecciones ni
 * `/execution/*`.
 */
export class ExecutionService
  extends BaseHttpService
  implements ExecutionRepository
{
  constructor(http: HttpClient) {
    super(http);
  }

  private async getAllPages<T>(
    path: string,
    itemSchema: z.ZodType<T>,
    params: Record<string, string | undefined> = {},
  ): Promise<T[]> {
    const items: T[] = [];
    let offset = 0;
    for (let page = 0; page < 50; page += 1) {
      const query = new URLSearchParams();
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== "") query.set(key, value);
      }
      query.set("limit", "200");
      query.set("offset", String(offset));
      const parsed = await this.getValidated(
        `${path}?${query.toString()}`,
        pageSchema(itemSchema),
      );
      items.push(...parsed.items);
      if (parsed.items.length === 0) break;
      offset += parsed.items.length;
      if (offset >= parsed.total) break;
    }
    return items;
  }

  private async loadAllPlans(): Promise<PlanReadAPI[]> {
    return this.getAllPages<PlanReadAPI>("/plans", planReadSchema);
  }

  private loadPlanDetail(planId: string): Promise<PlanDetailAPI> {
    return this.getValidated(`/plans/${planId}`, planDetailSchema);
  }

  private loadPlanInterventions(planId: string): Promise<InterventionAPI[]> {
    return this.getValidated(
      `/plans/${planId}/interventions`,
      interventionListSchema,
    );
  }

  private async loadPlanAssignments(
    planId: string,
  ): Promise<AssignmentAPI[]> {
    try {
      return await this.getValidated(
        `/plans/${planId}/assignments`,
        assignmentListSchema,
      );
    } catch {
      // Técnicos y operarios no pueden consultar asignaciones de un plan.
      return [];
    }
  }

  private loadReinspectionsPage(
    params: Record<string, string | undefined> = {},
  ): Promise<ReinspectionAPI[]> {
    return this.getAllPages<ReinspectionAPI>(
      "/reinspections",
      reinspectionSchema,
      params,
    );
  }

  private async loadPlanReferenceMap(
    scope: ExecutionScope,
  ): Promise<Map<string, PlanReference>> {
    const map = new Map<string, PlanReference>();
    if (scope.role === "operator") {
      const groups = await this.getValidated(
        "/operators/me/plans",
        operatorLinePlansSchema,
      );
      for (const group of groups) {
        for (const item of group.plans) {
          const reference = ExecutionMapper.toPlanReference(item.plan);
          map.set(reference.id, reference);
        }
      }
      return map;
    }
    try {
      const plans = await this.loadAllPlans();
      for (const plan of plans) {
        const reference = ExecutionMapper.toPlanReference(plan);
        map.set(reference.id, reference);
      }
    } catch {
      // Sin acceso al listado de planes no se enriquece la referencia.
    }
    return map;
  }

  async list(scope: ExecutionScope): Promise<ExecutionPlan[]> {
    let allReinspections: ReinspectionAPI[] = [];
    try {
      allReinspections = await this.loadReinspectionsPage();
    } catch {
      allReinspections = [];
    }

    if (scope.role === "operator") {
      const groups = await this.getValidated(
        "/operators/me/plans",
        operatorLinePlansSchema,
      );
      const uniquePlans = new Map<string, PlanReadAPI>();
      for (const group of groups) {
        for (const item of group.plans) {
          uniquePlans.set(String(item.plan.id_plan), item.plan);
        }
      }
      return Promise.all(
        [...uniquePlans.values()].map(async (plan) => {
          const planId = String(plan.id_plan);
          const [detail, interventions] = await Promise.all([
            this.loadPlanDetail(planId),
            this.loadPlanInterventions(planId),
          ]);
          return ExecutionMapper.toExecutionPlan(
            plan,
            detail,
            interventions,
            null,
            allReinspections,
            scope.userName ? [scope.userName] : [],
          );
        }),
      );
    }

    const plans = (await this.loadAllPlans()).filter((plan) =>
      EXECUTION_PLAN_STATUSES.has(plan.status),
    );
    const canReadAssignments = scope.role === "admin" || scope.role === "boss";
    return Promise.all(
      plans.map(async (plan) => {
        const planId = String(plan.id_plan);
        const [detail, interventions, assignments] = await Promise.all([
          this.loadPlanDetail(planId),
          this.loadPlanInterventions(planId),
          canReadAssignments
            ? this.loadPlanAssignments(planId)
            : Promise.resolve(null),
        ]);
        return ExecutionMapper.toExecutionPlan(
          plan,
          detail,
          interventions,
          assignments,
          allReinspections,
        );
      }),
    );
  }

  async completePlan(planId: string): Promise<ExecutionPlan> {
    const detail = await this.postValidated(
      `/plans/${planId}/complete`,
      {},
      planDetailSchema,
    );
    const [interventions, assignments] = await Promise.all([
      this.loadPlanInterventions(planId).catch(() => []),
      this.loadPlanAssignments(planId),
    ]);
    let reinspections: ReinspectionAPI[] = [];
    try {
      reinspections = await this.loadReinspectionsPage({ id_plan: planId });
    } catch {
      reinspections = [];
    }
    return ExecutionMapper.toExecutionPlan(
      detail,
      detail,
      interventions,
      assignments,
      reinspections,
    );
  }

  async recordIntervention(command: RecordInterventionCommand): Promise<void> {
    await this.postValidated(
      `/plans/${command.planId}/interventions`,
      {
        id_task: Number(command.taskId),
        result: resultToBackend(command.result),
        observations: command.notes,
      },
      interventionSchema,
    );
  }

  async listPlanInterventions(
    _scope: ExecutionScope,
    planId: string,
  ): Promise<ExecutionIntervention[]> {
    const [detail, interventions] = await Promise.all([
      this.loadPlanDetail(planId),
      this.loadPlanInterventions(planId),
    ]);
    const reference = ExecutionMapper.toPlanReference(detail);
    return interventions.map((item) =>
      ExecutionMapper.toIntervention(item, reference),
    );
  }

  async requestInterventionReinspection(
    command: RequestInterventionReinspectionCommand,
  ): Promise<ExecutionReinspection> {
    const payload: { reason: string; id_additional_technician?: number } = {
      reason: command.reason,
    };
    if (command.supportTechnicianId) {
      payload.id_additional_technician = Number(command.supportTechnicianId);
    }
    const reinspection = await this.postValidated(
      `/interventions/${command.interventionId}/reinspections`,
      payload,
      reinspectionSchema,
    );
    return ExecutionMapper.toReinspection(reinspection);
  }

  async listCompatReinspections(
    scope: ExecutionScope,
    filters: CompatReinspectionFilters,
  ): Promise<ExecutionReinspection[]> {
    const params: Record<string, string | undefined> = {};
    if (filters.status === "pendiente") params.status = "pending";
    else if (filters.status === "atendida") params.status = "attended";
    if (filters.planId) params.id_plan = filters.planId;

    const [items, references] = await Promise.all([
      this.loadReinspectionsPage(params),
      this.loadPlanReferenceMap(scope),
    ]);
    return items.map((item) =>
      ExecutionMapper.toReinspection(
        item,
        references.get(String(item.id_plan)),
      ),
    );
  }

  async getCompatReinspection(
    scope: ExecutionScope,
    reinspectionId: string,
  ): Promise<ExecutionReinspection> {
    const [item, references] = await Promise.all([
      this.getValidated(`/reinspections/${reinspectionId}`, reinspectionSchema),
      this.loadPlanReferenceMap(scope),
    ]);
    return ExecutionMapper.toReinspection(
      item,
      references.get(String(item.id_plan)),
    );
  }

  async resolveCompatReinspection(
    command: ResolveReinspectionCommand,
  ): Promise<ExecutionReinspection> {
    const data = await this.postValidated(
      `/reinspections/${command.reinspectionId}/resolve`,
      { manual_result: command.manualResult },
      reinspectionSchema,
    );
    return ExecutionMapper.toReinspection(data);
  }

  async getOperatorPlans(): Promise<OperatorLinePlans[]> {
    const groups = await this.getValidated(
      "/operators/me/plans",
      operatorLinePlansSchema,
    );
    return ExecutionMapper.toOperatorPlans(groups);
  }

  async getOperatorLines(): Promise<OperatorLine[]> {
    const lines = await this.getValidated(
      "/operators/me/lines",
      lineReadSchema.array(),
    );
    return ExecutionMapper.toOperatorLines(lines);
  }

  async getSupportTechnicians(
    _scope: ExecutionScope,
    planId: string,
  ): Promise<SupportTechnician[]> {
    const detail = await this.loadPlanDetail(planId);
    return ExecutionMapper.supportTechniciansFromDetail(detail);
  }
}
