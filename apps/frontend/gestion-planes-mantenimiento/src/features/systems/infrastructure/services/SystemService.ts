import type { System } from "../../domain/models/System";
import type { CreateSystemCommand } from "../../domain/repositories/CreateSystemCommand";
import type { SystemRepository } from "../../domain/repositories/SystemRepository";
import type { UpdateSystemCommand } from "../../domain/repositories/UpdateSystemCommand";
import type { SystemAPI } from "../mappers/SystemAPI";
import { HttpClient } from "#/shared/http/httpClient.ts";

const httpClient = new HttpClient();

export class SystemService implements SystemRepository {
  async createSystem(system: CreateSystemCommand): Promise<System> {
    return await httpClient.post<SystemAPI>("/systems", system);
  }
  async updateSystem(system: UpdateSystemCommand): Promise<System> {
    return await httpClient.post<SystemAPI>("/systems", system); //TODO
  }

  async deleteSystem(systemId: string): Promise<void> {
    await httpClient.delete(`/systems/${systemId}`);
  }
  async getSystemById(systemId: string): Promise<System> {
    return await httpClient.get<SystemAPI>(`/systems/${systemId}`);
  }
  async getAllSystems(): Promise<System[]> {
    return await httpClient.get<SystemAPI[]>("/systems");
  }
}
