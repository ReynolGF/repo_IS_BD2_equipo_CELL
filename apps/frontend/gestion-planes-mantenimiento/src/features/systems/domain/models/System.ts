import type { Criticality, EquipmentStatus } from "#/shared/types/domain";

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
