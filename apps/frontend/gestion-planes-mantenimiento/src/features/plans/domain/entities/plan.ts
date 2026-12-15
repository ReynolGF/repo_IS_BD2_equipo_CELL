import type {
  Criticality,
  InterventionResult,
  TaskType,
} from "#/shared/types/domain";

/** Estados de plan que consume la interfaz. */
export type PlanStatus =
  | "borrador"
  | "pendiente-revision"
  | "rechazado"
  | "aprobado"
  | "asignado"
  | "en-ejecucion"
  | "completado";

export const PLAN_STATUS_TONES: Record<
  PlanStatus,
  "neutral" | "info" | "success" | "warning" | "danger" | "primary" | "accent"
> = {
  borrador: "neutral",
  "pendiente-revision": "warning",
  rechazado: "danger",
  aprobado: "success",
  asignado: "info",
  "en-ejecucion": "primary",
  completado: "success",
};

export const PLAN_STATUS_LABELS: Record<PlanStatus, string> = {
  borrador: "Borrador",
  "pendiente-revision": "Pendiente de revisión",
  rechazado: "Rechazado",
  aprobado: "Aprobado",
  asignado: "Asignado",
  "en-ejecucion": "En ejecución",
  completado: "Completado",
};

export interface PlanParameters {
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

export interface PlanReview {
  id: string;
  decision: "aprobar" | "rechazar";
  reviewerName: string;
  observations: string;
  createdAt: string;
}

export interface PlanAssignedOperator {
  id: string;
  name: string;
  assignedAt: string;
}

export interface PlanValidation {
  id: string;
  technicianName: string;
  observations: string;
  createdAt: string;
}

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
