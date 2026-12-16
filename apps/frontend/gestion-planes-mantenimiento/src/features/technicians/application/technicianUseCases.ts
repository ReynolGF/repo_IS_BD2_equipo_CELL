/**
 * Casos de uso de técnicos: CRUD con validación Zod; la baja es lógica.
 */

import { validateSchema } from "#/shared/validations/validateSchema";
import type { Technician } from "../domain/models/Technician";
import type { TechnicianRepository } from "../domain/repositories/TechnicianRepository";
import {
  createTechnicianSchema,
  updateTechnicianSchema,
  type CreateTechnicianDto,
  type UpdateTechnicianDto,
} from "./schemas/technician.schemas";

/**
 * Crea los casos de uso de técnicos.
 *
 * @param repository - `TechnicianRepository`.
 * @returns `getTechnicians`, `getTechnician`, `createTechnician`, `updateTechnician` y `deleteTechnician`.
 */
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
