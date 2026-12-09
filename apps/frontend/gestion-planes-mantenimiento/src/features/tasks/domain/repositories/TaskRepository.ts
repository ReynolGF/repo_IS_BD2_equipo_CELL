import type { Task } from "../models/entities/Task";
import type { CreateTaskCommand } from "./CreateTaskCommand";
import type { UpdateTaskCommand } from "./UpdateTaskCommand";

export interface TaskRepository {
  createTask(task: CreateTaskCommand): Promise<Task>;
  updateTask(task: UpdateTaskCommand): Promise<Task>;
  deleteTask(taskId: string): Promise<void>;
  getTaskById(taskId: string): Promise<Task>;
  getAllTasks(): Promise<Task[]>;
}
