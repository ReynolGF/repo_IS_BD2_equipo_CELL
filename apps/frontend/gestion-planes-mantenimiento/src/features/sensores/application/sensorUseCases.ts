/**
 * Casos de uso de series de sensores: validan la consulta con Zod y delegan en `SensorRepository`.
 */

import { validateSchema } from "#/shared/validations/validateSchema";
import type {
  LiveSensorQuery,
  LiveSensorSnapshot,
  SensorHistoryQuery,
  SensorScope,
  SensorSeries,
} from "../domain/entities/sensorSeries";
import type { SensorRepository } from "../domain/repositories/sensorRepository";
import {
  liveSensorQuerySchema,
  sensorHistoryQuerySchema,
} from "./schemas/sensorSeries.schema";

/**
 * Crea los casos de uso de sensores.
 *
 * @param repository - `SensorRepository`.
 * @returns `getLiveSensors(query)` (valida con `liveSensorQuerySchema`) y `getSensorSeries(query, scope)` (valida con `sensorHistoryQuerySchema`).
 */
export function createSensorUseCases(repository: SensorRepository) {
  return {
    getLiveSensors: (query: LiveSensorQuery): Promise<LiveSensorSnapshot> => {
      const parsed = validateSchema(liveSensorQuerySchema, query);
      return repository.getLive(parsed);
    },
    getSensorSeries: (
      query: SensorHistoryQuery,
      scope: SensorScope,
    ): Promise<SensorSeries[]> => {
      const parsed = validateSchema(sensorHistoryQuerySchema, query);
      return repository.getHistory(parsed, scope);
    },
  };
}
