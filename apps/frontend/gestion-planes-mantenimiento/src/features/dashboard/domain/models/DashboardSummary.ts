import type { EquipmentStatus, InterventionResult } from "#/shared/types/domain";
import type { BadgeTone } from "#/shared/types/ui";

export interface DashboardActivityPoint {
  label: string;
  value: number;
}

export interface DashboardPipelineItem {
  label: string;
  value: number;
  color: string;
}

export interface DashboardPriorityPlan {
  id: string;
  code: string;
  lineName: string;
  statusLabel: string;
  statusTone: BadgeTone;
  progress: number;
  tasksCount: number;
  createdByName: string;
}

export interface DashboardEquipmentAlert {
  id: string;
  name: string;
  /** El backend no expone un código de equipo; queda en ``null``. */
  code: string | null;
  lineName: string;
  status: EquipmentStatus;
  updatedAt: string;
}

export interface DashboardIntervention {
  id: string;
  operatorName: string;
  planCode: string;
  taskTitle: string;
  result: InterventionResult;
  createdAt: string;
}

export interface DashboardLineStatus {
  id: string;
  name: string;
  equipmentCount: number;
  atRisk: number;
  activePlans: number;
  /** Intervenciones cumplidas / intervenciones registradas (0 % si no hay). */
  compliance: number;
}

export interface DashboardSummary {
  activePlans: number;
  pendingReview: number;
  inExecution: number;
  compliance: number;
  equipmentAtRisk: number;
  openReinspections: number;
  /** Total de tareas del catálogo visible; ``null`` para roles sin acceso (operario). */
  totalTasks: number | null;
  totalEquipment: number;
  activity: DashboardActivityPoint[];
  pipeline: DashboardPipelineItem[];
  priorityPlans: DashboardPriorityPlan[];
  equipmentAlerts: DashboardEquipmentAlert[];
  recentInterventions: DashboardIntervention[];
  lines: DashboardLineStatus[];
}
