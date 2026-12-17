/**
 * Casos de uso del catálogo de tareas con validación Zod en creación y actualización.
 */

import { validateSchema } from "#/shared/validations/validateSchema";
import type { Task } from "../domain/models/entities/Task";
import type { TaskRepository } from "../domain/repositories/TaskRepository";
import {
  createTaskSchema,
  updateTaskSchema,
  type CreateTaskDto,
  type UpdateTaskDto,
} from "./schemas/task.schemas";

/**
 * Crea los casos de uso de tareas.
 *
 * @param repository - `TaskRepository`.
 * @returns `getTasks`, `getTask`, `createTask`, `updateTask` y `deleteTask`.
 */
export function createTaskUseCases(repository: TaskRepository) {
  return {
    getTasks: (): Promise<Task[]> => repository.getAllTasks(),
    getTask: (taskId: string): Promise<Task> => repository.getTaskById(taskId),
    createTask: (task: CreateTaskDto): Promise<Task> =>
      repository.createTask(validateSchema(createTaskSchema, task)),
    updateTask: (task: UpdateTaskDto): Promise<Task> =>
      repository.updateTask(validateSchema(updateTaskSchema, task)),
    deleteTask: (taskId: string): Promise<void> =>
      repository.deleteTask(taskId),
  };
}
