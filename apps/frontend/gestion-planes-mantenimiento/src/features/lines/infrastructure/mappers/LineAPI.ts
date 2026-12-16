/**
 * Mapper de la respuesta de `/lines` al modelo `Line` de dominio; traduce `production_process` a `process` y los estados operativos del backend a `EquipmentStatus`.
 */

import type { Line } from "../../domain/models/Line";

/** Equipo tal como lo devuelve el backend dentro de una línea. */
interface LineEquipmentAPI {
  id_equipment: number;
  name: string;
  description: string | null;
  operational_status:
    | "operational"
    | "under_maintenance"
    | "faulty"
    | "stopped";
  status_date: string;
}

/** Línea tal como la devuelve ``GET /lines``. */
export interface LineAPI {
  id_line: number;
  name: string;
  production_process: string;
  equipment: LineEquipmentAPI[];
}

const statusMap: Record<
  LineEquipmentAPI["operational_status"],
  Line["equipment"][number]["status"]
> = {
  operational: "operative",
  under_maintenance: "in-risk",
  faulty: "in-risk",
  stopped: "stoped",
};

/** Convierte la respuesta de la API al modelo de dominio del frontend. */
export class LineMapper {
  static toDomain(api: LineAPI, activePlans = 0, compliance = 0): Line {
    const equipment = api.equipment.map((item) => ({
      id: String(item.id_equipment),
      name: item.name,
      status: statusMap[item.operational_status],
    }));

    return {
      id: String(api.id_line),
      name: api.name,
      process: api.production_process,
      equipment,
      equipmentCount: equipment.length,
      atRiskCount: equipment.filter(
        (item) => item.status === "in-risk" || item.status === "stoped",
      ).length,
      activePlans,
      compliance,
    };
  }
}
