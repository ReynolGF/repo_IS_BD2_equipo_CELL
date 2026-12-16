import { validateSchema } from "#/shared/validations/validateSchema";
import type { Task } from "../domain/models/entities/Task";
import type { TaskRepository } from "../domain/repositories/TaskRepository";
import {
  createTaskSchema,
  updateTaskSchema,
  type CreateTaskDto,
  type UpdateTaskDto,
} from "./schemas/task.schemas";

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
