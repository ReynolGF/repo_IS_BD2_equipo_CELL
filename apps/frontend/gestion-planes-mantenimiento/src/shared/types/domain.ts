/**
 * Vocabulario de dominio compartido por varias features.
 * No representa el contrato del backend: son los valores estables que consume la UI.
 */

const TASK_TYPES = ["preventive", "corrective", "predictive"] as const;
/**
 * Tipo de mantenimiento de una tarea (`preventive`, `corrective`, `predictive`).
 */
export type TaskType = (typeof TASK_TYPES)[number];

const CRITICALITIES = ["low", "medium", "high"] as const;
/**
 * Nivel de criticidad (`low`, `medium`, `high`).
 */
export type Criticality = (typeof CRITICALITIES)[number];

const EQUIPMENT_STATUSES = ["operative", "in-risk", "stoped"] as const;
/**
 * Estado operativo traducido a vocabulario de UI (`operative`, `in-risk`, `stoped`). Agrupa `under_maintenance` y `faulty` del backend como `in-risk`.
 */
export type EquipmentStatus = (typeof EQUIPMENT_STATUSES)[number];

const SENSOR_METRICS = ["temperature", "vibration", "pressure"] as const;
/**
 * Magnitud medida por los sensores (`temperature`, `vibration`, `pressure`).
 */
export type SensorMetric = (typeof SENSOR_METRICS)[number];

const INTERVENTION_RESULTS = [
  "conforme",
  "con-observaciones",
  "no-ejecutada",
] as const;
/**
 * Resultado de una intervención en vocabulario de UI (`conforme`, `con-observaciones`, `no-ejecutada`).
 */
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

/**
 * Etiquetas en español de los tipos de tarea.
 */
export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  preventive: "Preventivo",
  corrective: "Correctivo",
  predictive: "Predictivo",
};

/**
 * Etiquetas en español de los niveles de criticidad.
 */
export const CRITICALITY_LABELS: Record<Criticality, string> = {
  low: "Baja",
  medium: "Media",
  high: "Alta",
};

/**
 * Etiquetas en español de los estados operativos de UI.
 */
export const EQUIPMENT_STATUS_LABELS: Record<EquipmentStatus, string> = {
  operative: "Operativo",
  "in-risk": "En riesgo",
  stoped: "Detenido",
};

/**
 * Etiquetas en español de las magnitudes de sensores.
 */
export const SENSOR_METRIC_LABELS: Record<SensorMetric, string> = {
  temperature: "Temperatura",
  vibration: "Vibración",
  pressure: "Presión",
};

/**
 * Etiquetas en español de los resultados de intervención.
 */
export const INTERVENTION_RESULT_LABELS: Record<InterventionResult, string> = {
  conforme: "Conforme",
  "con-observaciones": "Con observaciones",
  "no-ejecutada": "No ejecutada",
};

/**
 * Etiquetas en español de los estados de plan de la UI.
 */
export const PLAN_STATUS_LABELS: Record<PlanStatus, string> = {
  borrador: "Borrador",
  "pendiente-revision": "Pendiente de revisión",
  rechazado: "Rechazado",
  aprobado: "Aprobado",
  asignado: "Asignado",
  "en-ejecucion": "En ejecución",
  completado: "Completado",
};
