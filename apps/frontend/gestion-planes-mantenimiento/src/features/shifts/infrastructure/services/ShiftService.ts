/**
 * Implementación de `ShiftRepository`: reconstruye los turnos consultando líneas, operarios de línea, usuarios operarios (solo admin) y calculando métricas desde planes, asignaciones, intervenciones y reinspecciones.
 */

import { BaseHttpService } from "#/shared/http/BaseHttpService";
import type { HttpClient } from "#/shared/http/httpClient";
import type { Shift } from "../../domain/models/Shift";
import type { ShiftRepository } from "../../domain/repositories/ShiftRepository";
import {
  ShiftMapper,
  isShiftId,
  type ShiftId,
  type ShiftOperatorMetrics,
  type ShiftOperatorRecord,
} from "../mappers/ShiftAPI";
import {
  shiftAssignedOperatorListSchema,
  shiftAssignmentListSchema,
  shiftInterventionListSchema,
  shiftLinePageSchema,
  shiftOperatorUserPageSchema,
  shiftPlanDetailSchema,
  shiftPlanPageSchema,
  shiftReinspectionPageSchema,
} from "../schemas/shiftApi.schema";

interface MutableShiftOperator {
  id: string;
  name: string;
  shift: ShiftId;
  lineNames: string[];
}

const ACTIVE_PLAN_STATUSES = new Set(["approved", "in_execution"]);

/**
 * Obtiene los turnos a partir del atributo ``shift`` de los operarios.
 *
 * El backend no expone ``/shifts``: el turno vive en ``operator.shift``. Se consultan las líneas
 * y sus operarios (``GET /lines`` + ``GET /lines/{id}/operators``, válido para administrador y
 * jefe de planta) y, cuando el rol puede listar usuarios, se completa con
 * ``GET /users?occupation=operator``. Los planes activos, el cumplimiento y las reinspecciones
 * se calculan con los planes, asignaciones, intervenciones y reinspecciones del backend.
 */
export class ShiftService extends BaseHttpService implements ShiftRepository {
  constructor(http: HttpClient) {
    super(http);
  }

  async getAllShifts(): Promise<Shift[]> {
    const linesPage = await this.getValidated(
      "/lines?limit=200",
      shiftLinePageSchema,
    );

    const [lineOperators, adminOperators] = await Promise.all([
      Promise.all(
        linesPage.items.map(async (line) => {
          try {
            const operators = await this.getValidated(
              `/lines/${line.id_line}/operators`,
              shiftAssignedOperatorListSchema,
            );
            return operators.map((operator) => ({
              operator,
              lineName: line.name,
            }));
          } catch {
            // Un rol sin permiso sobre operarios de línea no puede consultarlos.
            return [];
          }
        }),
      ),
      this.loadAdminOperators(),
    ]);

    const records = new Map<string, MutableShiftOperator>();
    const add = (
      id: number | string | null | undefined,
      name: string,
      shift: unknown,
      lineName?: string,
    ) => {
      const key = id == null ? "" : String(id);
      if (!key || !isShiftId(shift)) return;
      const current = records.get(key) ?? {
        id: key,
        name: name.trim() || `Operario #${key}`,
        shift,
        lineNames: [],
      };
      if (lineName && !current.lineNames.includes(lineName)) {
        current.lineNames.push(lineName);
      }
      records.set(key, current);
    };

    for (const { operator, lineName } of lineOperators.flat()) {
      add(operator.id_operator, operator.name, operator.shift, lineName);
    }
    for (const user of adminOperators) {
      add(user.id_operator, user.name, user.shift);
    }

    const source: ShiftOperatorRecord[] = [...records.values()];
    const metrics = await this.loadOperatorMetrics(source);
    return ShiftMapper.fromRecords(source, metrics);
  }

  /** ``GET /users?occupation=operator`` solo está disponible para administradores. */
  private async loadAdminOperators() {
    try {
      const page = await this.getValidated(
        "/users?occupation=operator&limit=200",
        shiftOperatorUserPageSchema,
      );
      return page.items;
    } catch {
      return [];
    }
  }

