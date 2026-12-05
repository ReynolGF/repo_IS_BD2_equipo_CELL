import axiosClient from "../http/axiosClient.ts";
import type { Task } from "../../domain/models/entities/Task.ts";
import type { TaskRepository } from "../../domain/repositories/TaskRepository.ts";
import type { TaskAPI } from "../mappers/TaskAPI.ts";
import { TaskMapper } from "../mappers/TaskMapper.ts";
import type { UpdateTaskCommand } from "../../domain/repositories/UpdateTaskCommand.ts";
import type { CreateTaskCommand } from "../../domain/repositories/CreateTaskCommand.ts";

export class TaskService implements TaskRepository {
  async createTask(task: CreateTaskCommand): Promise<Task | null> {
    throw new Error("Method not implemented.");
  }
  async updateTask(task: UpdateTaskCommand): Promise<Task | null> {
    throw new Error("Method not implemented.");
  }
  async deleteTask(taskId: string): Promise<Task | null> {
    throw new Error("Method not implemented.");
  }
  async getTaskById(taskId: string): Promise<Task | null> {
    const { data } = await axiosClient.get<TaskAPI>(`/tasks/${taskId}`);
    return data;
  }
  async getAllTasks(): Promise<Task[]> {
    const { data } = await axiosClient.get<TaskAPI[]>("/tasks");
    return data.map((task: TaskAPI) => TaskMapper.toDomain(task));
  }
}
