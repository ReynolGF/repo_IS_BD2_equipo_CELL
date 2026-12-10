import type { System } from "../models/System";
import type { CreateSystemCommand } from "./CreateSystemCommand";
import type { UpdateSystemCommand } from "./UpdateSystemCommand";

export interface SystemRepository {
  createSystem(system: CreateSystemCommand): Promise<System>;
  updateSystem(system: UpdateSystemCommand): Promise<System>;
  deleteSystem(systemId: string): Promise<void>;
  getSystemById(systemId: string): Promise<System>;
  getAllSystems(): Promise<System[]>;
}
