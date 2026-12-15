import type { TaskRepository } from "../../domain/repositories/TaskRepository.ts";
import { type TaskAPI, type TaskLineAPI } from "../mappers/TaskAPI.ts";
import { TaskMapper } from "../mappers/TaskMapper.ts";
import type { UpdateTaskCommand } from "../../domain/repositories/UpdateTaskCommand.ts";
import type { CreateTaskCommand } from "../../domain/repositories/CreateTaskCommand.ts";

import type { Task } from "../../domain/models/entities/Task.ts";
import { ApiError } from "#/shared/errors/ApiError";
import { HttpClient } from "#/shared/http/httpClient.ts";

const httpClient = new HttpClient();

interface Page<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

interface PlanAPI {
  id_plan: number;
}

interface PlanDetailAPI {
  id_plan: number;
  tasks: TaskAPI[];
}

interface InterventionAPI {
  id_task: number;
}

interface TaskMetrics {
  usage: Map<number, number>;
  executions: Map<number, number>;
}

function composeDescription(title?: string, description?: string): string {
  const cleanTitle = title?.trim() ?? "";
  const cleanDescription = description?.trim() ?? "";
  if (cleanTitle && cleanDescription && cleanTitle !== cleanDescription) {
    return `${cleanTitle}\n${cleanDescription}`;
  }
  return cleanDescription || cleanTitle;
}

export class TaskService implements TaskRepository {
  async createTask(task: CreateTaskCommand): Promise<Task> {
    const { data } = await httpClient.post<TaskAPI>("/tasks", {
      description: composeDescription(task.title, task.description),
      type: task.type,
      criticality_level: task.criticality,
      id_equipment: Number(task.systemId),
    });
    return this.getTaskById(String(data.id_task));
  }

  async updateTask(task: UpdateTaskCommand): Promise<Task> {
    const payload: {
      description?: string;
      type?: Task["type"];
      criticality_level?: Task["criticality"];
      id_equipment?: number;
    } = {};

    if (task.description !== undefined || task.title !== undefined) {
      payload.description = composeDescription(task.title, task.description);
    }

    if (task.type !== undefined) payload.type = task.type;

    if (task.criticality !== undefined) {
      payload.criticality_level = task.criticality;
    }

    if (task.systemId !== undefined) {
      payload.id_equipment = Number(task.systemId);
    }

    const { data } = await httpClient.patch<TaskAPI>(
      `/tasks/${task.id}`,
      payload,
    );

    return this.getTaskById(String(data.id_task));
  }

  async deleteTask(taskId: string): Promise<void> {
    await httpClient.delete(`/tasks/${taskId}`);
  }

  async getTaskById(taskId: string): Promise<Task> {
    const { data: task } = await httpClient.get<TaskAPI>(`/tasks/${taskId}`);

    const [line, metrics] = await Promise.all([
      this.findLineForEquipment(task.id_equipment),
      this.loadMetrics(),
    ]);

    return TaskMapper.toDomain(
      task,
      line,
      metrics === null ? null : (metrics.usage.get(task.id_task) ?? 0),
      metrics === null ? null : (metrics.executions.get(task.id_task) ?? 0),
    );
  }

  async getAllTasks(): Promise<Task[]> {
    const [{ data: linesPage }, metrics, authorizedLineIds] = await Promise.all(
      [
        httpClient.get<Page<TaskLineAPI>>("/lines?limit=200"),
        this.loadMetrics(),
        this.loadAuthorizedLineIds(),
      ],
    );
    const lines =
      authorizedLineIds === null
        ? linesPage.items
        : linesPage.items.filter((line) => authorizedLineIds.has(line.id_line));

    const groups = await Promise.all(
      lines.map(async (line) => {
        try {
          const { data } = await httpClient.get<Page<TaskAPI>>(
            `/lines/${line.id_line}/tasks?limit=200`,
          );
          return data.items.map((task) =>
            TaskMapper.toDomain(
              task,
              line,
              metrics === null ? null : (metrics.usage.get(task.id_task) ?? 0),
              metrics === null
                ? null
                : (metrics.executions.get(task.id_task) ?? 0),
            ),
          );
        } catch (error) {
          // Un técnico solo puede leer las tareas de sus líneas autorizadas.
          if (
            error instanceof ApiError &&
            (error.statusCode === 403 || error.statusCode === 404)
          ) {
            return [];
          }
          throw error;
        }
      }),
    );

    const seen = new Set<string>();

    return groups.flat().filter((task) => {
      if (seen.has(task.id)) return false;
      seen.add(task.id);
      return true;
    });
  }

  private async findLineForEquipment(
    idEquipment: number,
  ): Promise<TaskLineAPI | null> {
    const { data } =
      await httpClient.get<Page<TaskLineAPI>>("/lines?limit=200");
    return (
      data.items.find((line) =>
        line.equipment.some(
          (equipment) => equipment.id_equipment === idEquipment,
        ),
      ) ?? null
    );
  }

  /** Líneas autorizadas del técnico; ``null`` para roles que ven todas. */
  private async loadAuthorizedLineIds(): Promise<Set<number> | null> {
    try {
      const { data } = await httpClient.get<Array<{ id_line: number }>>(
        "/technicians/me/authorizations",
      );
      return new Set(data.map((item) => item.id_line));
    } catch {
      return null;
    }
  }

  /**
   * Cuenta en cuántos planes aparece cada tarea y cuántas intervenciones tiene.
   *
   * Si el usuario no puede consultar planes se devuelve ``null`` para mostrar “No disponible”;
   * si puede y no hay planes, los mapas quedan vacíos y los conteos son ``0``.
   */

  private async loadMetrics(): Promise<TaskMetrics | null> {
    try {
      const { data } = await httpClient.get<Page<PlanAPI>>("/plans?limit=200");
      const usage = new Map<number, number>();
      const executions = new Map<number, number>();

      await Promise.all(
        data.items.map(async (plan) => {
          const [detail, interventions] = await Promise.allSettled([
            httpClient.get<PlanDetailAPI>(`/plans/${plan.id_plan}`),
            httpClient.get<InterventionAPI[]>(
              `/plans/${plan.id_plan}/interventions`,
            ),
          ]);

          if (detail.status === "fulfilled") {
            for (const task of detail.value.data.tasks) {
              usage.set(task.id_task, (usage.get(task.id_task) ?? 0) + 1);
            }
          }
          if (interventions.status === "fulfilled") {
            for (const intervention of interventions.value.data) {
              executions.set(
                intervention.id_task,
                (executions.get(intervention.id_task) ?? 0) + 1,
              );
            }
          }
        }),
      );

      return { usage, executions };
    } catch {
      return null;
    }
  }
}
