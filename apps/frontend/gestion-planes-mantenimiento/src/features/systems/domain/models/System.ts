/**
 * Modelo de dominio de un sistema/equipo con su estado operativo, líneas asociadas y criticidad calculada.
 */

import type { Criticality, EquipmentStatus } from "#/shared/types/domain";

/**
 * Sistema o equipo de la planta.
 *
 * Un equipo puede pertenecer a varias líneas (`lineIds`/`lineNames`), pero `lineId`/`lineName` reflejan la primera. `criticality` es `null` si no hay lecturas suficientes o el rol no puede consultarlas.
 */
export interface System {
  id: string;
  name: string;
  description: string | null;
  lineId: string;
  lineName: string;
  /** Un equipo puede pertenecer a varias líneas en el backend. */
  lineIds: string[];
  lineNames: string[];
  /** Criticidad calculada con las tres lecturas de sensores; null si no se pudo calcular. */
  criticality: Criticality | null;
  status: EquipmentStatus;
  statusUpdatedAt: Date;
}