  /**
   * Calcula por operario sus planes activos, su cumplimiento y sus reinspecciones.
   *
   * El cumplimiento replica el de la vista de operarios: tareas con intervención del operario
   * sobre el total de tareas de sus planes asignados (0 % si no tiene tareas asignadas o aún no
   * hay intervenciones).
   */
  private async loadOperatorMetrics(
    operators: ShiftOperatorRecord[],
  ): Promise<Map<string, ShiftOperatorMetrics>> {
    const metrics = new Map<string, ShiftOperatorMetrics>();
    if (operators.length === 0) return metrics;

    const operatorIds = new Set(operators.map((operator) => operator.id));
    const plans = await this.loadPlans();

    const [details, interventionsByPlan, assignmentsByPlan, reinspections] =
      await Promise.all([
        Promise.all(
          plans.map(async (plan) => ({
            planId: plan.id_plan,
            detail: await this.loadPlanDetail(plan.id_plan),
          })),
        ),
        Promise.all(
          plans.map(async (plan) => ({
            planId: plan.id_plan,
            interventions: await this.loadPlanInterventions(plan.id_plan),
          })),
        ),
        Promise.all(
          plans.map(async (plan) => ({
            planId: plan.id_plan,
            assignments: await this.loadPlanAssignments(plan.id_plan),
          })),
        ),
        this.loadAllReinspections(),
      ]);

    const activePlanIdsByOperator = new Map<string, Set<number>>();
    const assignedPlanIdsByOperator = new Map<string, Set<number>>();
    for (const { planId, assignments } of assignmentsByPlan) {
      const plan = plans.find((item) => item.id_plan === planId);
      if (!plan) continue;
      for (const assignment of assignments) {
        const operatorId = String(assignment.id_operator);
        if (!operatorIds.has(operatorId)) continue;
        const assigned = assignedPlanIdsByOperator.get(operatorId) ?? new Set();
        assigned.add(planId);
        assignedPlanIdsByOperator.set(operatorId, assigned);
        if (ACTIVE_PLAN_STATUSES.has(plan.status)) {
          const active = activePlanIdsByOperator.get(operatorId) ?? new Set();
          active.add(planId);
          activePlanIdsByOperator.set(operatorId, active);
        }
      }
    }

    const reinspectionCounts = new Map<string, number>();
    for (const item of reinspections) {
      const operatorId = String(item.id_operator);
      if (!operatorIds.has(operatorId)) continue;
      reinspectionCounts.set(
        operatorId,
        (reinspectionCounts.get(operatorId) ?? 0) + 1,
      );
    }

    const detailByPlan = new Map(
      details.map((item) => [item.planId, item.detail]),
    );
    const interventionsMap = new Map(
      interventionsByPlan.map((item) => [item.planId, item.interventions]),
    );

    for (const operator of operators) {
      const assignedPlanIds =
        assignedPlanIdsByOperator.get(operator.id) ?? new Set<number>();
      let totalTasks = 0;
      const executed = new Set<string>();

      for (const planId of assignedPlanIds) {
        const detail = detailByPlan.get(planId);
        if (!detail) continue;
        const taskIds = new Set(detail.tasks.map((task) => task.id_task));
        totalTasks += taskIds.size;
        for (const intervention of interventionsMap.get(planId) ?? []) {
          if (
            String(intervention.id_operator) === operator.id &&
            taskIds.has(intervention.id_task)
          ) {
            executed.add(`${planId}:${intervention.id_task}`);
          }
        }
      }

      metrics.set(operator.id, {
        compliance:
          totalTasks > 0 ? Math.round((executed.size / totalTasks) * 100) : 0,
        activePlanIds: [...(activePlanIdsByOperator.get(operator.id) ?? [])],
        reinspections: reinspectionCounts.get(operator.id) ?? 0,
      });
    }
    return metrics;
  }

  private async loadPlans() {
    try {
      const page = await this.getValidated(
        "/plans?limit=200",
        shiftPlanPageSchema,
      );
      return page.items;
    } catch {
      return [];
    }
  }

  private async loadPlanDetail(planId: number) {
    try {
      return await this.getValidated(
        `/plans/${planId}`,
        shiftPlanDetailSchema,
      );
    } catch {
      return null;
    }
  }

  private async loadPlanInterventions(planId: number) {
    try {
      return await this.getValidated(
        `/plans/${planId}/interventions`,
        shiftInterventionListSchema,
      );
    } catch {
      return [];
    }
  }

  private async loadPlanAssignments(planId: number) {
    try {
      return await this.getValidated(
        `/plans/${planId}/assignments`,
        shiftAssignmentListSchema,
      );
    } catch {
      return [];
    }
  }

  private async loadAllReinspections() {
    const items: Array<{ id_operator: number }> = [];
    try {
      let offset = 0;
      for (let page = 0; page < 50; page += 1) {
        const parsed = await this.getValidated(
          `/reinspections?limit=200&offset=${offset}`,
          shiftReinspectionPageSchema,
        );
        items.push(...parsed.items);
        if (parsed.items.length === 0) break;
        offset += parsed.items.length;
        if (offset >= parsed.total) break;
      }
    } catch {
      return items;
    }
    return items;
  }
}
