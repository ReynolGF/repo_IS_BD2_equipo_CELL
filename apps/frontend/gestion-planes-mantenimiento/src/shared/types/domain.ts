/**
 * Vocabulario de dominio compartido por varias features.
 * No representa el contrato del backend: son los valores estables que consume la UI.
 */

const TASK_TYPES = ["preventive", "corrective", "predictive"] as const;
export type TaskType = (typeof TASK_TYPES)[number];

const CRITICALITIES = ["low", "medium", "high"] as const;
export type Criticality = (typeof CRITICALITIES)[number];

const EQUIPMENT_STATUSES = ["operative", "in-risk", "stoped"] as const;
export type EquipmentStatus = (typeof EQUIPMENT_STATUSES)[number];

const SENSOR_METRICS = ["temperature", "vibration", "pressure"] as const;
export type SensorMetric = (typeof SENSOR_METRICS)[number];

const INTERVENTION_RESULTS = [
  "conforme",
  "con-observaciones",
  "no-ejecutada",
] as const;
export type InterventionResult = (typeof INTERVENTION_RESULTS)[number];

/** Estados de plan que consume la interfaz. */
export type PlanStatus =
  | "borrador"
  | "pendiente-revision"
  | "rechazado"
  | "aprobado"
  | "asignado"
  | "en-ejecucion"
  | "completado";

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  preventive: "Preventivo",
  corrective: "Correctivo",
  predictive: "Predictivo",
};

export const CRITICALITY_LABELS: Record<Criticality, string> = {
  low: "Baja",
  medium: "Media",
  high: "Alta",
};

export const EQUIPMENT_STATUS_LABELS: Record<EquipmentStatus, string> = {
  operative: "Operativo",
  "in-risk": "En riesgo",
  stoped: "Detenido",
};

export const SENSOR_METRIC_LABELS: Record<SensorMetric, string> = {
  temperature: "Temperatura",
  vibration: "Vibración",
  pressure: "Presión",
};

export const INTERVENTION_RESULT_LABELS: Record<InterventionResult, string> = {
  conforme: "Conforme",
  "con-observaciones": "Con observaciones",
  "no-ejecutada": "No ejecutada",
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
