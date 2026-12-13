import type { TaskRepository } from "../../domain/repositories/TaskRepository.ts";
import type { TaskAPI } from "../mappers/TaskAPI.ts";
import { TaskMapper } from "../mappers/TaskMapper.ts";
import type { UpdateTaskCommand } from "../../domain/repositories/UpdateTaskCommand.ts";
import type { CreateTaskCommand } from "../../domain/repositories/CreateTaskCommand.ts";

import type { Task } from "../../domain/models/entities/Task.ts";
import { HttpClient } from "#/shared/http/httpClient.ts";

const httpClient = new HttpClient();

export class TaskService implements TaskRepository {
  async createTask(task: CreateTaskCommand): Promise<Task> {
    const { data } = await httpClient.post<TaskAPI>("/tasks", task);
    return data;
  }
  async updateTask(task: UpdateTaskCommand): Promise<Task> {
    const { data } = await httpClient.put<TaskAPI>("/tasks", task);
    return data;
  }
  async deleteTask(taskId: string): Promise<void> {
    await httpClient.delete<{ id: string }>(`tasks/${taskId}`);
  }
  async getTaskById(taskId: string): Promise<Task> {
    const { data } = await httpClient.get<TaskAPI>(`/tasks/${taskId}`);
    return data;
  }
  async getAllTasks(): Promise<Task[]> {
    const { data } = await httpClient.get<TaskAPI[]>("/tasks");
    return data.map((task: TaskAPI) => TaskMapper.toDomain(task));
  }
}
