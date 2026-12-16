/**
 * Implementación de `TechnicianRepository`: CRUD de usuarios técnicos vía `/users`, gestión de autorizaciones por línea (`/lines/{id}/authorizations/{id}`) y cálculo de planes activos y tareas creadas.
 */

import { BaseHttpService } from "#/shared/http/BaseHttpService";
import type { HttpClient } from "#/shared/http/httpClient";
import type { Technician } from "../../domain/models/Technician";
import type {
  CreateTechnicianCommand,
  TechnicianAuthorizationInput,
  TechnicianRepository,
  UpdateTechnicianCommand,
} from "../../domain/repositories/TechnicianRepository";
import { TechnicianMapper } from "../mappers/TechnicianAPI";
import {
  technicianAuthorizationListSchema,
  technicianAuthorizationSchema,
  technicianLinePageSchema,
  technicianPlanPageSchema,
  technicianTaskPageSchema,
  technicianUserPageSchema,
  technicianUserSchema,
} from "../schemas/technicianApi.schema";

const ACTIVE_PLAN_STATUSES = new Set(["approved", "in_execution"]);

/**
 * Servicio de técnicos.
 *
 * - `getAllTechnicians()`: `GET /users?occupation=technician&limit=200`, líneas, planes (`/plans?limit=200`), tareas por línea (`/lines/{id}/tasks?limit=200`) y autorizaciones por técnico (`/technicians/{id}/authorizations`).
 * - `createTechnician()`: `POST /users` y crea autorizaciones con `PUT /lines/{id}/authorizations/{id_technician}` (permisos por línea si se envían `authorizations`; si no, la forma abreviada `lineIds` + `canGenerate`/`canValidate`).
 * - `updateTechnician()`: `PATCH /users/{id_user}` y sincroniza autorizaciones por línea (añade, actualiza o elimina según `authorizations`, o según `lineIds` + permisos booleanos en la forma abreviada).
 * - `deleteTechnician()`: baja lógica con `PATCH /users/{id_user}` `{ is_active: false }`.
 * - `getTechnicianById()`: filtra la lista completa devuelta por `getAllTechnicians()`.
 */
