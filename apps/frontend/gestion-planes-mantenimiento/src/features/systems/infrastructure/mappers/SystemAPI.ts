/**
 * Mapper de la respuesta de `/equipment` al modelo `System`, resolviendo nombres de línea y traduciendo el estado operativo.
 */

import type { System } from "../../domain/models/System";

/** Equipo tal como lo devuelve ``GET /equipment``. */
export interface EquipmentAPI {
  id_equipment: number;
  name: string;
  description: string | null;
  operational_status:
    | "operational"
    | "under_maintenance"
    | "faulty"
    | "stopped";
  status_date: string;
  line_ids: number[];
}

/** Línea mínima para resolver ``line_ids`` a nombres reales. */
export interface LineLookupAPI {
  id_line: number;
  name: string;
}

const statusMap: Record<
  EquipmentAPI["operational_status"],
  System["status"]
> = {
  operational: "operative",
  under_maintenance: "in-risk",
  faulty: "in-risk",
  stopped: "stoped",
};

/**
 * Convierte un equipo del backend al modelo ``System`` del frontend.
 *
 * La criticidad se calcula en el servicio con las lecturas de sensores. Los nombres de línea se
 * resuelven con ``GET /lines`` usando los ``line_ids`` reales.
 */
export class SystemMapper {
  static toDomain(
    api: EquipmentAPI,
    lines: LineLookupAPI[],
    criticality: System["criticality"] = null,
  ): System {
    const lineIds = api.line_ids.map((id) => String(id));
    const lineNames = lineIds
      .map((id) => lines.find((line) => String(line.id_line) === id)?.name)
      .filter((name): name is string => Boolean(name));

    return {
      id: String(api.id_equipment),
      name: api.name,
      description: api.description,
      lineId: lineIds[0] ?? "",
      lineName: lineNames.length > 0 ? lineNames.join(", ") : "Sin línea asignada",
      lineIds,
      lineNames,
      criticality,
      status: statusMap[api.operational_status],
      statusUpdatedAt: new Date(api.status_date),
    };
  }
}
