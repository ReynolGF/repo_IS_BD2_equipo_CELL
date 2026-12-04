import axiosClient from "../http/axiosClient.ts";
import type { Task } from "../../domain/models/entities/Task.ts";
import type { TaskRepository } from "../../domain/repositories/TaskRepository.ts";
import type { TaskAPI } from "../mappers/TaskAPI.ts";
import { TaskMapper } from "../mappers/TaskMapper.ts";
import type { UpdateTaskPayload } from "../../domain/repositories/UpdateTaskPayload.ts";
import type { CreateTaskPayload } from "../../domain/repositories/CreateTaskPayload.ts";

const databaseTasks: Task[] = [
  {
    id: "1",
    name: "Revisión de motor",
    line: "Línea 1",
    system: "Motor principal",
    type: "Preventivo",
    severity: "Alta",
    author: "Juan Pérez",
    timesExecuted: 5,
    duration: 30,
  },
  {
    id: "2",
    name: "Cambio de aceite",
    line: "Línea 2",
    system: "Sistema hidráulico",
    type: "Correctivo",
    severity: "Media",
    author: "María López",
    timesExecuted: 3,
    duration: 45,
  },
  {
    id: "3",
    name: "Inspección de frenos",
    line: "Línea 1",
    system: "Sistema de frenos",
    type: "Predictivo",
    severity: "Baja",
    author: "Carlos García",
    timesExecuted: 2,
    duration: 20,
  },
  {
    id: "4",
    name: "Ajuste de válvulas",
    line: "Línea 3",
    system: "Motor auxiliar",
    type: "Preventivo",
    severity: "Alta",
    author: "Ana Martínez",
    timesExecuted: 4,
    duration: 25,
  },
  {
    id: "5",
    name: "Reemplazo de filtros",
    line: "Línea 2",
    system: "Sistema de filtración",
    type: "Correctivo",
    severity: "Media",
    author: "Luis Fernández",
    timesExecuted: 6,
    duration: 35,
  },
];

export class TaskService implements TaskRepository {
  async createTask(task: CreateTaskPayload): Promise<Task | null> {
    throw new Error("Method not implemented.");
  }
  async updateTask(task: UpdateTaskPayload): Promise<Task | null> {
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
