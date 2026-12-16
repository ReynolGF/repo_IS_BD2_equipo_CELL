/**
 * Modelo de dominio del resumen agregado del panel: KPIs, actividad, ciclo de planes, planes prioritarios, alertas de equipos, intervenciones recientes y estado por línea.
 */

import type { EquipmentStatus, InterventionResult } from "#/shared/types/domain";
import type { BadgeTone } from "#/shared/types/ui";

/**
 * Punto de la serie de actividad de intervenciones (etiqueta de día y cantidad).
 */
export interface DashboardActivityPoint {
  label: string;
  value: number;
}

/**
 * Elemento del anillo de ciclo de planes (estado, cantidad y color).
 */
export interface DashboardPipelineItem {
  label: string;
  value: number;
  color: string;
}

/**
 * Plan prioritario mostrado en el panel (código, línea, estado, avance, tareas y creador).
 */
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

/**
 * Equipo en riesgo o detenido mostrado como alerta; `code` queda en `null` porque el backend no expone código de equipo.
 */
export interface DashboardEquipmentAlert {
  id: string;
  name: string;
  /** El backend no expone un código de equipo; queda en ``null``. */
  code: string | null;
  lineName: string;
  status: EquipmentStatus;
  updatedAt: string;
}

/**
 * Intervención reciente normalizada para el panel (operario, plan, tarea, resultado y fecha).
 */
export interface DashboardIntervention {
  id: string;
  operatorName: string;
  planCode: string;
  taskTitle: string;
  result: InterventionResult;
  createdAt: string;
}

/**
 * Resumen por línea: equipos, equipos en riesgo, planes activos y cumplimiento de intervenciones.
 */
export interface DashboardLineStatus {
  id: string;
  name: string;
  equipmentCount: number;
  atRisk: number;
  activePlans: number;
  /** Intervenciones cumplidas / intervenciones registradas (0 % si no hay). */
  compliance: number;
}

/**
 * Resumen agregado que consume el panel.
 *
 * `compliance` es el porcentaje de intervenciones con resultado `fulfilled` sobre las registradas; `totalTasks` es `null` para operarios; el resto de indicadores se derivan en `DashboardMapper`.
 */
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
