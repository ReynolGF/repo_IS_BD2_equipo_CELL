/**
 * Implementación de `TaskRepository`: CRUD de tareas y enriquecimiento con línea, usos en planes y veces ejecutada.
 */

import { ApiError } from "#/shared/errors/ApiError";
import { BaseHttpService } from "#/shared/http/BaseHttpService";
import type { HttpClient } from "#/shared/http/httpClient";
import type { Task } from "../../domain/models/entities/Task";
import type {
  CreateTaskCommand,
  TaskRepository,
  UpdateTaskCommand,
} from "../../domain/repositories/TaskRepository";
import { TaskMapper } from "../mappers/TaskMapper";
import {
  authorizationListSchema,
  interventionListSchema,
  planDetailSchema,
  planPageSchema,
  taskApiSchema,
  taskLinePageSchema,
  taskPageSchema,
} from "../schemas/taskApi.schema";

interface TaskMetrics {
  usage: Map<number, number>;
  executions: Map<number, number>;
}

/**
 * Servicio de tareas.
 *
 * - `getAllTasks()`: lista las líneas visibles (`GET /lines?limit=200`), filtra por las líneas autorizadas del técnico (`GET /technicians/me/authorizations`, si falla no filtra) y consulta `GET /lines/{id}/tasks?limit=200` por línea, ignorando 403/404. No usa `GET /tasks` (que en el backend solo devuelve las tareas propias del técnico).
 * - `loadMetrics()`: recorre `GET /plans?limit=200` y, por cada plan, `GET /plans/{id}` y `GET /plans/{id}/interventions` para contar usos y ejecuciones por tarea; si no hay acceso devuelve `null`.
 * - `createTask`/`updateTask`: envían `id_equipment`, `criticality_level`, etc. y recargan la tarea con contexto.
 * - `deleteTask`: `DELETE /tasks/{id}`.
 *
 * Efectos: numerosas peticiones por plan (N+1) y listados limitados a 200.
 */
export class TaskService extends BaseHttpService implements TaskRepository {
  constructor(http: HttpClient) {
    super(http);
  }

  async createTask(task: CreateTaskCommand): Promise<Task> {
    const created = await this.postValidated(
      "/tasks",
      {
        description: task.description,
        type: task.type,
        criticality_level: task.criticality,
        id_equipment: Number(task.systemId),
      },
      taskApiSchema,
    );
    return this.getTaskById(String(created.id_task));
  }

  async updateTask(task: UpdateTaskCommand): Promise<Task> {
    const payload: {
      description?: string;
      type?: Task["type"];
      criticality_level?: Task["criticality"];
      id_equipment?: number;
    } = {};

    if (task.description !== undefined) payload.description = task.description;
    if (task.type !== undefined) payload.type = task.type;
    if (task.criticality !== undefined) {
      payload.criticality_level = task.criticality;
    }
    if (task.systemId !== undefined) {
      payload.id_equipment = Number(task.systemId);
    }

    const updated = await this.patchValidated(
      `/tasks/${task.id}`,
      payload,
      taskApiSchema,
    );
    return this.getTaskById(String(updated.id_task));
  }

  async deleteTask(taskId: string): Promise<void> {
    await this.deleteRequest(`/tasks/${taskId}`);
  }

  async getTaskById(taskId: string): Promise<Task> {
    const task = await this.getValidated(`/tasks/${taskId}`, taskApiSchema);
    const [line, metrics] = await Promise.all([
      this.findLineForEquipment(task.id_equipment),
      this.loadMetrics(),
    ]);
    return this.toTaskWithContext(task, line, metrics);
  }

  private async findLineForEquipment(idEquipment: number) {
    const page = await this.getValidated("/lines?limit=200", taskLinePageSchema);
    return (
      page.items.find((line) =>
        line.equipment.some(
          (equipment) => equipment.id_equipment === idEquipment,
        ),
      ) ?? null
    );
  }

  async getAllTasks(): Promise<Task[]> {
    const [linesPage, metrics, authorizedLineIds] = await Promise.all([
      this.getValidated("/lines?limit=200", taskLinePageSchema),
      this.loadMetrics(),
      this.loadAuthorizedLineIds(),
    ]);
    const visibleLines =
      authorizedLineIds === null
        ? linesPage.items
        : linesPage.items.filter((line) =>
            authorizedLineIds.has(line.id_line),
          );

    const groups = await Promise.all(
      visibleLines.map(async (line) => {
        try {
          const page = await this.getValidated(
            `/lines/${line.id_line}/tasks?limit=200`,
            taskPageSchema,
          );
          return page.items.map((task) =>
            TaskMapper.toDomain(
              task,
              line,
              this.metricValue(metrics, task.id_task, "usage"),
              this.metricValue(metrics, task.id_task, "executions"),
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

  private toTaskWithContext(
    task: Awaited<ReturnType<typeof taskApiSchema.parse>>,
    line: Awaited<ReturnType<typeof taskLinePageSchema.parse>>["items"][number] | null,
    metrics: TaskMetrics | null,
  ): Task {
    return TaskMapper.toDomain(
      task,
      line,
      this.metricValue(metrics, task.id_task, "usage"),
      this.metricValue(metrics, task.id_task, "executions"),
    );
  }

  private metricValue(
    metrics: TaskMetrics | null,
    taskId: number,
    kind: keyof TaskMetrics,
  ): number | null {
    return metrics === null ? null : (metrics[kind].get(taskId) ?? 0);
  }

  /** Líneas autorizadas del técnico; ``null`` para roles que ven todas. */
  private async loadAuthorizedLineIds(): Promise<Set<number> | null> {
    try {
      const items = await this.getValidated(
        "/technicians/me/authorizations",
        authorizationListSchema,
      );
      return new Set(items.map((item) => item.id_line));
    } catch {
      return null;
    }
  }

  /**
   * Cuenta en cuántos planes aparece cada tarea y cuántas intervenciones tiene.
   *
   * Si el usuario no puede consultar planes se devuelve ``null`` y la interfaz muestra ``0``;
   * si puede y no hay planes, los mapas quedan vacíos y los conteos son ``0``.
   */
  private async loadMetrics(): Promise<TaskMetrics | null> {
    try {
      const plansPage = await this.getValidated(
        "/plans?limit=200",
        planPageSchema,
      );
      const usage = new Map<number, number>();
      const executions = new Map<number, number>();

      await Promise.all(
        plansPage.items.map(async (plan) => {
          const [detail, interventions] = await Promise.allSettled([
            this.getValidated(
              `/plans/${plan.id_plan}`,
              planDetailSchema,
            ),
            this.getValidated(
              `/plans/${plan.id_plan}/interventions`,
              interventionListSchema,
            ),
          ]);

          if (detail.status === "fulfilled") {
            for (const task of detail.value.tasks) {
              usage.set(task.id_task, (usage.get(task.id_task) ?? 0) + 1);
            }
          }
          if (interventions.status === "fulfilled") {
            for (const intervention of interventions.value) {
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
