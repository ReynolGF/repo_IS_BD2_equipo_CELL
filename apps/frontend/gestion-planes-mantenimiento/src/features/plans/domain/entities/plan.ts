/**
 * Modelo de dominio del plan de mantenimiento, sus tareas, revisiones, validaciones y operarios asignados.
 */

import type {
  Criticality,
  InterventionResult,
  PlanStatus,
  TaskType,
} from "#/shared/types/domain";

interface PlanParameters {
  /** Porcentaje real de tareas preventivas. */
  preventiveShare: number;
  /** Porcentaje real de tareas correctivas. */
  correctiveShare: number;
  /** Porcentaje real de tareas predictivas. */
  predictiveShare: number;
  /**
   * Porcentaje de cobertura calculado como sistemas solicitados / tareas totales.
   * El backend guarda el número de sistemas en ``system_coverage``, no un porcentaje.
   */
  systemCoverage: number;
  /** Cantidad total de tareas del plan. */
  totalTasks: number;
}

/**
 * Tarea incluida en un plan con su estado de ejecución y resultado de la última intervención.
 *
 * `assigneeId`/`assigneeName` solo se rellenan cuando el plan tiene exactamente un operario asignado.
 */
export interface PlanTask {
  taskId: string;
  /** El backend no guarda título: se usa la descripción de la tarea. */
  title: string;
  equipmentId: string;
  equipmentName: string;
  type: TaskType;
  criticality: Criticality;
  /** Solo se asigna cuando el plan tiene exactamente un operario responsable. */
  assigneeId: string | null;
  assigneeName: string | null;
  completed: boolean;
  result: InterventionResult | null;
  completedAt: string | null;
}

/**
 * Revisión del jefe de planta (`aprobar`/`rechazar`) con revisor, observaciones y fecha.
 */
export interface PlanReview {
  id: string;
  decision: "aprobar" | "rechazar";
  reviewerName: string;
  observations: string;
  createdAt: string;
}

/**
 * Operario asignado al plan con fecha de asignación.
 */
export interface PlanAssignedOperator {
  id: string;
  name: string;
  assignedAt: string;
}

/**
 * Validación técnica del plan con técnico, observaciones y fecha.
 */
export interface PlanValidation {
  id: string;
  technicianName: string;
  observations: string;
  createdAt: string;
}

/**
 * Plan de mantenimiento de dominio.
 *
 * `status` añade el estado derivado `asignado` cuando el plan está `approved` y tiene operarios asignados. `parameters.systemCoverage` es un porcentaje calculado (`system_coverage / total_task_count`), aunque el backend guarde el número de sistemas. `progress` es el porcentaje de tareas con al menos una intervención.
 */
export interface Plan {
  id: string;
  /** Código visible derivado del identificador real y del año de creación. */
  code: string;
  lineId: string;
  lineName: string;
  createdAt: string;
  createdByName: string;
  status: PlanStatus;
  criticality: Criticality;
  parameters: PlanParameters;
  /** Porcentaje de tareas con al menos una intervención. */
  progress: number;
  tasks: PlanTask[];
  reviews: PlanReview[];
  assignedOperators: PlanAssignedOperator[];
  validations: PlanValidation[];
}
