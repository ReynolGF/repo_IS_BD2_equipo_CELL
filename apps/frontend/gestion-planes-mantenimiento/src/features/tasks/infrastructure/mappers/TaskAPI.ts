/**
 * Tipos de la respuesta de la API de tareas y de la línea mínima usada para resolver la línea del equipo.
 */

import type { Criticality, TaskType } from "#/shared/types/domain";

/** Tarea tal como la devuelve la API FastAPI. */
export interface TaskAPI {
  id_task: number;
  description: string;
  type: TaskType;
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
