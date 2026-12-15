import type {
  LiveSensorQuery,
  LiveSensorSnapshot,
} from "../../domain/entities/sensorSeries";
import type { SensorRepository } from "../../domain/repositories/sensorRepository";

export class GetLiveSensorsUseCase {
  private readonly repository: SensorRepository;

  constructor(repository: SensorRepository) {
    this.repository = repository;
  }

  execute(query: LiveSensorQuery): Promise<LiveSensorSnapshot> {
    return this.repository.getLive(query);
  }
}
