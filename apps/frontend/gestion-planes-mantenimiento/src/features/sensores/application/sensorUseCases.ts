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
