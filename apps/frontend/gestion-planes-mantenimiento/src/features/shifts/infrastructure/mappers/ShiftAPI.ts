import type { Shift } from "../../domain/models/Shift";

export const SHIFT_IDS = ["morning", "afternoon", "night"] as const;
export type ShiftId = (typeof SHIFT_IDS)[number];

export const SHIFT_NAMES: Record<ShiftId, string> = {
  morning: "Mañana",
  afternoon: "Tarde",
  night: "Noche",
};

export interface PageAPI<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

/** Línea tal como la devuelve ``GET /lines``. */
export interface ShiftLineAPI {
  id_line: number;
  name: string;
}

/** Operario tal como lo devuelve ``GET /users?occupation=operator``. */
export interface OperatorUserAPI {
  id_user: number;
  name: string;
  occupation: "operator";
  is_active: boolean;
  id_operator: number | null;
  shift: ShiftId | null;
}

/** Operario asignado a una línea tal como lo devuelve ``GET /lines/{id}/operators``. */
export interface AssignedOperatorAPI {
  id_operator: number;
  id_user: number;
  name: string;
  shift: ShiftId;
  is_active: boolean;
}

/** Operario normalizado con su turno (atributo ``shift`` del backend) y líneas. */
export interface ShiftOperatorRecord {
  id: string;
  name: string;
  shift: ShiftId;
  lineNames: string[];
}

export function isShiftId(value: unknown): value is ShiftId {
  return (
    typeof value === "string" &&
    (SHIFT_IDS as readonly string[]).includes(value)
  );
}

/**
 * Agrupa operarios por el atributo ``shift`` del backend.
 *
 * No existe una entidad Turno ni endpoints ``/shifts`` en la API: el turno es un atributo del
 * operario (morning/afternoon/night). Este mapper transforma los operarios obtenidos de la API
 * en la vista de turnos.
 */
export class ShiftMapper {
  static fromRecords(records: ShiftOperatorRecord[]): Shift[] {
    return SHIFT_IDS.flatMap((shiftId) => {
      const members = records
        .filter((record) => record.shift === shiftId)
        .sort((a, b) => a.name.localeCompare(b.name, "es"));
      if (members.length === 0) return [];

      return [
        {
          id: shiftId,
          name: SHIFT_NAMES[shiftId],
          operators: members.map((record) => ({
            id: record.id,
            name: record.name,
            compliance: null,
          })),
          lineNames: [
            ...new Set(members.flatMap((record) => record.lineNames)),
          ],
          activePlans: null,
          averageCompliance: null,
          reinspections: null,
        },
      ];
    });
  }
}
