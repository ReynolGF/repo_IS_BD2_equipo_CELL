import type { BadgeTone } from "#/shared/components/Badge";
import type {
  EquipmentStatus,
  InterventionResult,
} from "#/shared/types/domain";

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
  /** ``null`` cuando la línea aún no tiene intervenciones registradas. */
  compliance: number | null;
}

export interface DashboardSummary {
  activePlans: number;
  pendingReview: number;
  inExecution: number;
  compliance: number;
  equipmentAtRisk: number;
  openReinspections: number;
  /** Solo el técnico puede listar tareas; para los demás roles queda en ``null``. */
  totalTasks: number | null;
  totalEquipment: number;
  activity: DashboardActivityPoint[];
  pipeline: DashboardPipelineItem[];
  priorityPlans: DashboardPriorityPlan[];
  equipmentAlerts: DashboardEquipmentAlert[];
  recentInterventions: DashboardIntervention[];
  lines: DashboardLineStatus[];
}
