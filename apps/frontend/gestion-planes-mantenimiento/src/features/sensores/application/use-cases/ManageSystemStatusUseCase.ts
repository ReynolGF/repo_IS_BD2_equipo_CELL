import type {
  RawSystemStatus,
  SystemOperationalStatus,
} from "../../domain/entities/sensorReading";
import type { SensorReadingsRepository } from "../../domain/repositories/sensorReadingsRepository";

export class ManageSystemStatusUseCase {
  private readonly repository: SensorReadingsRepository;

  constructor(repository: SensorReadingsRepository) {
    this.repository = repository;
  }

  system(systemId: string): Promise<SystemOperationalStatus> {
    return this.repository.getSystemOperationalStatus(systemId);
  }

  line(lineId: string): Promise<SystemOperationalStatus[]> {
    return this.repository.listLineSystemStatus(lineId);
  }

  update(
    systemId: string,
    status: RawSystemStatus,
  ): Promise<SystemOperationalStatus> {
    return this.repository.updateSystemOperationalStatus(systemId, status);
  }
}
