import type { System } from "../../domain/models/System";
import type { SystemRepository } from "../../domain/repositories/SystemRepository";

export class GetSystemsUseCase {
  private readonly systemService: SystemRepository;
  constructor(systemService: SystemRepository) {
    this.systemService = systemService;
  }

  execute(): Promise<System[]> {
    return this.systemService.getAllSystems();
  }
}
