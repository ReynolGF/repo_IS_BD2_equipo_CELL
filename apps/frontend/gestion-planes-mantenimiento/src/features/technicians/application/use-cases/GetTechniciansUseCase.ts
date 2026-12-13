import type { Technician } from "../../domain/models/Technician";
import type { TechnicianRepository } from "../../domain/repositories/TechnicianRepository";

export class GetTechniciansUseCase {
  private readonly technicianService: TechnicianRepository;
  constructor(technicianService: TechnicianRepository) {
    this.technicianService = technicianService;
  }

  execute(): Promise<Technician[]> {
    return this.technicianService.getAllTechnicians();
  }
}
