import type {
  LiveSensorQuery,
  LiveSensorSnapshot,
  SensorHistoryQuery,
  SensorScope,
  SensorSeries,
} from "../entities/sensorSeries";

export interface SensorRepository {
  getHistory: (
    query: SensorHistoryQuery,
    scope: SensorScope,
  ) => Promise<SensorSeries[]>;
  getLive: (query: LiveSensorQuery) => Promise<LiveSensorSnapshot>;
}
