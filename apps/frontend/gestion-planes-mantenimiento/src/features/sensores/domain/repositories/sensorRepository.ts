/**
 * Puerto de dominio para consultas de series históricas y en vivo.
 */

import type {
  LiveSensorQuery,
  LiveSensorSnapshot,
  SensorHistoryQuery,
  SensorScope,
  SensorSeries,
} from "../entities/sensorSeries";

/**
 * Contrato del repositorio de series (`getHistory`, `getLive`).
 */
export interface SensorRepository {
  getHistory: (
    query: SensorHistoryQuery,
    scope: SensorScope,
  ) => Promise<SensorSeries[]>;
  getLive: (query: LiveSensorQuery) => Promise<LiveSensorSnapshot>;
}
