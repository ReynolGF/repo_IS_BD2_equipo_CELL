import type { IngestReadingInput } from "../../domain/entities/sensorReading";
import type { SensorReadingsRepository } from "../../domain/repositories/sensorReadingsRepository";

export class IngestReadingsUseCase {
  private readonly repository: SensorReadingsRepository;

  constructor(repository: SensorReadingsRepository) {
    this.repository = repository;
  }

  execute(systemId: string, readings: IngestReadingInput[]) {
    return this.repository.ingestReadings(systemId, readings);
  }
}
