import type { ReadingStatsQuery } from "../../domain/entities/sensorReading";
import type { SensorReadingsRepository } from "../../domain/repositories/sensorReadingsRepository";

export class GetReadingStatsUseCase {
  private readonly repository: SensorReadingsRepository;

  constructor(repository: SensorReadingsRepository) {
    this.repository = repository;
  }

  system(systemId: string, query: ReadingStatsQuery) {
    return this.repository.getSystemReadingStats(systemId, query);
  }

  line(lineId: string, query: ReadingStatsQuery) {
    return this.repository.getLineReadingStats(lineId, query);
  }
}
