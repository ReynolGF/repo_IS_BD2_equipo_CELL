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
 * ``code`` y ``criticality`` no existen en la API, así que quedan en ``null`` y la interfaz
 * muestra el aviso correspondiente. Los nombres de línea se resuelven con ``GET /lines`` usando
 * los ``line_ids`` reales.
 */
export class SystemMapper {
  static toDomain(
    api: EquipmentAPI,
    lines: LineLookupAPI[],
    criticality: System["criticality"] = null,
    criticalityNote: string | null = null,
  ): System {
    const lineIds = api.line_ids.map((id) => String(id));
    const lineNames = lineIds
      .map((id) => lines.find((line) => String(line.id_line) === id)?.name)
      .filter((name): name is string => Boolean(name));

    return {
      id: String(api.id_equipment),
      name: api.name,
      code: null,
      lineId: lineIds[0] ?? "",
      lineName: lineNames.length > 0 ? lineNames.join(", ") : "Sin línea asignada",
      lineIds,
      lineNames,
      criticality,
      criticalityNote,
      status: statusMap[api.operational_status],
      statusUpdatedAt: new Date(api.status_date),
    };
  }
}
