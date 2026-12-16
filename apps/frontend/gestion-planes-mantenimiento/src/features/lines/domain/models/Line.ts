import type { EquipmentStatus } from "#/shared/types/domain";

export interface LineSystemSummary {
  id: string;
  name: string;
  status: EquipmentStatus;
}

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
