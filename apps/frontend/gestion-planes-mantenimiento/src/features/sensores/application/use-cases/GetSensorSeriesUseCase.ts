import type {
  SensorHistoryQuery,
  SensorScope,
  SensorSeries,
} from "../../domain/entities/sensorSeries";
import type { SensorRepository } from "../../domain/repositories/sensorRepository";

export class GetSensorSeriesUseCase {
  private readonly repository: SensorRepository;

  constructor(repository: SensorRepository) {
    this.repository = repository;
  }

  execute(
    query: SensorHistoryQuery,
    scope: SensorScope,
  ): Promise<SensorSeries[]> {
    return this.repository.getHistory(query, scope);
  }
}
