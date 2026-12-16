/**
 * Mapper de usuario operario + líneas + métricas al modelo `Operator`, con etiquetas de turno en español.
 */

import type { Operator } from "../../domain/models/Operator";

/**
 * Turnos aceptados por la API (`morning`, `afternoon`, `night`).
 */
export type ShiftAPI = "morning" | "afternoon" | "night";

/**
 * Línea mínima de un operario (`id_line`, `name`).
 */
export interface OperatorLineAPI {
  id_line: number;
  name: string;
}

/**
 * Datos normalizados de origen de un operario.
 */
export interface OperatorSource {
  id_operator: number;
  id_user: number;
  name: string;
  email: string;
  isActive: boolean;
  age: number | null;
  shift: ShiftAPI;
}

const SHIFT_LABELS: Record<ShiftAPI, string> = {
  morning: "Mañana",
  afternoon: "Tarde",
  night: "Noche",
};

/**
 * Mapper que construye `Operator` a partir de la fuente, sus líneas y métricas calculadas.
 */
export class OperatorMapper {
  static toDomain(
    source: OperatorSource,
    lines: OperatorLineAPI[],
    activePlans: number,
    compliance: number,
    reinspections: number,
  ): Operator {
    return {
      id: String(source.id_operator),
      name: source.name,
      email: source.email,
      isActive: source.isActive,
      age: source.age,
      shiftId: source.shift,
      shiftName: SHIFT_LABELS[source.shift],
      lineIds: lines.map((line) => String(line.id_line)),
      lineNames: lines.map((line) => line.name),
      compliance,
      assignedPlans: activePlans,
      reinspections,
    };
  }
}
