import type { Technician } from "../models/Technician";

export interface CreateTechnicianCommand {
  name: string;
  email: string;
  specialty: string;
  password: string;
  lineIds?: string[];
  canGenerate?: boolean;
  canValidate?: boolean;
}

export interface UpdateTechnicianCommand {
  id: string;
  name?: string;
  email?: string;
  specialty?: string;
  password?: string;
  isActive?: boolean;
  lineIds?: string[];
  canGenerate?: boolean;
  canValidate?: boolean;
}

export interface TechnicianRepository {
  createTechnician(technician: CreateTechnicianCommand): Promise<Technician>;
  updateTechnician(technician: UpdateTechnicianCommand): Promise<Technician>;
  deleteTechnician(technicianId: string): Promise<void>;
  getTechnicianById(technicianId: string): Promise<Technician>;
  getAllTechnicians(): Promise<Technician[]>;
}
