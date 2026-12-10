import type { SystemRepository } from "../../domain/repositories/SystemRepository";

export class DeleteSystemUseCase {
  private readonly systemService: SystemRepository;
  constructor(systemService: SystemRepository) {
    this.systemService = systemService;
  }

  execute(systemId: string): Promise<void> {
    return this.systemService.deleteSystem(systemId);
  }
}
