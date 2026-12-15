import { HttpClient } from "#/shared/http/httpClient";
import type { Technician } from "../../domain/models/Technician";
import type { CreateTechnicianCommand } from "../../domain/repositories/CreateTechnicianCommand";
import type { TechnicianRepository } from "../../domain/repositories/TechnicianRepository";
import type { UpdateTechnicianCommand } from "../../domain/repositories/UpdateTechnicianCommand";
import {
  TechnicianMapper,
  type TechnicianAuthorizationAPI,
  type TechnicianLineAPI,
  type TechnicianPlanAPI,
  type TechnicianTaskAPI,
  type TechnicianUserAPI,
} from "../mappers/TechnicianAPI";

const httpClient = new HttpClient();

interface Page<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

const ACTIVE_PLAN_STATUSES = new Set(["approved", "in_execution"]);

export class TechnicianService implements TechnicianRepository {
  async createTechnician(technician: CreateTechnicianCommand): Promise<Technician> {
    const { data } = await httpClient.post<TechnicianUserAPI>("/users", {
      name: technician.name,
      email: technician.email,
      password: technician.password,
      occupation: "technician",
      specialty: technician.specialty,
    });
    if (technician.lineIds && technician.lineIds.length > 0) {
      await this.updateAuthorizations(
        data.id_technician,
        technician.lineIds,
        technician.canGenerate ?? true,
        technician.canValidate ?? true,
      );
    }
    return this.getTechnicianById(String(data.id_technician));
  }

  async updateTechnician(technician: UpdateTechnicianCommand): Promise<Technician> {
    const user = await this.findUser(Number(technician.id));
    const payload: {
      name?: string;
      email?: string;
      password?: string;
      specialty?: string;
      is_active?: boolean;
    } = {};
    if (technician.name !== undefined) payload.name = technician.name;
    if (technician.email !== undefined) payload.email = technician.email;
    if (technician.password !== undefined) payload.password = technician.password;
    if (technician.specialty !== undefined) payload.specialty = technician.specialty;
    if (technician.isActive !== undefined) payload.is_active = technician.isActive;

    await httpClient.patch<TechnicianUserAPI>(`/users/${user.id_user}`, payload);

    if (technician.lineIds !== undefined) {
      await this.syncAuthorizations(
        user.id_technician,
        technician.lineIds,
        technician.canGenerate ?? true,
        technician.canValidate ?? true,
      );
    }
    return this.getTechnicianById(String(user.id_technician));
  }

  async deleteTechnician(technicianId: string): Promise<void> {
    const user = await this.findUser(Number(technicianId));
    await httpClient.patch<TechnicianUserAPI>(`/users/${user.id_user}`, {
      is_active: false,
    });
  }

  async getTechnicianById(technicianId: string): Promise<Technician> {
    const technicians = await this.getAllTechnicians();
    const found = technicians.find((item) => item.id === technicianId);
    if (!found) throw new Error("Técnico no encontrado");
    return found;
  }

  async getAllTechnicians(): Promise<Technician[]> {
    const [{ data: usersPage }, { data: linesPage }, plans, tasks] =
      await Promise.all([
        httpClient.get<Page<TechnicianUserAPI>>(
          "/users?occupation=technician&limit=200",
        ),
        httpClient.get<Page<TechnicianLineAPI>>("/lines?limit=200"),
        this.loadPlans(),
        this.loadTasks(),
      ]);

    return Promise.all(
      usersPage.items.map(async (user) => {
        const authorizations = await this.loadAuthorizations(user.id_technician);
        const activePlans =
          plans === null
            ? null
            : plans.filter(
                (plan) =>
                  plan.id_creator_technician === user.id_technician &&
                  ACTIVE_PLAN_STATUSES.has(plan.status),
              ).length;
        const createdTasks =
          tasks === null
            ? null
            : tasks.filter(
                (task) => task.id_creator_technician === user.id_technician,
              ).length;

        return TechnicianMapper.toDomain(
          user,
          authorizations,
          linesPage.items,
          activePlans,
          createdTasks,
        );
      }),
    );
  }

  private async findUser(idTechnician: number): Promise<TechnicianUserAPI> {
    const { data } = await httpClient.get<Page<TechnicianUserAPI>>(
      "/users?occupation=technician&limit=200",
    );
    const user = data.items.find(
      (item) => item.id_technician === idTechnician,
    );
    if (!user) throw new Error("Técnico no encontrado");
    return user;
  }

  private async loadAuthorizations(
    idTechnician: number,
  ): Promise<TechnicianAuthorizationAPI[]> {
    try {
      const { data } = await httpClient.get<TechnicianAuthorizationAPI[]>(
        `/technicians/${idTechnician}/authorizations`,
      );
      return data;
    } catch {
      return [];
    }
  }

  private async loadPlans(): Promise<TechnicianPlanAPI[] | null> {
    try {
      const { data } = await httpClient.get<Page<TechnicianPlanAPI>>(
        "/plans?limit=200",
      );
      return data.items;
    } catch {
      return null;
    }
  }

  private async loadTasks(): Promise<TechnicianTaskAPI[] | null> {
    try {
      const { data: lines } = await httpClient.get<Page<TechnicianLineAPI>>(
        "/lines?limit=200",
      );
      const groups = await Promise.all(
        lines.items.map(async (line) => {
          try {
            const { data } = await httpClient.get<Page<TechnicianTaskAPI>>(
              `/lines/${line.id_line}/tasks?limit=200`,
            );
            return data.items;
          } catch {
            return [];
          }
        }),
      );
      return groups.flat();
    } catch {
      return null;
    }
  }

  private async updateAuthorizations(
    idTechnician: number,
    lineIds: string[],
    canGenerate: boolean,
    canValidate: boolean,
  ): Promise<void> {
    await Promise.all(
      lineIds.map((lineId) =>
        httpClient.put(
          `/lines/${lineId}/authorizations/${idTechnician}`,
          { can_generate: canGenerate, can_validate: canValidate },
        ),
      ),
    );
  }

  private async syncAuthorizations(
    idTechnician: number,
    lineIds: string[],
    canGenerate: boolean,
    canValidate: boolean,
  ): Promise<void> {
    const current = await this.loadAuthorizations(idTechnician);
    const currentIds = new Set(current.map((item) => String(item.id_line)));
    const targetIds = new Set(lineIds);

    const toAdd = lineIds.filter((id) => !currentIds.has(id));
    const toRemove = current
      .map((item) => String(item.id_line))
      .filter((id) => !targetIds.has(id));

    await Promise.all([
      ...toAdd.map((lineId) =>
        httpClient.put(`/lines/${lineId}/authorizations/${idTechnician}`, {
          can_generate: canGenerate,
          can_validate: canValidate,
        }),
      ),
      ...toRemove.map((lineId) =>
        httpClient.delete(
          `/lines/${lineId}/authorizations/${idTechnician}`,
        ),
      ),
    ]);
  }
}
