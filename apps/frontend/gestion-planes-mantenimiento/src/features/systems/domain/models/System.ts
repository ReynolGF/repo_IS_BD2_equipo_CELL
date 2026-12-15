import type { Criticality } from "#/features/tasks/domain/models/Criticality";
import type { SystemStatus } from "./SystemStatus";

export interface System {
  id: string;
  name: string;
  /** El backend no guarda un código de equipo. */
  code: string | null;
  lineId: string;
  lineName: string;
  /** Un equipo puede pertenecer a varias líneas en el backend. */
  lineIds: string[];
  lineNames: string[];
  /** Criticidad calculada con las tres lecturas de sensores; null si no se pudo calcular. */
  criticality: Criticality | null;
  /** Explica por qué la criticidad no está disponible, sin inventar valores. */
  criticalityNote: string | null;
  status: SystemStatus;
  statusUpdatedAt: Date;
}
