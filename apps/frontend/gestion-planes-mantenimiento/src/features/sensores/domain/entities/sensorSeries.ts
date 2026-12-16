/**
 * Modelos de dominio y consultas de las series temporales de sensores (histórico y monitoreo en vivo).
 */

import type { SensorMetric } from "#/shared/types/domain";
import type { SensorReadingStatus } from "./sensorMetrics";

export type { SensorReadingStatus } from "./sensorMetrics";

/**
 * Punto de una serie temporal (`timestamp`, `value`).
 */
export interface SensorPoint {
  timestamp: Date;
  value: number;
}

/**
 * Serie histórica de un sistema para una métrica: puntos, unidad, umbral y línea.
 */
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

/**
 * Ventanas históricas soportadas (`1h`, `6h`, `24h`, `7d`, `30d`).
 */
export type SensorRange = "1h" | "6h" | "24h" | "7d" | "30d";

/**
 * Consulta histórica por línea, sistema, métrica y ventana.
 */
export interface SensorHistoryQuery {
  lineId?: string;
  systemId?: string;
  metric?: SensorMetric;
  range: SensorRange;
}

/**
 * Consulta en vivo por línea y sistema.
 */
export interface LiveSensorQuery {
  lineId?: string;
  systemId?: string;
}

/**
 * Última lectura en vivo de una métrica con estado, unidad y umbral.
 */
export interface LiveSensorReading {
  seriesId: string;
  value: number;
  unit: string;
  threshold: number;
  status: SensorReadingStatus;
  updatedAt: Date;
}

/**
 * Conjunto de lecturas en vivo por métrica para un sistema.
 */
export interface LiveSensorSystem {
  systemId: string;
  metrics: Partial<Record<SensorMetric, LiveSensorReading>>;
}

/**
 * Instantánea en vivo con marca de tiempo y sistemas.
 */
export interface LiveSensorSnapshot {
  timestamp: Date;
  systems: LiveSensorSystem[];
}

/**
 * Alcance de visibilidad de líneas del usuario (`allLines`, `lineIds`).
 */
export interface SensorScope {
  allLines: boolean;
  lineIds: string[];
}
