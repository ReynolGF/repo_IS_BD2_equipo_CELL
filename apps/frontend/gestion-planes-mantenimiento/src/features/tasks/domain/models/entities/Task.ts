import type { MaintenanceType } from "../MaintenanceType";
import type { Criticality } from "../Criticality";

export interface Task {
  /** El backend no guarda un título separado; se usa la descripción. */
  title: string | null;
  id: string;
  description: string;
  systemId: string;
  systemName: string;
  lineId: string;
  lineName: string;
  type: MaintenanceType;
  criticality: Criticality;
  createdById: string;
  createdByName: string;
  /** El backend no guarda duración en la tarea. */
  duration: number | null;
  /** Se calcula con las intervenciones registradas. */
  timesExecuted: number | null;
  /** El backend no guarda fecha de creación de la tarea. */
  createdAt: Date | null;
  /** Se calcula con los planes que incluyen la tarea. */
  usageCount: number | null;
}
