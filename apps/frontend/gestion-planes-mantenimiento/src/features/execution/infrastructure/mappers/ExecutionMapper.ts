import type { Criticality, TaskType } from "#/shared/types/domain";
import {
  MANUAL_RESULT_LABELS,
  resultFromBackend,
} from "../../application/dto/ExecutionDto";
import type {
  ExecutionIntervention,
  ExecutionPlan,
  ExecutionReinspection,
  ExecutionStatus,
  ExecutionTask,
  OperatorLine,
  OperatorLinePlans,
  SupportTechnician,
} from "../../domain/entities/executionPlan";
import type {
  AssignmentAPI,
  InterventionAPI,
  LineReadAPI,
  OperatorLinePlansAPI,
  PlanDetailAPI,
  PlanReadAPI,
  PlanTaskAPI,
  ReinspectionAPI,
} from "./ExecutionAPI";

export interface PlanReference {
  id: string;
  code: string;
  lineId: string;
  lineName: string;
}

function makePlanCode(idPlan: number, creationDate: string): string {
  const date = new Date(creationDate);
  const year = date.getFullYear();
  if (!Number.isFinite(year)) return `PM-${idPlan}`;
  return `PM-${year}-${String(idPlan).padStart(3, "0")}`;
}

function toExecutionStatus(status: string): ExecutionStatus {
  if (status === "completed") return "completado";
  if (status === "in_execution") return "en-ejecucion";
  return "asignado";
}

function latestInterventions(
  interventions: InterventionAPI[],
): Map<number, InterventionAPI> {
  const latest = new Map<number, InterventionAPI>();
  for (const intervention of interventions) {
    const current = latest.get(intervention.id_task);
    if (
      !current ||
      new Date(intervention.occurred_at).getTime() >
        new Date(current.occurred_at).getTime()
    ) {
      latest.set(intervention.id_task, intervention);
    }
  }
  return latest;
}

export class ExecutionMapper {
  static toPlanReference(plan: PlanReadAPI): PlanReference {
    return {
      id: String(plan.id_plan),
      code: makePlanCode(plan.id_plan, plan.creation_date),
      lineId: String(plan.id_line),
      lineName: plan.line_name,
    };
  }

  static toExecutionPlan(
    plan: PlanReadAPI,
    detailed: PlanDetailAPI,
    interventions: InterventionAPI[],
    assignments: AssignmentAPI[] | null,
    reinspections: ReinspectionAPI[],
    operatorsFallback: string[] = [],
  ): ExecutionPlan {
    const reference = ExecutionMapper.toPlanReference(plan);
    const assignedOperators = [
      ...new Map(
        (assignments ?? []).map((item) => [
          String(item.id_operator),
          { id: String(item.id_operator), name: item.operator_name },
        ]),
      ).values(),
    ];
    const soleAssignee =
      assignedOperators.length === 1 ? assignedOperators[0] : null;
    const byTask = latestInterventions(interventions);

    const tasks: ExecutionTask[] = detailed.tasks.map(
      (task: PlanTaskAPI): ExecutionTask => {
        const intervention = byTask.get(task.id_task);
        return {
          id: String(task.id_task),
          title: task.description,
          equipmentName: task.equipment_name,
          type: task.type as TaskType,
          criticality: task.criticality_level as Criticality,
          completed: Boolean(intervention),
          ...(soleAssignee
            ? {
                assigneeId: soleAssignee.id,
                assigneeName: soleAssignee.name,
              }
            : {}),
          ...(intervention
            ? {
                result: resultFromBackend(intervention.result),
                notes: intervention.observations ?? "",
                completedAt: new Date(intervention.occurred_at),
              }
            : {}),
        };
      },
    );

    const completed = tasks.filter((task) => task.completed).length;
    const progress =
      tasks.length === 0 ? 0 : Math.round((completed / tasks.length) * 100);

    const operatorNames =
      assignedOperators.length > 0
        ? assignedOperators.map((operator) => operator.name)
        : [
            ...new Set(
              interventions
                .map((intervention) => intervention.operator_name)
                .filter(Boolean),
            ),
          ];
    const operators =
      operatorNames.length > 0 ? operatorNames : operatorsFallback;

    return {
      id: reference.id,
      code: reference.code,
      lineName: reference.lineName,
      status: toExecutionStatus(plan.status),
      progress,
      tasks,
      operators: [...new Set(operators)],
      reinspections: reinspections
        .filter((item) => String(item.id_plan) === reference.id)
        .map((item) => ExecutionMapper.toReinspection(item, reference)),
    };
  }

