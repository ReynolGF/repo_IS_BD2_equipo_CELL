/**
 * Modelo de dominio de una tarea de mantenimiento con campos derivados o no soportados por el backend.
 */

import type { Criticality, TaskType } from "#/shared/types/domain";

/**
 * Tarea del catálogo.
 *
 * `title`, `duration` y `createdAt` son `null` porque el backend no los almacena; `usageCount` y `timesExecuted` se calculan en `TaskService` a partir de planes e intervenciones.
 */
export interface Task {
  /** El backend no guarda un título separado; se usa la descripción. */
  title: string | null;
  id: string;
  description: string;
  systemId: string;
  systemName: string;
  lineId: string;
  lineName: string;
  type: TaskType;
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
