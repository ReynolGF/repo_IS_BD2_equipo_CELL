import type { Criticality } from "#/shared/types/domain";
import type { MaintenanceType } from "../../domain/models/MaintenanceType";

/** Tarea tal como la devuelve la API FastAPI. */
export interface TaskAPI {
  id_task: number;
  description: string;
  type: MaintenanceType;
  criticality_level: Criticality;
  id_equipment: number;
  equipment_name: string;
  id_creator_technician: number;
  creator_name: string;
}

/** Línea mínima para resolver la línea real del equipo. */
export interface TaskLineAPI {
  id_line: number;
  name: string;
  equipment: Array<{ id_equipment: number }>;
}
