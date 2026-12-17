/**
 * Interfaces de las respuestas de la API de planes, revisiones, validaciones, intervenciones y asignaciones.
 */

import type { Criticality, TaskType } from "#/shared/types/domain";

/**
 * Estados de plan que devuelve la API.
 */
export type PlanStatusAPI =
  | "generated"
  | "validated"
  | "approved"
  | "rejected"
  | "in_execution"
  | "completed";

/**
 * Tarea dentro del detalle de un plan.
 */
export interface PlanTaskAPI {
  id_task: number;
  description: string;
  type: TaskType;
  criticality_level: Criticality;
  id_equipment: number;
  equipment_name: string;
  id_creator_technician: number;
  creator_name: string;
}

/**
 * Resumen de plan devuelto por `GET /plans`.
 */
export interface PlanSummaryAPI {
  id_plan: number;
  creation_date: string;
  status: PlanStatusAPI;
  criticality_level: Criticality;
  preventive_percentage: number;
  corrective_percentage: number;
  predictive_percentage: number;
  system_coverage: number;
  total_task_count: number;
  id_line: number;
  line_name: string;
  id_creator_technician: number;
  creator_name: string;
  id_origin_revision: number | null;
  /** El plan tiene al menos una asignación a operario (estado visual «asignado»). */
  is_assigned?: boolean;
}

/**
 * Revisión del jefe devuelta en el detalle del plan.
 */
export interface PlanRevisionAPI {
  id_revision: number;
  revision_date: string;
  observations: string | null;
  decision: "approve" | "request_new_plan";
  new_generation_criteria: string | null;
  id_manager: number;
  manager_name: string;
}

/**
 * Validación técnica devuelta en el detalle del plan.
 */
export interface PlanValidationAPI {
  id_validation: number;
  validation_date: string;
  observations: string | null;
  id_technician: number;
  technician_name: string;
}

/**
 * Detalle completo del plan (incluye tareas, conteos reales, validaciones y revisiones).
 */
export interface PlanDetailAPI extends PlanSummaryAPI {
  tasks: PlanTaskAPI[];
  actual_type_counts: Record<string, number>;
  actual_equipment_count: number;
  validations: PlanValidationAPI[];
  revisions: PlanRevisionAPI[];
}

/**
 * Intervención de un plan.
 */
export interface PlanInterventionAPI {
  id_intervention: number;
  occurred_at: string;
  result: "fulfilled" | "partial" | "unfulfilled";
  observations: string | null;
  id_plan: number;
  id_task: number;
  task_description: string;
  id_operator: number;
  operator_name: string;
}

/**
 * Asignación de plan a operario.
 */
export interface PlanAssignmentAPI {
  id_operator: number;
  operator_name: string;
  assignment_date: string;
  id_plan: number;
}
