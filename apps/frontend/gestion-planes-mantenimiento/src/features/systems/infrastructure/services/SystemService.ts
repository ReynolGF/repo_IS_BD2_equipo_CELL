/**
 * Implementación de `SystemRepository`: CRUD de equipos con gestión de pertenencia a líneas y cálculo de criticidad a partir de lecturas de sensores.
 */

import { BaseHttpService } from "#/shared/http/BaseHttpService";
import type { HttpClient } from "#/shared/http/httpClient";
import type { System } from "../../domain/models/System";
import { evaluateSensorCriticality } from "../../domain/rules/calculateCriticality";
import type {
  CreateSystemCommand,
  SystemQueryOptions,
  SystemRepository,
  UpdateSystemCommand,
} from "../../domain/repositories/SystemRepository";
import { SystemMapper } from "../mappers/SystemAPI";
import {
  equipmentApiSchema,
  equipmentPageSchema,
  equipmentReadingsPageSchema,
  lineLookupPageSchema,
} from "../schemas/systemApi.schema";

/**
 * Servicio de sistemas/equipos.
 *
 * - `createSystem`: crea con `POST /equipment` y asocia a la línea indicada con `PUT /lines/{id}/equipment/{id}`.
 * - `updateSystem`: actualiza nombre/descripción con `PATCH /equipment/{id}`; si se indica `lineId`, sincroniza pertenencias (vacío quita de todas las líneas; una línea concreta quita de las demás y asocia la destino).
 * - `getAllSystems`: `GET /equipment?limit=200` + `GET /lines?limit=200` y, si `includeCriticality`, consulta `GET /equipment/{id}/readings?limit=300` por equipo para evaluar la criticidad con `evaluateSensorCriticality` (los fallos se degradan a `null`).
 * - `deleteSystem`: `DELETE /equipment/{id}`.
 *
 * Efectos: varias peticiones por equipo/lectura y listados limitados a 200.
 */
export class SystemService extends BaseHttpService implements SystemRepository {
  constructor(http: HttpClient) {
    super(http);
  }

  async createSystem(system: CreateSystemCommand): Promise<System> {
    const created = await this.postValidated(
      "/equipment",
      { name: system.name, description: system.description },
      equipmentApiSchema,
    );
    if (system.lineId) {
      await this.http.put(
        `/lines/${system.lineId}/equipment/${created.id_equipment}`,
        {},
      );
    }
    return this.getSystemById(String(created.id_equipment));
  }

  async updateSystem(system: UpdateSystemCommand): Promise<System> {
    const payload: { name?: string; description?: string } = {};
    if (system.name !== undefined) payload.name = system.name;
    if (system.description !== undefined) {
      payload.description = system.description;
    }

    await this.patchValidated(
      `/equipment/${system.id}`,
      payload,
      equipmentApiSchema,
    );

    if (system.lineId !== undefined) {
      const current = await this.getValidated(
        `/equipment/${system.id}`,
        equipmentApiSchema,
      );
      const target = system.lineId;
      const currentLineIds = current.line_ids.map((id) => String(id));
      if (target === "") {
        // Sin línea: se quita el equipo de todas las líneas a las que pertenecía.
        await Promise.all(
          currentLineIds.map((id) =>
            this.http.delete(`/lines/${id}/equipment/${system.id}`),
          ),
        );
      } else {
        await Promise.all(
          currentLineIds
            .filter((id) => id !== target)
            .map((id) =>
              this.http.delete(`/lines/${id}/equipment/${system.id}`),
            ),
        );
        await this.http.put(`/lines/${target}/equipment/${system.id}`, {});
      }
    }

    return this.getSystemById(system.id);
  }

  async deleteSystem(systemId: string): Promise<void> {
    await this.deleteRequest(`/equipment/${systemId}`);
  }

  async getSystemById(systemId: string): Promise<System> {
    const [equipment, lines, criticality] = await Promise.all([
      this.getValidated(`/equipment/${systemId}`, equipmentApiSchema),
      this.loadLines(),
      this.loadCriticality(Number(systemId)),
    ]);
    return SystemMapper.toDomain(equipment, lines, criticality);
  }

  async getAllSystems(options: SystemQueryOptions = {}): Promise<System[]> {
    const includeCriticality = options.includeCriticality ?? true;
    const [page, lines] = await Promise.all([
      this.getValidated("/equipment?limit=200", equipmentPageSchema),
      this.loadLines(),
    ]);
    return Promise.all(
      page.items.map(async (item) => {
        const criticality = includeCriticality
          ? await this.loadCriticality(item.id_equipment)
          : null;
        return SystemMapper.toDomain(item, lines, criticality);
      }),
    );
  }

  private async loadLines() {
    const page = await this.getValidated(
      "/lines?limit=200",
      lineLookupPageSchema,
    );
    return page.items;
  }

  /**
   * Obtiene las lecturas más recientes de temperatura, vibración y presión y calcula la
   * criticidad. Si no hay lecturas suficientes o el rol no puede consultarlas devuelve ``null``
   * y la interfaz omite la criticidad.
   */
  private async loadCriticality(
    idEquipment: number,
  ): Promise<System["criticality"]> {
    try {
      const page = await this.getValidated(
        `/equipment/${idEquipment}/readings?limit=300`,
        equipmentReadingsPageSchema,
      );
      const latest = new Map<string, number>();
      for (const reading of page.items) {
        if (!latest.has(reading.sensor_type)) {
          latest.set(reading.sensor_type, reading.value);
        }
      }

      return evaluateSensorCriticality({
        temperature: latest.get("temperature"),
        vibration: latest.get("vibration"),
        pressure: latest.get("pressure"),
      }).criticality;
    } catch {
      return null;
    }
  }
}
