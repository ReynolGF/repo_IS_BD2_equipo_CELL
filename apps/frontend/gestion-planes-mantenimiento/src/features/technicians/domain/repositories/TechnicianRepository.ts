import type { Technician } from "../models/Technician";
import type { CreateTechnicianCommand } from "./CreateTechnicianCommand";
import type { UpdateTechnicianCommand } from "./UpdateTechnicianCommand";

export interface TechnicianRepository {
  createTechnician(technician: CreateTechnicianCommand): Promise<Technician>;
  updateTechnician(technician: UpdateTechnicianCommand): Promise<Technician>;
  deleteTechnician(technicianId: string): Promise<void>;
  getTechnicianById(technicianId: string): Promise<Technician>;
  getAllTechnicians(): Promise<Technician[]>;
}
