import { HttpClient } from "#/shared/http/httpClient";
import { resultToBackend } from "../../application/dto/ExecutionDto";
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
  type PlanReference,
} from "../mappers/ExecutionMapper";
import type {
  AssignmentAPI,
  InterventionAPI,
  LineReadAPI,
  OperatorLinePlansAPI,
  PageAPI,
  PlanDetailAPI,
  PlanReadAPI,
  ReinspectionAPI,
} from "../mappers/ExecutionAPI";

const httpClient = new HttpClient();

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
export class ExecutionService implements ExecutionRepository {
  private async getAllPages<T>(
    path: string,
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
      const { data } = await httpClient.get<PageAPI<T>>(
        `${path}?${query.toString()}`,
      );
      items.push(...data.items);
      if (data.items.length === 0) break;
      offset += data.items.length;
      if (offset >= data.total) break;
    }
    return items;
  }

  private async loadAllPlans(): Promise<PlanReadAPI[]> {
    return this.getAllPages<PlanReadAPI>("/plans");
  }

  private async loadPlanDetail(planId: string): Promise<PlanDetailAPI> {
    const { data } = await httpClient.get<PlanDetailAPI>(`/plans/${planId}`);
    return data;
  }

  private async loadPlanInterventions(
    planId: string,
  ): Promise<InterventionAPI[]> {
    const { data } = await httpClient.get<InterventionAPI[]>(
      `/plans/${planId}/interventions`,
    );
    return data;
  }

  private async loadPlanAssignments(planId: string): Promise<AssignmentAPI[]> {
    try {
      const { data } = await httpClient.get<AssignmentAPI[]>(
        `/plans/${planId}/assignments`,
      );
      return data;
    } catch {
      // Técnicos y operarios no pueden consultar asignaciones de un plan.
      return [];
    }
  }

  private async loadReinspectionsPage(
    params: Record<string, string | undefined> = {},
  ): Promise<ReinspectionAPI[]> {
    return this.getAllPages<ReinspectionAPI>("/reinspections", params);
  }

  private async loadPlanReferenceMap(
    scope: ExecutionScope,
  ): Promise<Map<string, PlanReference>> {
    const map = new Map<string, PlanReference>();
    if (scope.role === "operator") {
      const { data } = await httpClient.get<OperatorLinePlansAPI[]>(
        "/operators/me/plans",
      );
      for (const group of data) {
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
      const { data: groups } = await httpClient.get<OperatorLinePlansAPI[]>(
        "/operators/me/plans",
      );
      const uniquePlans = new Map<string, PlanReadAPI>();
      for (const group of groups) {
        for (const item of group.plans) {
          uniquePlans.set(String(item.plan.id_plan), item.plan);
        }
      }
      const plans = await Promise.all(
        [...uniquePlans.values()].map(async (plan) => {
          const [detail, interventions] = await Promise.all([
            this.loadPlanDetail(String(plan.id_plan)),
            this.loadPlanInterventions(String(plan.id_plan)),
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
      return plans;
    }

    const plans = (await this.loadAllPlans()).filter((plan) =>
      EXECUTION_PLAN_STATUSES.has(plan.status),
    );
    const canReadAssignments = scope.role === "admin" || scope.role === "boss";
    const result = await Promise.all(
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
    return result;
  }

  async completePlan(planId: string): Promise<ExecutionPlan> {
    const { data: detail } = await httpClient.post<PlanDetailAPI>(
      `/plans/${planId}/complete`,
      {},
    );
    const [interventions, assignments] = await Promise.all([
      this.loadPlanInterventions(planId).catch(() => []),
      this.loadPlanAssignments(planId),
    ]);
    let reinspections: ReinspectionAPI[] = [];
    try {
      reinspections = await this.loadReinspectionsPage({
        id_plan: planId,
      });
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
    await httpClient.post<InterventionAPI>(
      `/plans/${command.planId}/interventions`,
      {
        id_task: Number(command.taskId),
        result: resultToBackend(command.result),
        observations: command.notes,
      },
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
    const payload: {
      reason: string;
      id_additional_technician?: number;
    } = {
      reason: command.reason,
    };
    if (command.supportTechnicianId) {
      payload.id_additional_technician = Number(command.supportTechnicianId);
    }
    const { data } = await httpClient.post<ReinspectionAPI>(
      `/interventions/${command.interventionId}/reinspections`,
      payload,
    );
    return ExecutionMapper.toReinspection(data);
  }

  async listCompatReinspections(
    scope: ExecutionScope,
    filters: CompatReinspectionFilters,
  ): Promise<ExecutionReinspection[]> {
    if (filters.status === "cerrada") return [];
    const params: Record<string, string | undefined> = {};
    if (filters.status === "pendiente") params.status = "pending";
    if (filters.status === "atendida") params.status = "attended";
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
    const [{ data: item }, references] = await Promise.all([
      httpClient.get<ReinspectionAPI>(`/reinspections/${reinspectionId}`),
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
    const { data } = await httpClient.post<ReinspectionAPI>(
      `/reinspections/${command.reinspectionId}/resolve`,
      { manual_result: command.manualResult },
    );
    return ExecutionMapper.toReinspection(data);
  }

  async getOperatorPlans(): Promise<OperatorLinePlans[]> {
    const { data } = await httpClient.get<OperatorLinePlansAPI[]>(
      "/operators/me/plans",
    );
    return ExecutionMapper.toOperatorPlans(data);
  }

  async getOperatorLines(): Promise<OperatorLine[]> {
    const { data } = await httpClient.get<LineReadAPI[]>("/operators/me/lines");
    return ExecutionMapper.toOperatorLines(data);
  }

  async getSupportTechnicians(
    _scope: ExecutionScope,
    planId: string,
  ): Promise<SupportTechnician[]> {
    const detail = await this.loadPlanDetail(planId);
    return ExecutionMapper.supportTechniciansFromDetail(detail);
  }
}
