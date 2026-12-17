/**
 * Tipos de las respuestas de la API usadas por ejecución: planes, asignaciones, intervenciones, reinspecciones y planes del operario.
 */

import type { Criticality, TaskType } from "#/shared/types/domain";

/** Contratos de la API FastAPI para ejecución, intervenciones y reinspecciones. */

export type BackendInterventionResult = "fulfilled" | "partial" | "unfulfilled";
/**
 * Estados de reinspección del backend (`pending`, `attended`).
 */
export type BackendReinspectionStatus = "pending" | "attended";
/**
 * Resultados manuales de reinspección del backend (`confirmed`, `corrected`, `discarded`).
 */
export type BackendManualResult = "confirmed" | "corrected" | "discarded";
/**
 * Estados de plan del backend.
 */
export type BackendPlanStatus =
  | "generated"
  | "validated"
  | "approved"
  | "rejected"
  | "in_execution"
  | "completed";

/**
 * Línea leída de la API (`id_line`, `name`, `production_process`).
 */
export interface LineReadAPI {
  id_line: number;
  name: string;
  production_process: string;
}

/**
 * Resumen de plan de la API.
 */
export interface PlanReadAPI {
  id_plan: number;
  creation_date: string;
  status: BackendPlanStatus;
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
 * Tarea de un plan según la API.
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

interface PlanValidationAPI {
  id_validation: number;
  validation_date: string;
  observations: string | null;
  id_technician: number;
  technician_name: string;
}

/**
 * Detalle de plan usado por ejecución (tareas y validaciones).
 */
export interface PlanDetailAPI extends PlanReadAPI {
  tasks: PlanTaskAPI[];
  validations: PlanValidationAPI[];
}

/**
 * Asignación de plan a operario.
 */
export interface AssignmentAPI {
  id_operator: number;
  operator_name: string;
  assignment_date: string;
  id_plan: number;
}

/**
 * Intervención registrada en un plan.
 */
export interface InterventionAPI {
  id_intervention: number;
  occurred_at: string;
  result: BackendInterventionResult;
  observations: string | null;
  id_plan: number;
  id_task: number;
  task_description: string;
  id_operator: number;
  operator_name: string;
}

/**
 * Reinspección devuelta por la API.
 */
export interface ReinspectionAPI {
  id_reinspection: number;
  request_date: string;
  reason: string;
  status: BackendReinspectionStatus;
  manual_result: BackendManualResult | null;
  resolution_date: string | null;
  id_intervention: number;
  id_plan: number;
  id_task: number;
  task_description: string;
  id_operator: number;
  operator_name: string;
  id_additional_technician: number | null;
  additional_technician_name: string | null;
  id_resolver_technician: number | null;
  resolver_technician_name: string | null;
}

interface OperatorPlanItemAPI {
  assignment_date: string;
  plan: PlanReadAPI;
}

/**
 * Planes del operario agrupados por línea (`GET /operators/me/plans`).
 */
export interface OperatorLinePlansAPI {
  line: LineReadAPI;
  plans: OperatorPlanItemAPI[];
}
