/**
 * Implementación de `OperatorRepository`: CRUD de usuarios operarios vía `/users`, sincronización de líneas por `/lines/{id}/operators/{id}` y cálculo de métricas de cumplimiento, planes activos y reinspecciones.
 */

import { ApiError } from "#/shared/errors/ApiError";
import { BaseHttpService } from "#/shared/http/BaseHttpService";
import type { HttpClient } from "#/shared/http/httpClient";
import type { Operator } from "../../domain/models/Operator";
import type {
  CreateOperatorCommand,
  OperatorRepository,
  UpdateOperatorCommand,
} from "../../domain/repositories/OperatorRepository";
import {
  OperatorMapper,
  type OperatorLineAPI,
  type OperatorSource,
} from "../mappers/OperatorAPI";
import {
  assignedOperatorSchema,
  operatorAssignmentListSchema,
  operatorInterventionListSchema,
  operatorLineAssignmentSchema,
  operatorLineListSchema,
  operatorLinePageSchema,
  operatorPlanPageSchema,
  operatorReinspectionPageSchema,
  operatorUserPageSchema,
  operatorUserSchema,
  planDetailTasksSchema,
} from "../schemas/operatorApi.schema";

interface OperatorSourceWithLines {
  source: OperatorSource;
  lines: OperatorLineAPI[];
}

type OperatorPlan = ReturnType<
  typeof operatorPlanPageSchema.parse
>["items"][number];

const ACTIVE_PLAN_STATUSES = new Set(["approved", "in_execution"]);

/**
 * Servicio de operarios.
 *
 * - `getAllOperators()`: para admin lista `/users?occupation=operator&limit=200`; si recibe 403 (jefe) reconstruye los operarios desde `/lines?limit=200` + `/lines/{id}/operators`. Luego consulta planes (`/plans?limit=200`), asignaciones por plan, detalle e intervenciones de los planes asignados y `GET /reinspections?limit=200` para calcular `assignedPlans`, `compliance` y `reinspections`.
 * - `createOperator()`: `POST /users` con `occupation: "operator"` y asigna líneas con `PUT /lines/{id}/operators/{id_operator}`.
 * - `updateOperator()`: busca el usuario en `/users`, aplica `PATCH /users/{id_user}` y sincroniza líneas (añade/quita).
 * - `deleteOperator()`: baja lógica con `PATCH /users/{id_user}` `{ is_active: false }`.
 * - `getOperatorById()`: filtra la lista completa devuelta por `getAllOperators()`.
 *
 * Efectos: múltiples peticiones N+1, límite de 200 en listados y primera página de reinspecciones.
 */
