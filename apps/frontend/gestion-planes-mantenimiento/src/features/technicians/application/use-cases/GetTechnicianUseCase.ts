import type { Technician } from "../../domain/models/Technician";
import type { TechnicianRepository } from "../../domain/repositories/TechnicianRepository";

export class GetTechnicianUseCase {
  private readonly technicianService: TechnicianRepository;
  constructor(technicianService: TechnicianRepository) {
    this.technicianService = technicianService;
  }

  execute(technicianId: string): Promise<Technician> {
    return this.technicianService.getTechnicianById(technicianId);
  }
}
