export type RawSensorType = "temperature" | "vibration" | "pressure";

export type ReadingGranularity = "none" | "hour" | "day";

export type RawSystemStatus =
  "operational" | "under_maintenance" | "faulty" | "stopped";

export interface SystemReading {
  idSystem: string;
  sensorType: RawSensorType;
  measuredAt: Date;
  value: number;
}

export interface SystemReadingsPage {
  items: SystemReading[];
  total: number;
  limit: number;
  offset: number;
}

export interface RejectedReading {
  idSystem: string;
  receivedAt: Date;
  reason: string;
  raw: string;
}

export interface RejectedReadingsPage {
  items: RejectedReading[];
  total: number;
  limit: number;
  offset: number;
}

export interface ReadingStatsRow {
  idSystem: string;
  sensorType: RawSensorType;
  periodStart: Date | null;
  count: number;
  min: number;
  max: number;
  avg: number;
}

export interface SystemOperationalStatus {
  idSystem: string;
  operationalStatus: RawSystemStatus;
  statusDate: Date;
  source: "database" | "cache";
}

export interface SystemReadingsQuery {
  sensorType?: RawSensorType;
  dateFrom?: string;
  dateTo?: string;
  limit?: number;
  offset?: number;
}

export interface ReadingStatsQuery {
  sensorType?: RawSensorType;
  dateFrom?: string;
  dateTo?: string;
  granularity?: ReadingGranularity;
}

export interface IngestReadingInput {
  sensor_type: RawSensorType;
  measured_at: string;
  value: number;
}

export interface IngestReadingsResult {
  accepted: number;
  duplicates: number;
  rejected: number;
}

export const RAW_SENSOR_LABELS: Record<RawSensorType, string> = {
  temperature: "Temperatura",
  vibration: "Vibración",
  pressure: "Presión",
};

export const RAW_SENSOR_UNITS: Record<RawSensorType, string> = {
  temperature: "°C",
  vibration: "mm/s",
  pressure: "kPa",
};

export const RAW_SENSOR_TYPES: RawSensorType[] = [
  "temperature",
  "vibration",
  "pressure",
];

export const RAW_SYSTEM_STATUS_LABELS: Record<RawSystemStatus, string> = {
  operational: "Operativo",
  under_maintenance: "En mantenimiento",
  faulty: "Con falla",
  stopped: "Detenido",
};

export const RAW_SYSTEM_STATUSES: RawSystemStatus[] = [
  "operational",
  "under_maintenance",
  "faulty",
  "stopped",
];
