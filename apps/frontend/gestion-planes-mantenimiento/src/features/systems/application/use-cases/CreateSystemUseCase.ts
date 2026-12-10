import type { System } from "../../domain/models/System";
import type { SystemRepository } from "../../domain/repositories/SystemRepository";
import type { CreateSystemDto } from "../dto/CreateSystemDto";

export class CreateSystemUseCase {
  private readonly systemService: SystemRepository;
  constructor(systemService: SystemRepository) {
    this.systemService = systemService;
  }

  execute(system: CreateSystemDto): Promise<System> {
    return this.systemService.createSystem(system);
  }
}
