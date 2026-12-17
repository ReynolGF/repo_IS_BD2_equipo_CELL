/**
 * Puerto de dominio para el CRUD de tareas.
 */

import type { Criticality, TaskType } from "#/shared/types/domain";
import type { Task } from "../models/entities/Task";

/**
 * Comando de creación de tarea (`description`, `systemId`, `type`, `criticality`).
 */
export interface CreateTaskCommand {
  description: string;
  systemId: string;
  type: TaskType;
  criticality: Criticality;
}

/**
 * Comando de actualización de tarea (`id` y campos opcionales).
 */
export interface UpdateTaskCommand {
  id: string;
  description?: string;
  systemId?: string;
  type?: TaskType;
  criticality?: Criticality;
}

/**
 * Contrato del repositorio de tareas.
 */
export interface TaskRepository {
  createTask(task: CreateTaskCommand): Promise<Task>;
  updateTask(task: UpdateTaskCommand): Promise<Task>;
  deleteTask(taskId: string): Promise<void>;
  getTaskById(taskId: string): Promise<Task>;
  getAllTasks(): Promise<Task[]>;
}
