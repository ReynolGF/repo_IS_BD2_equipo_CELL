import type {
  RejectedReadingsPage,
  SystemReadingsQuery,
} from "../../domain/entities/sensorReading";
import type { SensorReadingsRepository } from "../../domain/repositories/sensorReadingsRepository";

export class ListSystemReadingsUseCase {
  private readonly repository: SensorReadingsRepository;

  constructor(repository: SensorReadingsRepository) {
    this.repository = repository;
  }

  readings(systemId: string, query: SystemReadingsQuery) {
    return this.repository.listSystemReadings(systemId, query);
  }

  rejected(
    systemId: string,
    query: Pick<SystemReadingsQuery, "limit" | "offset">,
  ): Promise<RejectedReadingsPage> {
    return this.repository.listRejectedReadings(systemId, query);
  }
}
