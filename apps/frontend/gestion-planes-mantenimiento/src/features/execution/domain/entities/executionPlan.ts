import type { Criticality, InterventionResult, TaskType } from "#/shared/types/domain";

export type ExecutionStatus = "asignado" | "en-ejecucion" | "completado";

export interface ExecutionTask {
  id: string;
  title: string;
  equipmentName: string;
  type: TaskType;
  criticality: Criticality;
  completed: boolean;
  assigneeId?: string;
  assigneeName?: string;
  result?: InterventionResult;
  notes?: string;
  completedAt?: Date;
}

export type CompatManualResult = "confirmed" | "corrected" | "discarded";

export const MANUAL_RESULT_LABELS: Record<CompatManualResult, string> = {
  confirmed: "Confirmado (conforme)",
  corrected: "Corregido",
  discarded: "Descartado",
};

export interface ExecutionReinspection {
  id: string;
  planId?: string;
  planCode?: string;
  taskId?: string;
  taskTitle?: string;
  operatorId?: string;
  operatorName?: string;
  lineId?: string;
  lineName?: string;
  reason: string;
  status: "pendiente" | "atendida" | "cerrada";
  result?: string;
  manualResult?: CompatManualResult;
  supportTechnicianName?: string;
  resolverTechnicianName?: string;
  createdAt: Date;
  closedAt?: Date;
}

export interface ExecutionIntervention {
  id: string;
  planId: string;
  planCode: string;
  taskId: string;
  taskTitle: string;
  operatorId: string;
  operatorName: string;
  lineId: string;
  lineName: string;
  result: InterventionResult;
  notes: string;
  createdAt: Date;
}

export interface ExecutionPlan {
  id: string;
  code: string;
  lineName: string;
  status: ExecutionStatus;
  progress: number;
  tasks: ExecutionTask[];
  operators: string[];
  reinspections: ExecutionReinspection[];
}

export interface OperatorLine {
  id: string;
  name: string;
  process: string;
}

interface OperatorPlanSummary {
  id: string;
  code: string;
  lineId: string;
  lineName: string;
  status: ExecutionStatus;
  createdAt: Date;
}

export interface OperatorLinePlans {
  line: OperatorLine;
  plans: Array<{
    assignmentDate: string;
    plan: OperatorPlanSummary;
  }>;
}

export interface CompatReinspectionFilters {
  status?: "pendiente" | "atendida" | "cerrada";
  planId?: string;
}

export interface SupportTechnician {
  id: string;
  name: string;
}
