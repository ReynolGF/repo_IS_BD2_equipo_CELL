import type { System } from "../../domain/models/System";
import type { SystemRepository } from "../../domain/repositories/SystemRepository";
import type { UpdateSystemDto } from "../dto/UpdateSystemDto";

export class UpdateSystemUseCase {
  private readonly systemService: SystemRepository;
  constructor(systemService: SystemRepository) {
    this.systemService = systemService;
  }

  execute(system: UpdateSystemDto): Promise<System> {
    return this.systemService.updateSystem(system);
  }
}
