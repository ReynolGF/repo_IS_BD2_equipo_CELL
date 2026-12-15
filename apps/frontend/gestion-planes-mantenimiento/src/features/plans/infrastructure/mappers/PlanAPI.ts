import type { Criticality, TaskType } from "#/shared/types/domain";

export type PlanStatusAPI =
  | "generated"
  | "validated"
  | "approved"
  | "rejected"
  | "in_execution"
  | "completed";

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
}

export interface PlanRevisionAPI {
  id_revision: number;
  revision_date: string;
  observations: string | null;
  decision: "approve" | "request_new_plan";
  new_generation_criteria: string | null;
  id_manager: number;
  manager_name: string;
}

export interface PlanValidationAPI {
  id_validation: number;
  validation_date: string;
  observations: string | null;
  id_technician: number;
  technician_name: string;
}

export interface PlanDetailAPI extends PlanSummaryAPI {
  tasks: PlanTaskAPI[];
  actual_type_counts: Record<string, number>;
  actual_equipment_count: number;
  validations: PlanValidationAPI[];
  revisions: PlanRevisionAPI[];
}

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

export interface PlanAssignmentAPI {
  id_operator: number;
  operator_name: string;
  assignment_date: string;
  id_plan: number;
}
