import { HttpClient } from "#/shared/http/httpClient";
import type { Technician } from "../../domain/models/Technician";
import type { CreateTechnicianCommand } from "../../domain/repositories/CreateTechnicianCommand";
import type { TechnicianRepository } from "../../domain/repositories/TechnicianRepository";
import type { UpdateTechnicianCommand } from "../../domain/repositories/UpdateTechnicianCommand";
import type { TechnicianAPI } from "../mappers/TechnicianAPI";

const httpClient = new HttpClient();

export class TechnicianService implements TechnicianRepository {
  createTechnician(technician: CreateTechnicianCommand): Promise<Technician> {
    throw new Error("Method not implemented.");
  }
  updateTechnician(technician: UpdateTechnicianCommand): Promise<Technician> {
    throw new Error("Method not implemented.");
  }
  deleteTechnician(technicianId: string): Promise<void> {
    throw new Error("Method not implemented.");
  }
  getTechnicianById(technicianId: string): Promise<Technician> {
    throw new Error("Method not implemented.");
  }
  getAllTechnicians(): Promise<Technician[]> {
    throw new Error("Method not implemented.");
  }
}
