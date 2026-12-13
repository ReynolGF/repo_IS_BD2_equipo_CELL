import type { Technician } from "../../domain/models/Technician";
import type { TechnicianRepository } from "../../domain/repositories/TechnicianRepository";
import type { UpdateTechnicianDto } from "../dto/UpdateTechnicianDto";

export class UpdateTechnicianUseCase {
  private readonly technicianService: TechnicianRepository;
  constructor(technicianService: TechnicianRepository) {
    this.technicianService = technicianService;
  }

  execute(technician: UpdateTechnicianDto): Promise<Technician> {
    return this.technicianService.updateTechnician(technician);
  }
}
