import { ApiError } from "#/shared/errors/ApiError";
import { HttpClient } from "#/shared/http/httpClient";
import type { Operator } from "../../domain/models/Operator";
import type { CreateOperatorCommand } from "../../domain/repositories/CreateOperatorCommand";
import type { OperatorRepository } from "../../domain/repositories/OperatorRepository";
import type { UpdateOperatorCommand } from "../../domain/repositories/UpdateOperatorCommand";
import {
  OperatorMapper,
  type AssignedOperatorAPI,
  type OperatorAssignmentAPI,
  type OperatorLineAPI,
  type OperatorPlanAPI,
  type OperatorReinspectionAPI,
  type OperatorSource,
  type OperatorUserAPI,
} from "../mappers/OperatorAPI";

const httpClient = new HttpClient();

interface Page<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

interface PlanDetailAPI {
  tasks: Array<{ id_task: number }>;
}

interface InterventionAPI {
  id_operator: number;
  id_task: number;
}

interface ComplianceResult {
  value: number | null;
  note: string | null;
}

interface OperatorSourceWithLines {
  source: OperatorSource;
  lines: OperatorLineAPI[];
}

const ACTIVE_PLAN_STATUSES = new Set(["approved", "in_execution"]);

export class OperatorService implements OperatorRepository {
  async createOperator(operator: CreateOperatorCommand): Promise<Operator> {
    const { data } = await httpClient.post<OperatorUserAPI>("/users", {
      name: operator.name,
      email: operator.email,
      password: operator.password,
      occupation: "operator",
      age: operator.age,
      shift: operator.shift,
    });
    if (operator.lineIds && operator.lineIds.length > 0) {
      await Promise.all(
        operator.lineIds.map((lineId) =>
          httpClient.put(`/lines/${lineId}/operators/${data.id_operator}`, {}),
        ),
      );
    }
    return this.getOperatorById(String(data.id_operator));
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

    await httpClient.patch<OperatorUserAPI>(`/users/${user.id_user}`, payload);

    if (operator.lineIds !== undefined) {
      await this.syncLines(user.id_operator, operator.lineIds);
    }
    return this.getOperatorById(String(user.id_operator));
  }

  async deleteOperator(operatorId: string): Promise<void> {
    const user = await this.findUser(Number(operatorId));
    await httpClient.patch<OperatorUserAPI>(`/users/${user.id_user}`, {
      is_active: false,
    });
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
          ? null
          : this.countActivePlans(source.id_operator, plans, assignments);
      const reinspectionCount =
        reinspections === null
          ? null
          : (reinspections.get(source.id_operator) ?? 0);
      const complianceResult = compliance?.get(source.id_operator) ?? {
        value: null,
        note:
          compliance === null
            ? "No disponible: no se pudieron consultar los planes asignados."
            : "Sin tareas asignadas.",
      };

      return OperatorMapper.toDomain(
        source,
        lines,
        activePlans,
        complianceResult.value,
        complianceResult.note,
        reinspectionCount,
      );
    });
  }

  /** Lista operarios: por `/users` para admin y por líneas para el jefe. */
  private async loadSources(): Promise<OperatorSourceWithLines[]> {
    try {
      const { data } = await httpClient.get<Page<OperatorUserAPI>>(
        "/users?occupation=operator&limit=200",
      );
      return Promise.all(
        data.items.map(async (user) => ({
          source: {
            id_operator: user.id_operator,
            id_user: user.id_user,
            name: user.name,
            age: user.age,
            shift: user.shift,
          },
          lines: await this.loadOperatorLines(user.id_operator),
        })),
      );
    } catch (error) {
      if (!(error instanceof ApiError) || error.statusCode !== 403) throw error;
    }

    const { data: linesPage } =
      await httpClient.get<Page<OperatorLineAPI>>("/lines?limit=200");
    const byOperator = new Map<
      number,
      { source: OperatorSource; lines: OperatorLineAPI[] }
    >();

    await Promise.all(
      linesPage.items.map(async (line) => {
        try {
          const { data } = await httpClient.get<AssignedOperatorAPI[]>(
            `/lines/${line.id_line}/operators`,
          );
          for (const assigned of data) {
            const entry = byOperator.get(assigned.id_operator) ?? {
              source: {
                id_operator: assigned.id_operator,
                id_user: assigned.id_user,
                name: assigned.name,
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
      const { data } = await httpClient.get<OperatorLineAPI[]>(
        `/operators/${idOperator}/lines`,
      );
      return data;
    } catch {
      return [];
    }
  }

  private async loadPlans(): Promise<OperatorPlanAPI[] | null> {
    try {
      const { data } =
        await httpClient.get<Page<OperatorPlanAPI>>("/plans?limit=200");
      return data.items;
    } catch {
      return null;
    }
  }

  /** Devuelve, por operario, los planes que tiene asignados. */
  private async loadAssignments(
    plans: OperatorPlanAPI[],
  ): Promise<Map<number, Set<number>> | null> {
    try {
      const groups = await Promise.all(
        plans.map(async (plan) => {
          const { data } = await httpClient.get<OperatorAssignmentAPI[]>(
            `/plans/${plan.id_plan}/assignments`,
          );
          return data;
        }),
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
      const { data } = await httpClient.get<Page<OperatorReinspectionAPI>>(
        "/reinspections?limit=200",
      );
      const counts = new Map<number, number>();
      for (const item of data.items) {
        counts.set(item.id_operator, (counts.get(item.id_operator) ?? 0) + 1);
      }
      return counts;
    } catch {
      return null;
    }
  }

  private countActivePlans(
    idOperator: number,
    plans: OperatorPlanAPI[],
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
   * Se calcula una sola vez para todos los operarios visibles.
   */
  private async loadCompliance(
    assignments: Map<number, Set<number>>,
  ): Promise<Map<number, ComplianceResult> | null> {
    const planIds = [
      ...new Set([...assignments.values()].flatMap((set) => [...set])),
    ];
    try {
      const details = await Promise.all(
        planIds.map(async (planId) => {
          const [detail, interventions] = await Promise.all([
            httpClient.get<PlanDetailAPI>(`/plans/${planId}`),
            httpClient.get<InterventionAPI[]>(`/plans/${planId}/interventions`),
          ]);
          return {
            planId,
            tasks: detail.data.tasks,
            interventions: interventions.data,
          };
        }),
      );

      const result = new Map<number, ComplianceResult>();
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

        result.set(idOperator, {
          value:
            totalTasks === 0
              ? null
              : Math.round((executed.size / totalTasks) * 100),
          note: totalTasks === 0 ? "Sin tareas asignadas." : null,
        });
      }
      return result;
    } catch {
      return null;
    }
  }

  private async findUser(idOperator: number): Promise<OperatorUserAPI> {
    const { data } = await httpClient.get<Page<OperatorUserAPI>>(
      "/users?occupation=operator&limit=200",
    );
    const user = data.items.find((item) => item.id_operator === idOperator);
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
      ...toAdd.map((lineId) =>
        httpClient.put(`/lines/${lineId}/operators/${idOperator}`, {}),
      ),
      ...toRemove.map((lineId) =>
        httpClient.delete(`/lines/${lineId}/operators/${idOperator}`),
      ),
    ]);
  }
}
