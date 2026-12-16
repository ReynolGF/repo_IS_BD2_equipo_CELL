import { validateSchema } from "#/shared/validations/validateSchema";
import type { Technician } from "../domain/models/Technician";
import type { TechnicianRepository } from "../domain/repositories/TechnicianRepository";
import {
  createTechnicianSchema,
  updateTechnicianSchema,
  type CreateTechnicianDto,
  type UpdateTechnicianDto,
} from "./schemas/technician.schemas";

export function createTechnicianUseCases(repository: TechnicianRepository) {
  return {
    getTechnicians: (): Promise<Technician[]> =>
      repository.getAllTechnicians(),
    getTechnician: (technicianId: string): Promise<Technician> =>
      repository.getTechnicianById(technicianId),
    createTechnician: (
      technician: CreateTechnicianDto,
    ): Promise<Technician> =>
      repository.createTechnician(
        validateSchema(createTechnicianSchema, technician),
      ),
    updateTechnician: (
      technician: UpdateTechnicianDto,
    ): Promise<Technician> =>
      repository.updateTechnician(
        validateSchema(updateTechnicianSchema, technician),
      ),
    deleteTechnician: (technicianId: string): Promise<void> =>
      repository.deleteTechnician(technicianId),
  };
}
