/**
 * Mapper del detalle de plan de la API al modelo `Plan`, combinando intervenciones y asignaciones para derivar avance, estado `asignado` y responsables.
 */

import { INTERVENTION_RESULT_FROM_API } from "#/shared/domain/interventionResults";
import type { PlanStatus } from "#/shared/types/domain";
import { formatPlanCode } from "#/shared/utils/formatPlanCode";
import type {
  Plan,
  PlanAssignedOperator,
  PlanReview,
  PlanTask,
  PlanValidation,
} from "../../domain/entities/plan";
import type {
  PlanAssignmentAPI,
  PlanDetailAPI,
  PlanInterventionAPI,
  PlanRevisionAPI,
  PlanStatusAPI,
  PlanTaskAPI,
  PlanValidationAPI,
} from "./PlanAPI";

const statusMap: Record<PlanStatusAPI, PlanStatus> = {
  generated: "borrador",
  validated: "pendiente-revision",
  approved: "aprobado",
  rejected: "rechazado",
  in_execution: "en-ejecucion",
  completed: "completado",
};

function latestInterventions(
  interventions: PlanInterventionAPI[],
): Map<number, PlanInterventionAPI> {
  const latest = new Map<number, PlanInterventionAPI>();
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

function toTask(
  api: PlanTaskAPI,
  intervention: PlanInterventionAPI | undefined,
  assignee: PlanAssignedOperator | null,
): PlanTask {
  return {
    taskId: String(api.id_task),
    title: api.description,
    equipmentId: String(api.id_equipment),
    equipmentName: api.equipment_name,
    type: api.type,
    criticality: api.criticality_level,
    assigneeId: assignee?.id ?? null,
    assigneeName: assignee?.name ?? null,
    completed: Boolean(intervention),
    result: intervention
      ? INTERVENTION_RESULT_FROM_API[intervention.result]
      : null,
    completedAt: intervention?.occurred_at ?? null,
  };
}

function toReview(api: PlanRevisionAPI): PlanReview {
  return {
    id: String(api.id_revision),
    decision: api.decision === "approve" ? "aprobar" : "rechazar",
    reviewerName: api.manager_name,
    observations: api.observations ?? "",
    createdAt: api.revision_date,
  };
}

function toValidation(api: PlanValidationAPI): PlanValidation {
  return {
    id: String(api.id_validation),
    technicianName: api.technician_name,
    observations: api.observations ?? "",
    createdAt: api.validation_date,
  };
}

function toAssignedOperator(api: PlanAssignmentAPI): PlanAssignedOperator {
  return {
    id: String(api.id_operator),
    name: api.operator_name,
    assignedAt: api.assignment_date,
  };
}

/**
 * Mapper de planes.
 *
 * `toDomain(plan, interventions, assignments)`:
 * - Traduce estados (`generated`→`borrador`, `validated`→`pendiente-revision`, etc.) y deriva `asignado` si el plan está `approved` y el backend indica `is_assigned` o hay asignaciones visibles.
 * - Calcula `progress` y marca cada tarea con la intervención más reciente por `id_task`.
 * - Calcula `parameters.systemCoverage` como porcentaje redondeado de sistemas sobre tareas.
 * - Ordena revisiones y validaciones de más reciente a más antigua.
 * - Si `assignments` es `null` (técnico sin permiso) no inventa operarios asignados, pero sí usa `is_assigned` para el estado visual.
 */
export class PlanMapper {
  static toDomain(
    plan: PlanDetailAPI,
    interventions: PlanInterventionAPI[],
    assignments: PlanAssignmentAPI[] | null,
  ): Plan {
    const assignedOperators = (assignments ?? []).map(toAssignedOperator);
    const soleAssignee =
      assignedOperators.length === 1 ? assignedOperators[0] : null;
    const byTask = latestInterventions(interventions);
    const tasks = plan.tasks.map((task) =>
      toTask(task, byTask.get(task.id_task), soleAssignee),
    );
    const completed = tasks.filter((task) => task.completed).length;
    const progress =
      tasks.length === 0 ? 0 : Math.round((completed / tasks.length) * 100);
    const requestedCoverage = Math.round(
      (plan.system_coverage / Math.max(plan.total_task_count, 1)) * 100,
    );

    return {
      id: String(plan.id_plan),
      code: formatPlanCode(plan.id_plan, plan.creation_date),
      lineId: String(plan.id_line),
      lineName: plan.line_name,
      createdAt: plan.creation_date,
      createdByName: plan.creator_name,
      status:
        plan.status === "approved" &&
        (Boolean(plan.is_assigned) || assignedOperators.length > 0)
          ? "asignado"
          : statusMap[plan.status],
      criticality: plan.criticality_level,
      parameters: {
        preventiveShare: plan.preventive_percentage,
        correctiveShare: plan.corrective_percentage,
        predictiveShare: plan.predictive_percentage,
        systemCoverage: requestedCoverage,
        totalTasks: plan.total_task_count,
      },
      progress,
      tasks,
      reviews: [...plan.revisions]
        .sort(
          (a, b) =>
            new Date(b.revision_date).getTime() -
            new Date(a.revision_date).getTime(),
        )
        .map(toReview),
      validations: [...plan.validations]
        .sort(
          (a, b) =>
            new Date(b.validation_date).getTime() -
            new Date(a.validation_date).getTime(),
        )
        .map(toValidation),
      assignedOperators,
    };
  }
}
