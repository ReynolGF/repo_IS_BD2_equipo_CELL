import { CreateTechnicianUseCase } from "./application/use-cases/CreateTechnicianUseCase";
import { DeleteTechnicianUseCase } from "./application/use-cases/DeleteTechnicianUseCase";
import { GetTechniciansUseCase } from "./application/use-cases/GetTechniciansUseCase";
import { GetTechnicianUseCase } from "./application/use-cases/GetTechnicianUseCase";
import { UpdateTechnicianUseCase } from "./application/use-cases/UpdateTechnicianUseCase";
import { TechnicianService } from "./infrastructure/services/TechnicianService";

const technicianRepository = new TechnicianService();

export const getTechnicians = new GetTechniciansUseCase(technicianRepository);
export const getTechnician = new GetTechnicianUseCase(technicianRepository);
export const createTechnician = new CreateTechnicianUseCase(
  technicianRepository,
);
export const updateTechnician = new UpdateTechnicianUseCase(
  technicianRepository,
);
export const deleteTechnician = new DeleteTechnicianUseCase(
  technicianRepository,
);