  static toReinspection(
    api: ReinspectionAPI,
    planRef?: PlanReference,
  ): ExecutionReinspection {
    const manualResult = api.manual_result ?? undefined;
    return {
      id: String(api.id_reinspection),
      planId: String(api.id_plan),
      planCode: planRef?.code ?? `Plan #${api.id_plan}`,
      ...(planRef
        ? { lineId: planRef.lineId, lineName: planRef.lineName }
        : {}),
      taskId: String(api.id_task),
      taskTitle: api.task_description,
      operatorId: String(api.id_operator),
      operatorName: api.operator_name,
      reason: api.reason,
      status: api.status === "attended" ? "atendida" : "pendiente",
      ...(manualResult
        ? {
            manualResult,
            result: MANUAL_RESULT_LABELS[manualResult],
          }
        : {}),
      ...(api.additional_technician_name
        ? { supportTechnicianName: api.additional_technician_name }
        : {}),
      ...(api.resolver_technician_name
        ? { resolverTechnicianName: api.resolver_technician_name }
        : {}),
      createdAt: new Date(api.request_date),
      ...(api.resolution_date
        ? { closedAt: new Date(api.resolution_date) }
        : {}),
    };
  }

  static toIntervention(
    api: InterventionAPI,
    planRef?: PlanReference,
  ): ExecutionIntervention {
    return {
      id: String(api.id_intervention),
      planId: String(api.id_plan),
      planCode: planRef?.code ?? `Plan #${api.id_plan}`,
      taskId: String(api.id_task),
      taskTitle: api.task_description,
      operatorId: String(api.id_operator),
      operatorName: api.operator_name,
      lineId: planRef?.lineId ?? "",
      lineName: planRef?.lineName ?? "Línea",
      result: resultFromBackend(api.result),
      notes: api.observations ?? "",
      createdAt: new Date(api.occurred_at),
    };
  }

  static toOperatorPlans(api: OperatorLinePlansAPI[]): OperatorLinePlans[] {
    return api.map((item) => ({
      line: {
        id: String(item.line.id_line),
        name: item.line.name,
        process: item.line.production_process,
      },
      plans: item.plans.map((entry) => {
        const reference = ExecutionMapper.toPlanReference(entry.plan);
        return {
          assignmentDate: entry.assignment_date,
          plan: {
            id: reference.id,
            code: reference.code,
            lineId: reference.lineId,
            lineName: reference.lineName,
            status: toExecutionStatus(entry.plan.status),
            createdAt: new Date(entry.plan.creation_date),
          },
        };
      }),
    }));
  }

  static toOperatorLines(lines: LineReadAPI[]): OperatorLine[] {
    return lines.map((line) => ({
      id: String(line.id_line),
      name: line.name,
      process: line.production_process,
    }));
  }

  static supportTechniciansFromDetail(
    detail: PlanDetailAPI,
  ): SupportTechnician[] {
    const found = new Map<string, SupportTechnician>();
    for (const task of detail.tasks) {
      const id = String(task.id_creator_technician);
      found.set(id, { id, name: task.creator_name });
    }
    for (const validation of detail.validations) {
      const id = String(validation.id_technician);
      found.set(id, { id, name: validation.technician_name });
    }
    return [...found.values()].sort((a, b) =>
      a.name.localeCompare(b.name, "es"),
    );
  }
}
