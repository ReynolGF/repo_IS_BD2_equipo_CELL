import type { Criticality, TaskType } from "#/shared/types/domain";
import type { Task } from "../models/entities/Task";

export interface CreateTaskCommand {
  description: string;
  systemId: string;
  type: TaskType;
  criticality: Criticality;
}

export interface UpdateTaskCommand {
  id: string;
  description?: string;
  systemId?: string;
  type?: TaskType;
  criticality?: Criticality;
}

export interface TaskRepository {
  createTask(task: CreateTaskCommand): Promise<Task>;
  updateTask(task: UpdateTaskCommand): Promise<Task>;
  deleteTask(taskId: string): Promise<void>;
  getTaskById(taskId: string): Promise<Task>;
  getAllTasks(): Promise<Task[]>;
}
