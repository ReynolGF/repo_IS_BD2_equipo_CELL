/**
 * Tipos de dominio compartidos por varias features.
 * No representan el contrato definitivo del backend: son vocabulario estable del frontend.
 */

export const TASK_TYPES = ["preventive", "corrective", "predictive"] as const;
export type TaskType = (typeof TASK_TYPES)[number];

export const CRITICALITIES = ["low", "medium", "high"] as const;
export type Criticality = (typeof CRITICALITIES)[number];

export const EQUIPMENT_STATUSES = ["operative", "in-risk", "stoped"] as const;
export type EquipmentStatus = (typeof EQUIPMENT_STATUSES)[number];

export const SENSOR_METRICS = ["temperature", "vibration", "preasure"] as const;
export type SensorMetric = (typeof SENSOR_METRICS)[number];

export const INTERVENTION_RESULTS = [
  "conforme",
  "con-observaciones",
  "no-ejecutada",
] as const;
export type InterventionResult = (typeof INTERVENTION_RESULTS)[number];

export const ROLE_LABELS = {
  admin: "Administrador",
  boss: "Jefe de planta",
  technician: "Técnico",
  operator: "Operario",
} as const;

export type Role = keyof typeof ROLE_LABELS;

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
  preasure: "Presión",
};

export const INTERVENTION_RESULT_LABELS: Record<InterventionResult, string> = {
  conforme: "Conforme",
  "con-observaciones": "Con observaciones",
  "no-ejecutada": "No ejecutada",
};
