import type { MaintenanceTask } from "../models/entities/MaintenanceTask";
import type { CreateMaintenanceTaskPayload } from "./CreateMaintenanceTaskPayload";

export interface MaintenanceTaskRepository {
  createMaintenanceTask(
    task: CreateMaintenanceTaskPayload,
  ): Promise<MaintenanceTask | null>;
  updateMaintenanceTask(
    task: CreateMaintenanceTaskPayload,
  ): Promise<MaintenanceTask | null>;
  deleteMaintenanceTask(taskId: string): Promise<MaintenanceTask | null>;
  getMaintenanceTaskById(taskId: string): Promise<MaintenanceTask | null>;
  getAllMaintenanceTasks(): Promise<MaintenanceTask[]>;
}
