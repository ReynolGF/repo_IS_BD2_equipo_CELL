/** Contratos de la API FastAPI para ejecución, intervenciones y reinspecciones. */

export interface PageAPI<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

export type BackendInterventionResult = "fulfilled" | "partial" | "unfulfilled";
export type BackendReinspectionStatus = "pending" | "attended";
export type BackendManualResult = "confirmed" | "corrected" | "discarded";

export interface LineReadAPI {
  id_line: number;
  name: string;
  production_process: string;
}

export interface PlanReadAPI {
  id_plan: number;
  creation_date: string;
  status: string;
  criticality_level: string;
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
}

export interface PlanTaskAPI {
  id_task: number;
  description: string;
  type: string;
  criticality_level: string;
  id_equipment: number;
  equipment_name: string;
  id_creator_technician: number;
  creator_name: string;
}

export interface PlanValidationAPI {
  id_validation: number;
  validation_date: string;
  observations: string | null;
  id_technician: number;
  technician_name: string;
}

export interface PlanDetailAPI extends PlanReadAPI {
  tasks: PlanTaskAPI[];
  validations: PlanValidationAPI[];
}

export interface AssignmentAPI {
  id_operator: number;
  operator_name: string;
  assignment_date: string;
  id_plan: number;
}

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

export interface OperatorPlanItemAPI {
  assignment_date: string;
  plan: PlanReadAPI;
}

export interface OperatorLinePlansAPI {
  line: LineReadAPI;
  plans: OperatorPlanItemAPI[];
}
