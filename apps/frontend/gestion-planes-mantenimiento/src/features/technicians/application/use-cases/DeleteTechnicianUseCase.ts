import type { TechnicianRepository } from "../../domain/repositories/TechnicianRepository";

export class DeleteTechnicianUseCase {
  private readonly technicianService: TechnicianRepository;
  constructor(technicianService: TechnicianRepository) {
    this.technicianService = technicianService;
  }

  execute(technicianId: string): Promise<void> {
    return this.technicianService.deleteTechnician(technicianId);
  }
}
