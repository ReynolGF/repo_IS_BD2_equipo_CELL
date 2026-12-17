/**
 * Modelo de dominio de una línea de producción con sus equipos resumidos y métricas calculadas por el servicio.
 */

import type { EquipmentStatus } from "#/shared/types/domain";

/**
 * Resumen de un equipo asociado a la línea (id, nombre y estado en vocabulario de UI).
 */
export interface LineSystemSummary {
  id: string;
  name: string;
  status: EquipmentStatus;
}

/**
 * Línea de producción.
 *
 * Incluye `equipment` y `equipmentCount`; `atRiskCount`, `activePlans` y `compliance` se calculan en `LineService`/`LineMapper`.
 */
export interface Line {
  id: string;
  name: string;
  process: string;
  equipment: LineSystemSummary[];
  equipmentCount: number;
  atRiskCount: number;
  /** Planes aprobados o en ejecución de la línea. */
  activePlans: number;
  /** Intervenciones cumplidas / intervenciones registradas en la línea (0 % si no hay). */
  compliance: number;
}