export class TechnicianService
  extends BaseHttpService
  implements TechnicianRepository
{
  constructor(http: HttpClient) {
    super(http);
  }

  async createTechnician(
    technician: CreateTechnicianCommand,
  ): Promise<Technician> {
    const created = await this.postValidated(
      "/users",
      {
        name: technician.name,
        email: technician.email,
        password: technician.password,
        occupation: "technician",
        specialty: technician.specialty,
      },
      technicianUserSchema,
    );
    if (technician.authorizations !== undefined) {
      await this.updateAuthorizationEntries(
        created.id_technician,
        technician.authorizations,
      );
    } else if (technician.lineIds && technician.lineIds.length > 0) {
      await this.updateAuthorizations(
        created.id_technician,
        technician.lineIds,
        technician.canGenerate ?? true,
        technician.canValidate ?? true,
      );
    }
    return this.getTechnicianById(String(created.id_technician));
  }

  async updateTechnician(
    technician: UpdateTechnicianCommand,
  ): Promise<Technician> {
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
    if (technician.password !== undefined) {
      payload.password = technician.password;
    }
    if (technician.specialty !== undefined) {
      payload.specialty = technician.specialty;
    }
    if (technician.isActive !== undefined) payload.is_active = technician.isActive;

    await this.patchValidated(
      `/users/${user.id_user}`,
      payload,
      technicianUserSchema,
    );

    if (technician.authorizations !== undefined) {
      await this.syncAuthorizationEntries(
        user.id_technician,
        technician.authorizations,
      );
    } else if (technician.lineIds !== undefined) {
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
    await this.patchValidated(
      `/users/${user.id_user}`,
      { is_active: false },
      technicianUserSchema,
    );
  }

  async getTechnicianById(technicianId: string): Promise<Technician> {
    const technicians = await this.getAllTechnicians();
    const found = technicians.find((item) => item.id === technicianId);
    if (!found) throw new Error("Técnico no encontrado");
    return found;
  }

  async getAllTechnicians(): Promise<Technician[]> {
    const usersPage = await this.getValidated(
      "/users?occupation=technician&limit=200",
      technicianUserPageSchema,
    );
    const [linesPage, plans, tasks, authorizationGroups] = await Promise.all([
      this.getValidated("/lines?limit=200", technicianLinePageSchema),
      this.loadPlans(),
      this.loadTasks(),
      Promise.all(
        usersPage.items.map(async (user) => ({
          idTechnician: user.id_technician,
          authorizations: await this.loadAuthorizations(user.id_technician),
        })),
      ),
    ]);
    const authorizationsByUser = new Map(
      authorizationGroups.map((group) => [
        group.idTechnician,
        group.authorizations,
      ]),
    );

    return usersPage.items.map((user) => {
      const authorizations =
        authorizationsByUser.get(user.id_technician) ?? [];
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
    });
  }

  private async findUser(idTechnician: number) {
    const page = await this.getValidated(
      "/users?occupation=technician&limit=200",
      technicianUserPageSchema,
    );
    const user = page.items.find(
      (item) => item.id_technician === idTechnician,
    );
    if (!user) throw new Error("Técnico no encontrado");
    return user;
  }

  private async loadAuthorizations(idTechnician: number) {
    try {
      return await this.getValidated(
        `/technicians/${idTechnician}/authorizations`,
        technicianAuthorizationListSchema,
      );
    } catch {
      return [];
    }
  }

  private async loadPlans() {
    try {
      const page = await this.getValidated(
        "/plans?limit=200",
        technicianPlanPageSchema,
      );
      return page.items;
    } catch {
      return null;
    }
  }

  private async loadTasks() {
    try {
      const lines = await this.getValidated(
        "/lines?limit=200",
        technicianLinePageSchema,
      );
      const groups = await Promise.all(
        lines.items.map(async (line) => {
          try {
            const page = await this.getValidated(
              `/lines/${line.id_line}/tasks?limit=200`,
              technicianTaskPageSchema,
            );
            return page.items;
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
      lineIds.map(async (lineId) => {
        await this.putValidated(
          `/lines/${lineId}/authorizations/${idTechnician}`,
          { can_generate: canGenerate, can_validate: canValidate },
          technicianAuthorizationSchema,
        );
      }),
    );
  }

  private async updateAuthorizationEntries(
    idTechnician: number,
    entries: TechnicianAuthorizationInput[],
  ): Promise<void> {
    await Promise.all(
      entries.map(async (entry) => {
        await this.putValidated(
          `/lines/${entry.lineId}/authorizations/${idTechnician}`,
          {
            can_generate: entry.canGenerate,
            can_validate: entry.canValidate,
          },
          technicianAuthorizationSchema,
        );
      }),
    );
  }

  /**
   * Sincroniza autorizaciones por línea: añade las nuevas, actualiza solo las que cambiaron
   * de permisos y elimina las que ya no están en el destino.
   */
  private async syncAuthorizationEntries(
    idTechnician: number,
    entries: TechnicianAuthorizationInput[],
  ): Promise<void> {
    const current = await this.loadAuthorizations(idTechnician);
    const currentById = new Map(
      current.map((item) => [String(item.id_line), item]),
    );
    const targetIds = new Set(entries.map((entry) => entry.lineId));

    const toAdd = entries.filter((entry) => !currentById.has(entry.lineId));
    const toUpdate = entries.filter((entry) => {
      const existing = currentById.get(entry.lineId);
      return (
        existing !== undefined &&
        (existing.can_generate !== entry.canGenerate ||
          existing.can_validate !== entry.canValidate)
      );
    });
    const toRemove = current
      .map((item) => String(item.id_line))
      .filter((id) => !targetIds.has(id));

    const putAuthorization = (entry: TechnicianAuthorizationInput) =>
      this.putValidated(
        `/lines/${entry.lineId}/authorizations/${idTechnician}`,
        {
          can_generate: entry.canGenerate,
          can_validate: entry.canValidate,
        },
        technicianAuthorizationSchema,
      );

    await Promise.all([
      ...toAdd.map(putAuthorization),
      ...toUpdate.map(putAuthorization),
      ...toRemove.map((lineId) =>
        this.deleteRequest(
          `/lines/${lineId}/authorizations/${idTechnician}`,
        ),
      ),
    ]);
  }

  private async syncAuthorizations(
    idTechnician: number,
    lineIds: string[],
    canGenerate: boolean,
    canValidate: boolean,
  ): Promise<void> {
    await this.syncAuthorizationEntries(
      idTechnician,
      lineIds.map((lineId) => ({
        lineId,
        canGenerate,
        canValidate,
      })),
    );
  }
}
