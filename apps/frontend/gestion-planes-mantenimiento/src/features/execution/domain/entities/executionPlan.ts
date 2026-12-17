/**
 * Modelos de dominio de la ejecución: planes en ejecución, tareas, intervenciones, reinspecciones, planes del operario y técnicos de apoyo.
 */

import type { Criticality, InterventionResult, TaskType } from "#/shared/types/domain";

/**
 * Estados de plan que maneja la vista de ejecución (`asignado`, `en-ejecucion`, `completado`).
 */
export type ExecutionStatus = "asignado" | "en-ejecucion" | "completado";

/**
 * Tarea dentro de un plan en ejecución con su último resultado, notas y responsable si hay un único operario.
 */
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

/**
 * Resultado manual de una reinspección (`confirmed`, `corrected`, `discarded`).
 */
export type CompatManualResult = "confirmed" | "corrected" | "discarded";

/**
 * Etiquetas en español de los resultados manuales de reinspección.
 */
export const MANUAL_RESULT_LABELS: Record<CompatManualResult, string> = {
  confirmed: "Confirmado (conforme)",
  corrected: "Corregido",
  discarded: "Descartado",
};

/**
 * Reinspección de dominio.
 *
 * `status` refleja los dos estados del backend: `pendiente` (`pending`) y `atendida`
 * (`attended`). Al atenderse se guarda el resultado manual y la fecha de resolución.
 */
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
  /**
   * Estado de la reinspección según el backend (`pending` → `pendiente`, `attended` →
   * `atendida`). El backend no tiene un estado `cerrada`: al resolverla queda atendida.
   */
  status: "pendiente" | "atendida";
  result?: string;
  manualResult?: CompatManualResult;
  supportTechnicianName?: string;
  resolverTechnicianName?: string;
  createdAt: Date;
  closedAt?: Date;
}

/**
 * Intervención registrada con plan, tarea, operario, resultado, notas y fecha.
 */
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

/**
 * Plan en ejecución con avance, tareas, nombres de operarios y reinspecciones.
 */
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

/**
 * Línea del operario (`id`, `name`, `process`).
 */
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

/**
 * Agrupación por línea de los planes asignados al operario con su fecha de asignación.
 */
export interface OperatorLinePlans {
  line: OperatorLine;
  plans: Array<{
    assignmentDate: string;
    plan: OperatorPlanSummary;
  }>;
}

/**
 * Filtros de la bandeja de reinspecciones (`status`, `planId`).
 */
export interface CompatReinspectionFilters {
  status?: "pendiente" | "atendida";
  planId?: string;
}

/**
 * Técnico candidato a apoyo (`id`, `name`).
 */
export interface SupportTechnician {
  id: string;
  name: string;
}
