import type { System } from "../../domain/models/System";
import type { SystemRepository } from "../../domain/repositories/SystemRepository";

export class GetSystemUseCase {
  private readonly systemService: SystemRepository;
  constructor(systemService: SystemRepository) {
    this.systemService = systemService;
  }

  execute(systemId: string): Promise<System> {
    return this.systemService.getSystemById(systemId);
  }
}
