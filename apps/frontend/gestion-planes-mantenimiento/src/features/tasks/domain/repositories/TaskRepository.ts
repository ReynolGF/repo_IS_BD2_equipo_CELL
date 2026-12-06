import type { TaskAPI } from "../../infrastructure/mappers/TaskAPI";
import type { CreateTaskCommand } from "./CreateTaskCommand";
import type { UpdateTaskCommand } from "./UpdateTaskCommand";

export interface TaskRepository {
  createTask(task: CreateTaskCommand): Promise<TaskAPI>;
  updateTask(task: UpdateTaskCommand): Promise<TaskAPI>;
  deleteTask(taskId: string): Promise<void>;
  getTaskById(taskId: string): Promise<TaskAPI>;
  getAllTasks(): Promise<TaskAPI[]>;
}
