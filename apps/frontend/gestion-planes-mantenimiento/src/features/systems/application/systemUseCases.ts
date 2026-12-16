import { validateSchema } from "#/shared/validations/validateSchema";
import type { System } from "../domain/models/System";
import type {
  SystemQueryOptions,
  SystemRepository,
} from "../domain/repositories/SystemRepository";
import {
  createSystemSchema,
  updateSystemSchema,
  type CreateSystemDto,
  type UpdateSystemDto,
} from "./schemas/system.schemas";

export function createSystemUseCases(repository: SystemRepository) {
  return {
    getSystems: (options?: SystemQueryOptions): Promise<System[]> =>
      repository.getAllSystems(options),
    getSystem: (systemId: string): Promise<System> =>
      repository.getSystemById(systemId),
    createSystem: (system: CreateSystemDto): Promise<System> =>
      repository.createSystem(validateSchema(createSystemSchema, system)),
    updateSystem: (system: UpdateSystemDto): Promise<System> =>
      repository.updateSystem(validateSchema(updateSystemSchema, system)),
    deleteSystem: (systemId: string): Promise<void> =>
      repository.deleteSystem(systemId),
  };
}
