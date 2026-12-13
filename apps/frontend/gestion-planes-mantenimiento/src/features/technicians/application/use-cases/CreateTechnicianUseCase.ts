import type { Technician } from "../../domain/models/Technician";
import type { TechnicianRepository } from "../../domain/repositories/TechnicianRepository";
import type { CreateTechnicianDto } from "../dto/CreateTechnicianDto";

export class CreateTechnicianUseCase {
  private readonly technicianService: TechnicianRepository;
  constructor(technicianService: TechnicianRepository) {
    this.technicianService = technicianService;
  }

  execute(technician: CreateTechnicianDto): Promise<Technician> {
    return this.technicianService.createTechnician(technician);
  }
}
