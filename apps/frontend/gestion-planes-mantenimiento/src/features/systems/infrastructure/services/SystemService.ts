import type { System } from "../../domain/models/System";
import type { CreateSystemCommand } from "../../domain/repositories/CreateSystemCommand";
import type { SystemRepository } from "../../domain/repositories/SystemRepository";
import type { UpdateSystemCommand } from "../../domain/repositories/UpdateSystemCommand";
import type { SystemAPI } from "../mappers/SystemAPI";
import { HttpClient } from "#/shared/http/httpClient.ts";

const httpClient = new HttpClient();

export class SystemService implements SystemRepository {
  async createSystem(system: CreateSystemCommand): Promise<System> {
    const { data } = await httpClient.post<SystemAPI>("/systems", system);
    return data;
  }
  async updateSystem(system: UpdateSystemCommand): Promise<System> {
    const { data } = await httpClient.post<SystemAPI>("/systems", system);
    return data; //TODO
  }

  async deleteSystem(systemId: string): Promise<void> {
    await httpClient.delete(`/systems/${systemId}`);
  }
  async getSystemById(systemId: string): Promise<System> {
    const { data } = await httpClient.get<SystemAPI>(`/systems/${systemId}`);
    return data;
  }
  async getAllSystems(): Promise<System[]> {
    const { data } = await httpClient.get<SystemAPI[]>("/systems");
    return data;
  }
}
