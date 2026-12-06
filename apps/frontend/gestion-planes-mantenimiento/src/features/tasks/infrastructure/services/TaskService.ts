import httpClient from "../http/httpClient.ts";
import type { TaskRepository } from "../../domain/repositories/TaskRepository.ts";
import type { TaskAPI } from "../mappers/TaskAPI.ts";
import { TaskMapper } from "../mappers/TaskMapper.ts";
import type { UpdateTaskCommand } from "../../domain/repositories/UpdateTaskCommand.ts";
import type { CreateTaskCommand } from "../../domain/repositories/CreateTaskCommand.ts";

export class TaskService implements TaskRepository {
  async createTask(
    task: CreateTaskCommand,
  ): Promise<TaskAPI | null | undefined> {
    try {
      const { data } = await httpClient.post<TaskAPI>("/tasks", task);
      if (data === null) {
        throw new Error("create task devolvio null");
      }
      if (data === undefined)
        throw new Error("create task devolvio undefinded");
      return data;
    } catch (err) {
      console.log(err);
    }
  }
  async updateTask(task: UpdateTaskCommand): Promise<TaskAPI> {
    throw new Error("Method not implemented.");
  }
  async deleteTask(taskId: string): Promise<void> {
    try {
      httpClient.delete<{ id: string }>(`tasks/${taskId}`);
    } catch (err) {
      console.log(err);
    }
  }
  async getTaskById(taskId: string): Promise<TaskAPI> {
    const { data } = await httpClient.get<TaskAPI>(`/tasks/${taskId}`);
    return data;
  }
  async getAllTasks(): Promise<TaskAPI[]> {
    const { data } = await httpClient.get<TaskAPI[]>("/tasks");
    return data.map((task: TaskAPI) => TaskMapper.toDomain(task));
  }
}
