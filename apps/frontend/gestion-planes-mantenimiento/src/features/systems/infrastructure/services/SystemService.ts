import type { System } from "../../domain/models/System";
import { evaluateSensorCriticality } from "../../domain/rules/calculateCriticality";
import type { CreateSystemCommand } from "../../domain/repositories/CreateSystemCommand";
import type { SystemRepository } from "../../domain/repositories/SystemRepository";
import type { UpdateSystemCommand } from "../../domain/repositories/UpdateSystemCommand";
import {
  SystemMapper,
  type EquipmentAPI,
  type LineLookupAPI,
} from "../mappers/SystemAPI";
import { ApiError } from "#/shared/errors/ApiError";
import { HttpClient } from "#/shared/http/httpClient.ts";

const httpClient = new HttpClient();

interface Page<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

interface ReadingAPI {
  sensor_type: "temperature" | "vibration" | "pressure";
  measured_at: string;
  value: number;
}

interface CriticalityResult {
  criticality: System["criticality"];
  note: string | null;
}

export class SystemService implements SystemRepository {
  async createSystem(system: CreateSystemCommand): Promise<System> {
    const { data } = await httpClient.post<EquipmentAPI>("/equipment", {
      name: system.name,
      description: system.description,
    });
    if (system.lineId) {
      await httpClient.put(
        `/lines/${system.lineId}/equipment/${data.id_equipment}`,
        {},
      );
    }
    return this.getSystemById(String(data.id_equipment));
  }

  async updateSystem(system: UpdateSystemCommand): Promise<System> {
    const payload: { name?: string; description?: string } = {};
    if (system.name !== undefined) payload.name = system.name;
    if (system.description !== undefined) {
      payload.description = system.description;
    }

    await httpClient.patch<EquipmentAPI>(`/equipment/${system.id}`, payload);

    if (system.lineId) {
      const { data: current } = await httpClient.get<EquipmentAPI>(
        `/equipment/${system.id}`,
      );
      const target = system.lineId;
      const currentLineIds = current.line_ids.map((id) => String(id));
      await Promise.all(
        currentLineIds
          .filter((id) => id !== target)
          .map((id) =>
            httpClient.delete(`/lines/${id}/equipment/${system.id}`),
          ),
      );
      await httpClient.put(`/lines/${target}/equipment/${system.id}`, {});
    }

    return this.getSystemById(system.id);
  }

  async deleteSystem(systemId: string): Promise<void> {
    await httpClient.delete(`/equipment/${systemId}`);
  }

  async getSystemById(systemId: string): Promise<System> {
    const [{ data: equipment }, lines, evaluation] = await Promise.all([
      httpClient.get<EquipmentAPI>(`/equipment/${systemId}`),
      this.loadLines(),
      this.loadCriticality(Number(systemId)),
    ]);
    return SystemMapper.toDomain(
      equipment,
      lines,
      evaluation.criticality,
      evaluation.note,
    );
  }

  async getAllSystems(): Promise<System[]> {
    const [{ data: page }, lines] = await Promise.all([
      httpClient.get<Page<EquipmentAPI>>("/equipment?limit=200"),
      this.loadLines(),
    ]);
    return Promise.all(
      page.items.map(async (item) => {
        const evaluation = await this.loadCriticality(item.id_equipment);
        return SystemMapper.toDomain(
          item,
          lines,
          evaluation.criticality,
          evaluation.note,
        );
      }),
    );
  }

  private async loadLines(): Promise<LineLookupAPI[]> {
    const { data } =
      await httpClient.get<Page<LineLookupAPI>>("/lines?limit=200");
    return data.items;
  }

  /**
   * Obtiene las lecturas más recientes de temperatura, vibración y presión y calcula la
   * criticidad. Si el rol no puede leer sensores o no hay lecturas, devuelve una nota explícita
   * en vez de inventar una criticidad.
   */

  private async loadCriticality(
    idEquipment: number,
  ): Promise<CriticalityResult> {
    try {
      const { data } = await httpClient.get<Page<ReadingAPI>>(
        `/equipment/${idEquipment}/readings?limit=300`,
      );
      const latest = new Map<string, number>();
      for (const reading of data.items) {
        if (!latest.has(reading.sensor_type)) {
          latest.set(reading.sensor_type, reading.value);
        }
      }

      const evaluation = evaluateSensorCriticality({
        temperature: latest.get("temperature"),
        vibration: latest.get("vibration"),
        pressure: latest.get("pressure"),
      });
      return { criticality: evaluation.criticality, note: evaluation.note };
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 403) {
        return {
          criticality: null,
          note: "Criticidad no disponible: este rol no puede consultar lecturas de sensores.",
        };
      }
      return {
        criticality: null,
        note: "Criticidad no disponible: no se pudieron consultar las lecturas de sensores.",
      };
    }
  }
}
