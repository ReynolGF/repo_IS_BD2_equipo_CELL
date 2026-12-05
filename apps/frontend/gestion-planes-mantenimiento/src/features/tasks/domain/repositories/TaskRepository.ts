import type { Task } from "../models/entities/Task";
import type { CreateTaskPayload } from "./CreateTaskCommand";
import type { UpdateTaskPayload } from "./UpdateTaskCommand";

export interface TaskRepository {
  createTask(task: CreateTaskPayload): Promise<Task | null>;
  updateTask(task: UpdateTaskPayload): Promise<Task | null>;
  deleteTask(taskId: string): Promise<Task | null>;
  getTaskById(taskId: string): Promise<Task | null>;
  getAllTasks(): Promise<Task[]>;
}