export class OperatorService
  extends BaseHttpService
  implements OperatorRepository
{
  constructor(http: HttpClient) {
    super(http);
  }

  async createOperator(operator: CreateOperatorCommand): Promise<Operator> {
    const created = await this.postValidated(
      "/users",
      {
        name: operator.name,
        email: operator.email,
        password: operator.password,
        occupation: "operator",
        age: operator.age,
        shift: operator.shift,
      },
      operatorUserSchema,
    );
    if (operator.lineIds && operator.lineIds.length > 0) {
      await Promise.all(
        operator.lineIds.map(async (lineId) => {
          await this.putValidated(
            `/lines/${lineId}/operators/${created.id_operator}`,
            {},
            operatorLineAssignmentSchema,
          );
        }),
      );
    }
    return this.getOperatorById(String(created.id_operator));
  }

  async updateOperator(operator: UpdateOperatorCommand): Promise<Operator> {
    const user = await this.findUser(Number(operator.id));
    const payload: {
      name?: string;
      email?: string;
      password?: string;
      age?: number;
      shift?: string;
      is_active?: boolean;
    } = {};
    if (operator.name !== undefined) payload.name = operator.name;
    if (operator.email !== undefined) payload.email = operator.email;
    if (operator.password !== undefined) payload.password = operator.password;
    if (operator.age !== undefined) payload.age = operator.age;
    if (operator.shift !== undefined) payload.shift = operator.shift;
    if (operator.isActive !== undefined) payload.is_active = operator.isActive;

    await this.patchValidated(
      `/users/${user.id_user}`,
      payload,
      operatorUserSchema,
    );

    if (operator.lineIds !== undefined) {
      await this.syncLines(user.id_operator, operator.lineIds);
    }
    return this.getOperatorById(String(user.id_operator));
  }

  async deleteOperator(operatorId: string): Promise<void> {
    const user = await this.findUser(Number(operatorId));
    await this.patchValidated(
      `/users/${user.id_user}`,
      { is_active: false },
      operatorUserSchema,
    );
  }

  async getOperatorById(operatorId: string): Promise<Operator> {
    const operators = await this.getAllOperators();
    const found = operators.find((item) => item.id === operatorId);
    if (!found) throw new Error("Operario no encontrado");
    return found;
  }

  async getAllOperators(): Promise<Operator[]> {
    const [sources, plans, reinspections] = await Promise.all([
      this.loadSources(),
      this.loadPlans(),
      this.loadReinspections(),
    ]);

    const assignments =
      plans === null ? null : await this.loadAssignments(plans);
    const compliance =
      plans === null || assignments === null
        ? null
        : await this.loadCompliance(assignments);

    return sources.map(({ source, lines }) => {
      const activePlans =
        plans === null || assignments === null
          ? 0
          : this.countActivePlans(source.id_operator, plans, assignments);
      const reinspectionCount =
        reinspections === null
          ? 0
          : (reinspections.get(source.id_operator) ?? 0);
      const complianceValue = compliance?.get(source.id_operator) ?? 0;

      return OperatorMapper.toDomain(
        source,
        lines,
        activePlans,
        complianceValue,
        reinspectionCount,
      );
    });
  }

  /** Lista operarios: por `/users` para admin y por líneas para el jefe. */
  private async loadSources(): Promise<OperatorSourceWithLines[]> {
    try {
      const page = await this.getValidated(
        "/users?occupation=operator&limit=200",
        operatorUserPageSchema,
      );
      return Promise.all(
        page.items.map(async (user) => ({
          source: {
            id_operator: user.id_operator,
            id_user: user.id_user,
            name: user.name,
            email: user.email,
            isActive: user.is_active,
            age: user.age,
            shift: user.shift,
          },
          lines: await this.loadOperatorLines(user.id_operator),
        })),
      );
    } catch (error) {
      if (!(error instanceof ApiError) || error.statusCode !== 403) throw error;
    }

    const linesPage = await this.getValidated(
      "/lines?limit=200",
      operatorLinePageSchema,
    );
    const byOperator = new Map<number, OperatorSourceWithLines>();

    await Promise.all(
      linesPage.items.map(async (line) => {
        try {
          const assignedList = await this.getValidated(
            `/lines/${line.id_line}/operators`,
            assignedOperatorSchema.array(),
          );
          for (const assigned of assignedList) {
            const entry = byOperator.get(assigned.id_operator) ?? {
              source: {
                id_operator: assigned.id_operator,
                id_user: assigned.id_user,
                name: assigned.name,
                email: "",
                isActive: assigned.is_active,
                age: null,
                shift: assigned.shift,
              },
              lines: [],
            };
            if (!entry.lines.some((item) => item.id_line === line.id_line)) {
              entry.lines.push(line);
            }
            byOperator.set(assigned.id_operator, entry);
          }
        } catch {
          // Sin permiso en esa línea: se omite sin inventar operarios.
        }
      }),
    );

    return [...byOperator.values()];
  }

  private async loadOperatorLines(
    idOperator: number,
  ): Promise<OperatorLineAPI[]> {
    try {
      return await this.getValidated(
        `/operators/${idOperator}/lines`,
        operatorLineListSchema,
      );
    } catch {
      return [];
    }
  }

  private async loadPlans(): Promise<OperatorPlan[] | null> {
    try {
      const page = await this.getValidated(
        "/plans?limit=200",
        operatorPlanPageSchema,
      );
      return page.items;
    } catch {
      return null;
    }
  }

  /** Devuelve, por operario, los planes que tiene asignados. */
  private async loadAssignments(
    plans: OperatorPlan[],
  ): Promise<Map<number, Set<number>> | null> {
    try {
      const groups = await Promise.all(
        plans.map((plan) =>
          this.getValidated(
            `/plans/${plan.id_plan}/assignments`,
            operatorAssignmentListSchema,
          ),
        ),
      );

      const byOperator = new Map<number, Set<number>>();
      for (const assignments of groups) {
        for (const assignment of assignments) {
          const planIds = byOperator.get(assignment.id_operator) ?? new Set();
          planIds.add(assignment.id_plan);
          byOperator.set(assignment.id_operator, planIds);
        }
      }
      return byOperator;
    } catch {
      return null;
    }
  }

  private async loadReinspections(): Promise<Map<number, number> | null> {
    try {
      const page = await this.getValidated(
        "/reinspections?limit=200",
        operatorReinspectionPageSchema,
      );
      const counts = new Map<number, number>();
      for (const item of page.items) {
        counts.set(item.id_operator, (counts.get(item.id_operator) ?? 0) + 1);
      }
      return counts;
    } catch {
      return null;
    }
  }

  private countActivePlans(
    idOperator: number,
    plans: OperatorPlan[],
    assignments: Map<number, Set<number>>,
  ): number {
    const planIds = assignments.get(idOperator);
    if (!planIds) return 0;
    return plans.filter(
      (plan) =>
        planIds.has(plan.id_plan) && ACTIVE_PLAN_STATUSES.has(plan.status),
    ).length;
  }

  /**
   * Cumplimiento = tareas con intervención del operario / tareas de sus planes asignados.
   * Se calcula una sola vez para todos los operarios visibles; si un operario no tiene tareas
   * asignadas o aún no hay intervenciones, su cumplimiento es 0 %.
   */
  private async loadCompliance(
    assignments: Map<number, Set<number>>,
  ): Promise<Map<number, number> | null> {
    const planIds = [
      ...new Set([...assignments.values()].flatMap((set) => [...set])),
    ];
    try {
      const details = await Promise.all(
        planIds.map(async (planId) => {
          const [detail, interventions] = await Promise.all([
            this.getValidated(`/plans/${planId}`, planDetailTasksSchema),
            this.getValidated(
              `/plans/${planId}/interventions`,
              operatorInterventionListSchema,
            ),
          ]);
          return { planId, tasks: detail.tasks, interventions };
        }),
      );

      const result = new Map<number, number>();
      for (const [idOperator, assignedPlanIds] of assignments) {
        let totalTasks = 0;
        const executed = new Set<string>();

        for (const item of details) {
          if (!assignedPlanIds.has(item.planId)) continue;
          const taskIds = new Set(item.tasks.map((task) => task.id_task));
          totalTasks += taskIds.size;
          for (const intervention of item.interventions) {
            if (
              intervention.id_operator === idOperator &&
              taskIds.has(intervention.id_task)
            ) {
              executed.add(`${item.planId}:${intervention.id_task}`);
            }
          }
        }

        result.set(
          idOperator,
          totalTasks === 0
            ? 0
            : Math.round((executed.size / totalTasks) * 100),
        );
      }
      return result;
    } catch {
      return null;
    }
  }

  private async findUser(idOperator: number) {
    const page = await this.getValidated(
      "/users?occupation=operator&limit=200",
      operatorUserPageSchema,
    );
    const user = page.items.find((item) => item.id_operator === idOperator);
    if (!user) throw new Error("Operario no encontrado");
    return user;
  }

  private async syncLines(
    idOperator: number,
    lineIds: string[],
  ): Promise<void> {
    const current = await this.loadOperatorLines(idOperator);
    const currentIds = new Set(current.map((line) => String(line.id_line)));
    const targetIds = new Set(lineIds);

    const toAdd = lineIds.filter((id) => !currentIds.has(id));
    const toRemove = current
      .map((line) => String(line.id_line))
      .filter((id) => !targetIds.has(id));

    await Promise.all([
      ...toAdd.map(async (lineId) => {
        await this.putValidated(
          `/lines/${lineId}/operators/${idOperator}`,
          {},
          operatorLineAssignmentSchema,
        );
      }),
      ...toRemove.map((lineId) =>
        this.deleteRequest(`/lines/${lineId}/operators/${idOperator}`),
      ),
    ]);
  }
}
