/**
 * Agrupación de operarios por turno (`morning`, `afternoon`, `night`) y cálculo de métricas del turno; documenta que no existe `/shifts` en la API.
 */

import type { Shift } from "../../domain/models/Shift";

const SHIFT_IDS = ["morning", "afternoon", "night"] as const;
/**
 * Identificadores de turno válidos (`morning`, `afternoon`, `night`).
 */
export type ShiftId = (typeof SHIFT_IDS)[number];

const SHIFT_NAMES: Record<ShiftId, string> = {
  morning: "Mañana",
  afternoon: "Tarde",
  night: "Noche",
};

/** Operario normalizado con su turno (atributo ``shift`` del backend) y líneas. */
export interface ShiftOperatorRecord {
  id: string;
  name: string;
  shift: ShiftId;
  lineNames: string[];
}

/** Métricas calculadas desde planes, intervenciones y reinspecciones para un operario. */
export interface ShiftOperatorMetrics {
  /** Tareas con intervención del operario / tareas de sus planes asignados. */
  compliance: number;
  /** Planes aprobados o en ejecución asignados al operario. */
  activePlanIds: number[];
  /** Reinspecciones registradas a nombre del operario. */
  reinspections: number;
}

const EMPTY_METRICS: ShiftOperatorMetrics = {
  compliance: 0,
  activePlanIds: [],
  reinspections: 0,
};

/**
 * Type guard que comprueba si un valor es un `ShiftId` válido.
 */
export function isShiftId(value: unknown): value is ShiftId {
  return SHIFT_IDS.some((shiftId) => shiftId === value);
}

/**
 * Agrupa operarios por el atributo ``shift`` del backend.
 *
 * No existe una entidad Turno ni endpoints ``/shifts`` en la API: el turno es un atributo del
 * operario (morning/afternoon/night). El servicio obtiene los operarios de usuarios y líneas y
 * calcula sus métricas desde planes, intervenciones y reinspecciones.
 */
export class ShiftMapper {
  static fromRecords(
    records: ShiftOperatorRecord[],
    metricsByOperator: Map<string, ShiftOperatorMetrics> = new Map(),
  ): Shift[] {
    return SHIFT_IDS.flatMap((shiftId) => {
      const members = records
        .filter((record) => record.shift === shiftId)
        .sort((a, b) => a.name.localeCompare(b.name, "es"));
      if (members.length === 0) return [];

      const memberMetrics = members.map((member) => ({
        member,
        metrics: metricsByOperator.get(member.id) ?? EMPTY_METRICS,
      }));
      const activePlanIds = new Set(
        memberMetrics.flatMap((item) => item.metrics.activePlanIds),
      );
      const averageCompliance = Math.round(
        memberMetrics.reduce(
          (sum, item) => sum + item.metrics.compliance,
          0,
        ) / memberMetrics.length,
      );
      const reinspections = memberMetrics.reduce(
        (sum, item) => sum + item.metrics.reinspections,
        0,
      );

      return [
        {
          id: shiftId,
          name: SHIFT_NAMES[shiftId],
          operators: memberMetrics.map(({ member, metrics }) => ({
            id: member.id,
            name: member.name,
            compliance: metrics.compliance,
          })),
          lineNames: [
            ...new Set(members.flatMap((record) => record.lineNames)),
          ],
          activePlans: activePlanIds.size,
          averageCompliance,
          reinspections,
        },
      ];
    });
  }
}
