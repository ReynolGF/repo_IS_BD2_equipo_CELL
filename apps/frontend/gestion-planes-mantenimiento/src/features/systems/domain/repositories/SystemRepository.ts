import type { System } from "../models/System";

export interface CreateSystemCommand {
  name: string;
  description?: string;
  lineId?: string;
}

export interface UpdateSystemCommand {
  id: string;
  name?: string;
  description?: string;
  lineId?: string;
}

export interface SystemQueryOptions {
  /** Calcula la criticidad a partir de las lecturas de sensores (solo roles con acceso). */
  includeCriticality?: boolean;
}

export interface SystemRepository {
  createSystem(system: CreateSystemCommand): Promise<System>;
  updateSystem(system: UpdateSystemCommand): Promise<System>;
  deleteSystem(systemId: string): Promise<void>;
  getSystemById(systemId: string): Promise<System>;
  getAllSystems(options?: SystemQueryOptions): Promise<System[]>;
}
