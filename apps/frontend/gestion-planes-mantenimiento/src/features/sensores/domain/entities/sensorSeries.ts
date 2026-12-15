import type { SensorMetric } from "#/shared/types/domain";
import type { SensorReadingStatus } from "./sensorMetrics";

export type { SensorReadingStatus } from "./sensorMetrics";

export interface SensorPoint {
  timestamp: Date;
  value: number;
}

export interface SensorSeries {
  id: string;
  systemId: string;
  systemName: string;
  systemCode: string | null;
  lineId: string;
  lineName: string;
  metric: SensorMetric;
  unit: string;
  threshold: number;
  points: SensorPoint[];
}

export type SensorRange = "1h" | "6h" | "24h" | "7d" | "30d";

export interface SensorHistoryQuery {
  lineId?: string;
  systemId?: string;
  metric?: SensorMetric;
  range: SensorRange;
}

export interface LiveSensorQuery {
  lineId?: string;
  systemId?: string;
}

export interface LiveSensorReading {
  seriesId: string;
  value: number;
  unit: string;
  threshold: number;
  status: SensorReadingStatus;
  updatedAt: Date;
}

export interface LiveSensorSystem {
  systemId: string;
  metrics: Partial<Record<SensorMetric, LiveSensorReading>>;
}

export interface LiveSensorSnapshot {
  timestamp: Date;
  systems: LiveSensorSystem[];
}

export interface SensorScope {
  allLines: boolean;
  lineIds: string[];
}
