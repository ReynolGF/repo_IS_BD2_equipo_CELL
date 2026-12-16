/**
 * Mapper de la tarea de la API al modelo `Task`, fijando `title`, `duration` y `createdAt` en `null` y adjuntando métricas calculadas.
 */

import type { Task } from "../../domain/models/entities/Task";
import type { TaskAPI, TaskLineAPI } from "./TaskAPI";

/**
 * Mapper de tareas.
 *
 * `toDomain(api, line, usageCount, timesExecuted)` traduce la tarea, resuelve su línea a partir de la línea que contiene el equipo y conserva los identificadores como cadenas.
 */
export class TaskMapper {
  static toDomain(
    api: TaskAPI,
    line: TaskLineAPI | null = null,
    usageCount: number | null = null,
    timesExecuted: number | null = null,
  ): Task {
    return {
      id: String(api.id_task),
      // El backend no tiene título: la descripción es el texto principal.
      title: null,
      description: api.description,
      systemId: String(api.id_equipment),
      systemName: api.equipment_name,
      lineId: line ? String(line.id_line) : "",
      lineName: line?.name ?? "",
      type: api.type,
      criticality: api.criticality_level,
      createdById: String(api.id_creator_technician),
      createdByName: api.creator_name,
      duration: null,
      timesExecuted,
      createdAt: null,
      usageCount,
    };
  }
}
