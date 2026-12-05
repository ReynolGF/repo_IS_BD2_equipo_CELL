/**
 * Tipos de dominio compartidos por varias features.
 * No representan el contrato definitivo del backend: son vocabulario estable del frontend.
 */

export const TASK_TYPES = ['preventivo', 'correctivo', 'predictivo'] as const
export type TaskType = (typeof TASK_TYPES)[number]

export const CRITICALITIES = ['baja', 'media', 'alta'] as const
export type Criticality = (typeof CRITICALITIES)[number]

export const EQUIPMENT_STATUSES = [
  'operativo',
  'en-riesgo',
  'detenido',
] as const
export type EquipmentStatus = (typeof EQUIPMENT_STATUSES)[number]

export const SENSOR_METRICS = ['temperatura', 'vibracion', 'presion'] as const
export type SensorMetric = (typeof SENSOR_METRICS)[number]

export const INTERVENTION_RESULTS = [
  'conforme',
  'con-observaciones',
  'no-ejecutada',
] as const
export type InterventionResult = (typeof INTERVENTION_RESULTS)[number]

export const ROLE_LABELS = {
  admin: 'Administrador',
  jefe: 'Jefe de planta',
  tecnico: 'Técnico',
  operario: 'Operario',
} as const

export type Role = keyof typeof ROLE_LABELS

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  preventivo: 'Preventivo',
  correctivo: 'Correctivo',
  predictivo: 'Predictivo',
}

export const CRITICALITY_LABELS: Record<Criticality, string> = {
  baja: 'Baja',
  media: 'Media',
  alta: 'Alta',
}

export const EQUIPMENT_STATUS_LABELS: Record<EquipmentStatus, string> = {
  operativo: 'Operativo',
  'en-riesgo': 'En riesgo',
  detenido: 'Detenido',
}

export const SENSOR_METRIC_LABELS: Record<SensorMetric, string> = {
  temperatura: 'Temperatura',
  vibracion: 'Vibración',
  presion: 'Presión',
}

export const INTERVENTION_RESULT_LABELS: Record<InterventionResult, string> = {
  conforme: 'Conforme',
  'con-observaciones': 'Con observaciones',
  'no-ejecutada': 'No ejecutada',
}
