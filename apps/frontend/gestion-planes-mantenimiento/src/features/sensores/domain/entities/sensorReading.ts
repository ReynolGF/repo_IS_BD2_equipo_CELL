/**
 * Tipo de sensor tal como lo maneja la API (`temperature`, `vibration`, `pressure`).
 */
export type RawSensorType = "temperature" | "vibration" | "pressure";

/**
 * Granularidad de agregación de estadísticas (`none`, `hour`, `day`).
 */
export type ReadingGranularity = "none" | "hour" | "day";

/**
 * Estado operativo del backend (`operational`, `under_maintenance`, `faulty`, `stopped`).
 */
export type RawSystemStatus =
  "operational" | "under_maintenance" | "faulty" | "stopped";

/**
 * Lectura cruda de un sistema con fecha convertida a `Date`.
 */
export interface SystemReading {
  idSystem: string;
  sensorType: RawSensorType;
  measuredAt: Date;
  value: number;
}

/**
 * Página paginada de lecturas de un sistema.
 */
export interface SystemReadingsPage {
  items: SystemReading[];
  total: number;
  limit: number;
  offset: number;
}

/**
 * Lectura rechazada por el backend con motivo y contenido original.
 */
export interface RejectedReading {
  idSystem: string;
  receivedAt: Date;
  reason: string;
  raw: string;
}

/**
 * Página paginada de lecturas rechazadas.
 */
export interface RejectedReadingsPage {
  items: RejectedReading[];
  total: number;
  limit: number;
  offset: number;
}

/**
 * Fila de estadísticas por sistema/sensor/periodo (`count`, `min`, `max`, `avg`).
 */
export interface ReadingStatsRow {
  idSystem: string;
  sensorType: RawSensorType;
  periodStart: Date | null;
  count: number;
  min: number;
  max: number;
  avg: number;
}

/**
 * Estado operativo con fecha y origen (`database` o `cache` de Redis).
 */
export interface SystemOperationalStatus {
  idSystem: string;
  operationalStatus: RawSystemStatus;
  statusDate: Date;
  source: "database" | "cache";
}

/**
 * Filtros de consulta de lecturas crudas (`sensorType`, `dateFrom`, `dateTo`, `limit`, `offset`).
 */
export interface SystemReadingsQuery {
  sensorType?: RawSensorType;
  dateFrom?: string;
  dateTo?: string;
  limit?: number;
  offset?: number;
}

/**
 * Filtros de estadísticas (`sensorType`, fechas, `granularity`).
 */
export interface ReadingStatsQuery {
  sensorType?: RawSensorType;
  dateFrom?: string;
  dateTo?: string;
  granularity?: ReadingGranularity;
}

/**
 * Lectura de entrada para ingesta (`sensor_type`, `measured_at`, `value`).
 */
export interface IngestReadingInput {
  sensor_type: RawSensorType;
  measured_at: string;
  value: number;
}

/**
 * Resultado de la ingesta: `accepted`, `duplicates`, `rejected`.
 */
export interface IngestReadingsResult {
  accepted: number;
  duplicates: number;
  rejected: number;
}

/**
 * Etiquetas en español de los tipos de sensor.
 */
export const RAW_SENSOR_LABELS: Record<RawSensorType, string> = {
  temperature: "Temperatura",
  vibration: "Vibración",
  pressure: "Presión",
};

/**
 * Unidades de los tipos de sensor.
 */
export const RAW_SENSOR_UNITS: Record<RawSensorType, string> = {
  temperature: "°C",
  vibration: "mm/s",
  pressure: "kPa",
};

/**
 * Lista ordenada de tipos de sensor.
 */
export const RAW_SENSOR_TYPES: RawSensorType[] = [
  "temperature",
  "vibration",
  "pressure",
];

/**
 * Etiquetas en español de los estados operativos del backend.
 */
export const RAW_SYSTEM_STATUS_LABELS: Record<RawSystemStatus, string> = {
  operational: "Operativo",
  under_maintenance: "En mantenimiento",
  faulty: "Con falla",
  stopped: "Detenido",
};

/**
 * Lista ordenada de estados operativos del backend.
 */
export const RAW_SYSTEM_STATUSES: RawSystemStatus[] = [
  "operational",
  "under_maintenance",
  "faulty",
  "stopped",
];
