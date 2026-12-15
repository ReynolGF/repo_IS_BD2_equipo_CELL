import type { Criticality, TaskType } from "#/shared/types/domain";
import { HttpClient } from "#/shared/http/httpClient";
import type {
  CriticalityReinspectionReport,
  ExecutedTaskReport,
  ExecutedTaskReportRow,
  GeneratedPlanReport,
  LineReinspectionSection,
  LineReinspectionTaskType,
  OperatorSeverityReport,
  OperatorSeverityRow,
  PlanPerformanceReport,
  ReinspectionGapRow,
  ReinspectionTaskRow,
  ReportFilter,
  ValidatedPlanReport,
} from "../../domain/entities/reports";
import type { ReportRepository } from "../../domain/repositories/ReportRepository";
import {
  BackendReportMapper,
  asNullableDate,
  asString,
  cutoffDate,
  describeCorrelation,
  mapCriticality,
  mapShift,
  mapShiftKey,
  mapTaskType,
  round1,
  tableRows,
  toPlanInfo,
  type LineOption,
  type PlanInfo,
  type ShiftKey,
  type TechnicianOption,
} from "../mappers/BackendReportMapper";
import type {
  BackendReport,
  BackendReportKind,
  BackendReportQuery,
  LineAPI,
  LineOperatorAPI,
  PageAPI,
  ReportAssignmentAPI,
  ReportInterventionAPI,
  ReportPlanDetailAPI,
  ReportPlanSummaryAPI,
  ReportPlanTaskAPI,
  ReportReinspectionAPI,
  TechnicianUserAPI,
} from "../mappers/ReportAPI";

const httpClient = new HttpClient();

const FINAL_PLAN_STATUSES = new Set([
  "approved",
  "in_execution",
  "completed",
]);
const TASK_TYPES: TaskType[] = ["preventive", "corrective", "predictive"];
const CRITICALITY_DISPLAY_ORDER: Criticality[] = ["high", "medium", "low"];

interface LoadedPlan {
  id: string;
  lineId: string;
  lineName: string;
  createdAt: Date | null;
  createdByName: string;
  status: string;
  code: string;
}

interface TaskAggregate {
  taskId: string;
  title: string;
  type: TaskType;
  criticality: Criticality;
  equipmentName: string;
  lineName: string;
  creatorName: string;
  executions: number;
  fulfilled: number;
  lastExecutedAt: Date | null;
  planCodes: Set<string>;
}

interface LineAccumulator {
  criticality: Record<Criticality, { total: number; completed: number }>;
  types: Record<TaskType, { total: number; completed: number }>;
  tasks: Map<
    string,
    {
      taskId: string;
      title: string;
      type: TaskType;
      criticality: Criticality;
      system: string;
      authorName: string;
      assigned: number;
      completed: number;
    }
  >;
  operators: Map<
    string,
    {
      id: string;
      name: string;
      interventions: number;
      fulfilled: number;
    }
  >;
  n: number;
  sumX: number;
  sumY: number;
  sumXX: number;
  sumYY: number;
  sumXY: number;
}

function backendReportParams(query: BackendReportQuery): URLSearchParams {
  const params = new URLSearchParams({ format: "json" });
  if (query.id_line) params.set("id_line", query.id_line);
  if (query.id_plan) params.set("id_plan", query.id_plan);
  if (query.id_technician) params.set("id_technician", query.id_technician);
  if (query.limit !== undefined) params.set("limit", String(query.limit));
  if (query.only_final !== undefined) {
    params.set("only_final", String(query.only_final));
  }
  if (query.sort_by) {
    params.set("sort_by", query.sort_by);
    params.set("order", query.order ?? "asc");
  }
  return params;
}

function createLineAccumulator(): LineAccumulator {
  return {
    criticality: {
      high: { total: 0, completed: 0 },
      medium: { total: 0, completed: 0 },
      low: { total: 0, completed: 0 },
    },
    types: {
      preventive: { total: 0, completed: 0 },
      corrective: { total: 0, completed: 0 },
      predictive: { total: 0, completed: 0 },
    },
    tasks: new Map(),
    operators: new Map(),
    n: 0,
    sumX: 0,
    sumY: 0,
    sumXX: 0,
    sumYY: 0,
    sumXY: 0,
  };
}

/**
 * Servicio de reportes contra la API FastAPI (``/reports/*``).
 *
 * Los reportes están disponibles solo para administradores. Algunos cruces que el backend no
 * devuelve (criticidad por sistema, tipo de tarea, fechas, correlación) se calculan consultando
 * planes, detalles de plan, intervenciones, reinspecciones y operarios por línea.
 */
export class ReportService implements ReportRepository {
  private async fetchReport(
    kind: BackendReportKind,
    query: BackendReportQuery,
  ): Promise<BackendReport> {
    const { data } = await httpClient.get<BackendReport>(
      `/reports/${kind}?${backendReportParams(query).toString()}`,
    );
    return data;
  }

  private async getAllPages<T>(path: string, limit = 200): Promise<T[]> {
    const items: T[] = [];
    let offset = 0;
    for (let page = 0; page < 50; page += 1) {
      const separator = path.includes("?") ? "&" : "?";
      const { data } = await httpClient.get<PageAPI<T>>(
        `${path}${separator}limit=${limit}&offset=${offset}`,
      );
      items.push(...data.items);
      if (data.items.length === 0) break;
      offset += data.items.length;
      if (offset >= data.total) break;
    }
    return items;
  }

  private async loadLines(): Promise<LineOption[]> {
    const { data } = await httpClient.get<PageAPI<LineAPI>>(
      "/lines?limit=200",
    );
    return data.items.map((item) => ({
      id: String(item.id_line),
      name: item.name,
    }));
  }

  private async resolveLines(lineId: string | undefined): Promise<LineOption[]> {
    const lines = await this.loadLines();
    if (!lineId) return lines;
    const selected = lines.filter((line) => line.id === lineId);
    return selected.length > 0 ? selected : [{ id: lineId, name: lineId }];
  }

  private toLoadedPlan(
    api: ReportPlanSummaryAPI,
    lineNameById?: Map<string, string>,
  ): LoadedPlan {
    const info = toPlanInfo(api);
    return {
      id: info.id,
      lineId: info.lineId,
      lineName: lineNameById?.get(info.lineId) ?? info.lineName,
      createdAt: info.createdAt,
      createdByName: info.createdByName,
      status: asString(api.status).toLowerCase(),
      code: info.code,
    };
  }

  private async loadAllPlanSummaries(): Promise<ReportPlanSummaryAPI[]> {
    return this.getAllPages<ReportPlanSummaryAPI>("/plans");
  }

  private async loadPlanInfoMap(): Promise<Map<string, PlanInfo>> {
    const map = new Map<string, PlanInfo>();
    try {
      const summaries = await this.loadAllPlanSummaries();
      for (const summary of summaries) {
        const info = toPlanInfo(summary);
        map.set(info.id, info);
      }
    } catch {
      // Sin acceso al listado de planes no se enriquece el reporte.
    }
    return map;
  }

  private async loadPlanDetails(
    planIds: string[],
  ): Promise<Map<string, ReportPlanDetailAPI>> {
    const map = new Map<string, ReportPlanDetailAPI>();
    await Promise.all(
      planIds.map(async (id) => {
        try {
          const { data } = await httpClient.get<ReportPlanDetailAPI>(
            `/plans/${id}`,
          );
          map.set(id, data);
        } catch {
          // Sin acceso al detalle del plan: se omite el enriquecimiento.
        }
      }),
    );
    return map;
  }

  private async loadPlanInterventions(
    planIds: string[],
  ): Promise<Map<string, ReportInterventionAPI[]>> {
    const map = new Map<string, ReportInterventionAPI[]>();
    await Promise.all(
      planIds.map(async (id) => {
        try {
          const { data } = await httpClient.get<ReportInterventionAPI[]>(
            `/plans/${id}/interventions`,
          );
          map.set(id, data);
        } catch {
          // Sin acceso a intervenciones del plan: se omite.
        }
      }),
    );
    return map;
  }

  private async loadPlanAssignments(
    planId: string,
  ): Promise<ReportAssignmentAPI[]> {
    try {
      const { data } = await httpClient.get<ReportAssignmentAPI[]>(
        `/plans/${planId}/assignments`,
      );
      return data;
    } catch {
      return [];
    }
  }

  private async loadLineOperators(lineId: string): Promise<LineOperatorAPI[]> {
    try {
      const { data } = await httpClient.get<LineOperatorAPI[]>(
        `/lines/${lineId}/operators`,
      );
      return data;
    } catch {
      return [];
    }
  }

  private async loadAllReinspections(): Promise<ReportReinspectionAPI[]> {
    try {
      return await this.getAllPages<ReportReinspectionAPI>("/reinspections");
    } catch {
      return [];
    }
  }

  private async loadTechnicians(): Promise<TechnicianOption[]> {
    const users = await this.getAllPages<TechnicianUserAPI>(
      "/users?occupation=technician",
    );
    const found = new Map<string, TechnicianOption>();
    for (const user of users) {
      if (user.id_technician == null) continue;
      const id = String(user.id_technician);
      found.set(id, {
        id,
        name: asString(user.name, `Técnico #${id}`),
      });
    }
    return [...found.values()].sort((a, b) =>
      a.name.localeCompare(b.name, "es"),
    );
  }

  async getGeneratedPlans(filter: ReportFilter): Promise<GeneratedPlanReport> {
    const lines = await this.resolveLines(filter.lineId);
    if (lines.length === 0) {
      return BackendReportMapper.mapGeneratedPlans([], null, filter);
    }
    const comparisonQuery: BackendReportQuery = {
      ...(filter.lineId ? { id_line: filter.lineId } : {}),
    };
    const [entries, comparison] = await Promise.all([
      Promise.all(
        lines.map(async (line) => ({
          line,
          report: await this.fetchReport("line-plans", { id_line: line.id }),
        })),
      ),
      this.fetchReport("lines-comparison", comparisonQuery).catch(() => null),
    ]);
    return BackendReportMapper.mapGeneratedPlans(entries, comparison, filter);
  }

  async getMostExecutedTasks(
    filter: ReportFilter,
  ): Promise<ExecutedTaskReport> {
    const lines = await this.resolveLines(filter.lineId);
    if (lines.length === 0) {
      return BackendReportMapper.buildExecutedTasksReport([]);
    }
    const lineIds = new Set(lines.map((line) => line.id));
    const lineNames = new Map(lines.map((line) => [line.id, line.name]));
    const summaries = await this.loadAllPlanSummaries();
    const plans: LoadedPlan[] = summaries
      .filter((plan) => lineIds.has(String(plan.id_line)))
      .map((plan) => this.toLoadedPlan(plan, lineNames));
    const details = await this.loadPlanDetails(plans.map((plan) => plan.id));
    const finalPlans = plans.filter((plan) =>
      FINAL_PLAN_STATUSES.has(plan.status),
    );
    const interventionsByPlan = await this.loadPlanInterventions(
      finalPlans.map((plan) => plan.id),
    );
    const cutoff = cutoffDate(filter.days).getTime();

    const aggregates = new Map<string, TaskAggregate>();
    const ensure = (plan: LoadedPlan, task: ReportPlanTaskAPI) => {
      const key = `${plan.lineId}|${String(task.id_task)}`;
      const current = aggregates.get(key) ?? {
        taskId: String(task.id_task),
        title: asString(task.description, "Sin descripción"),
        type: mapTaskType(task.type),
        criticality: mapCriticality(task.criticality_level),
        equipmentName: asString(task.equipment_name, "No disponible"),
        lineName: plan.lineName,
        creatorName: asString(task.creator_name, "No disponible"),
        executions: 0,
        fulfilled: 0,
        lastExecutedAt: null,
        planCodes: new Set<string>(),
      };
      current.planCodes.add(plan.code);
      aggregates.set(key, current);
      return current;
    };

    for (const plan of plans) {
      const detail = details.get(plan.id);
      if (!detail) continue;
      for (const task of detail.tasks ?? []) ensure(plan, task);
    }

    for (const plan of finalPlans) {
      const detail = details.get(plan.id);
      if (!detail) continue;
      const tasksById = new Map(
        (detail.tasks ?? []).map((task) => [String(task.id_task), task]),
      );
      for (const intervention of interventionsByPlan.get(plan.id) ?? []) {
        const occurredAt = asNullableDate(intervention.occurred_at);
        if (!occurredAt || occurredAt.getTime() < cutoff) continue;
        const task = tasksById.get(String(intervention.id_task));
        if (!task) continue;
        const aggregate = ensure(plan, task);
        aggregate.executions += 1;
        if (intervention.result === "fulfilled") aggregate.fulfilled += 1;
        const last = aggregate.lastExecutedAt;
        if (!last || occurredAt.getTime() > last.getTime()) {
          aggregate.lastExecutedAt = occurredAt;
        }
      }
    }

    const rowsByLine = new Map<string, ExecutedTaskReportRow[]>();
    for (const aggregate of aggregates.values()) {
      if (aggregate.executions <= 0) continue;
      const row: ExecutedTaskReportRow = {
        taskId: aggregate.taskId,
        title: aggregate.title,
        type: aggregate.type,
        criticality: aggregate.criticality,
        equipmentName: aggregate.equipmentName,
        lineName: aggregate.lineName,
        creatorName: aggregate.creatorName,
        planCodes: [...aggregate.planCodes].sort((a, b) =>
          a.localeCompare(b, "es", { numeric: true }),
        ),
        lastExecutedAt: aggregate.lastExecutedAt,
        executions: aggregate.executions,
        fulfilled: aggregate.fulfilled,
        complianceRate:
          aggregate.executions > 0
            ? round1((aggregate.fulfilled * 100) / aggregate.executions)
            : null,
      };
      const list = rowsByLine.get(aggregate.lineName) ?? [];
      list.push(row);
      rowsByLine.set(aggregate.lineName, list);
    }

    const rows: ExecutedTaskReportRow[] = [];
    for (const lineRows of rowsByLine.values()) {
      lineRows.sort(
        (a, b) =>
          b.executions - a.executions || a.title.localeCompare(b.title, "es"),
      );
      rows.push(...lineRows.slice(0, 100));
    }
    return BackendReportMapper.buildExecutedTasksReport(rows);
  }

  async getValidatedPlans(filter: ReportFilter): Promise<ValidatedPlanReport> {
    const lines = await this.loadLines();
    const [technicians, planInfoById] = await Promise.all([
      this.loadTechnicians(),
      this.loadPlanInfoMap(),
    ]);
    if (technicians.length === 0) {
      return BackendReportMapper.mapValidatedPlans(
        [],
        lines,
        filter,
        planInfoById,
      );
    }
    const entries = await Promise.all(
      technicians.map(async (technician) => ({
        technician,
        report: await this.fetchReport("validated-plans", {
          id_technician: technician.id,
        }),
      })),
    );
    return BackendReportMapper.mapValidatedPlans(
      entries,
      lines,
      filter,
      planInfoById,
    );
  }

  async getOperatorSeverity(
    filter: ReportFilter,
  ): Promise<OperatorSeverityReport> {
    const lines = await this.resolveLines(filter.lineId);
    if (lines.length === 0) {
      return BackendReportMapper.buildOperatorSeverityReport([]);
    }
    const lineIds = new Set(lines.map((line) => line.id));
    const lineNames = new Map(lines.map((line) => [line.id, line.name]));
    const summaries = await this.loadAllPlanSummaries();
    const plans: LoadedPlan[] = summaries
      .filter((plan) => lineIds.has(String(plan.id_line)))
      .map((plan) => this.toLoadedPlan(plan, lineNames));
    if (plans.length === 0) {
      return BackendReportMapper.buildOperatorSeverityReport([]);
    }
    const details = await this.loadPlanDetails(plans.map((plan) => plan.id));
    const finalPlans = plans.filter((plan) =>
      FINAL_PLAN_STATUSES.has(plan.status),
    );
    const interventionsByPlan = await this.loadPlanInterventions(
      finalPlans.map((plan) => plan.id),
    );
    const cutoff = cutoffDate(filter.days).getTime();

    const rowsByKey = new Map<string, OperatorSeverityRow>();
    const fulfilledTasksByPlanOperator = new Map<string, Set<string>>();
    const tasksTotalByPlan = new Map<string, number>();
    const operatorPlanKeys = new Set<string>();

    for (const plan of finalPlans) {
      const detail = details.get(plan.id);
      if (!detail) continue;
      tasksTotalByPlan.set(plan.id, (detail.tasks ?? []).length);
      const tasksById = new Map(
        (detail.tasks ?? []).map((task) => [String(task.id_task), task]),
      );
      for (const intervention of interventionsByPlan.get(plan.id) ?? []) {
        const occurredAt = asNullableDate(intervention.occurred_at);
        if (!occurredAt || occurredAt.getTime() < cutoff) continue;
        const task = tasksById.get(String(intervention.id_task));
        if (!task) continue;
        const criticality = mapCriticality(task.criticality_level);
        const operatorId = String(intervention.id_operator);
        const operatorName = asString(
          intervention.operator_name,
          "No disponible",
        );
        const key = `${plan.id}|${operatorId}|${criticality}`;
        const current = rowsByKey.get(key) ?? {
          planId: plan.id,
          planCode: plan.code,
          lineName: plan.lineName,
          operatorId,
          operatorName,
          criticality,
          tasks: 0,
          completed: 0,
          compliance: 0,
          taskCompliance: null,
        };
        current.tasks += 1;
        if (intervention.result === "fulfilled") current.completed += 1;
        rowsByKey.set(key, current);
        operatorPlanKeys.add(`${plan.id}|${operatorId}`);
        if (intervention.result === "fulfilled") {
          const opKey = `${plan.id}|${operatorId}`;
          const set = fulfilledTasksByPlanOperator.get(opKey) ?? new Set();
          set.add(String(intervention.id_task));
          fulfilledTasksByPlanOperator.set(opKey, set);
        }
      }
    }

    const assignmentGroups = await Promise.all(
      finalPlans.map(async (plan) => ({
        plan,
        assignments: await this.loadPlanAssignments(plan.id),
      })),
    );
    for (const { plan, assignments } of assignmentGroups) {
      const detail = details.get(plan.id);
      if (!detail || assignments.length === 0) continue;
      const criticalities = [
        ...new Set(
          (detail.tasks ?? []).map((task) =>
            mapCriticality(task.criticality_level),
          ),
        ),
      ];
      if (criticalities.length === 0) continue;
      for (const assignment of assignments) {
        const operatorId = String(assignment.id_operator);
        if (operatorPlanKeys.has(`${plan.id}|${operatorId}`)) continue;
        for (const criticality of criticalities) {
          const key = `${plan.id}|${operatorId}|${criticality}`;
          rowsByKey.set(key, {
            planId: plan.id,
            planCode: plan.code,
            lineName: plan.lineName,
            operatorId,
            operatorName: asString(assignment.operator_name, "No disponible"),
            criticality,
            tasks: 0,
            completed: 0,
            compliance: 0,
            taskCompliance: null,
          });
        }
        operatorPlanKeys.add(`${plan.id}|${operatorId}`);
      }
    }

    const rows: OperatorSeverityRow[] = [...rowsByKey.values()].map((row) => {
      const totalPlanTasks = tasksTotalByPlan.get(row.planId) ?? 0;
      const fulfilledDistinct =
        fulfilledTasksByPlanOperator.get(
          `${row.planId}|${row.operatorId}`,
        )?.size ?? 0;
      return {
        ...row,
        compliance:
          row.tasks > 0 ? round1((row.completed * 100) / row.tasks) : 0,
        taskCompliance:
          totalPlanTasks > 0
            ? round1((fulfilledDistinct * 100) / totalPlanTasks)
            : null,
      };
    });
    return BackendReportMapper.buildOperatorSeverityReport(rows);
  }

  async getPlanPerformance(
    filter: ReportFilter,
  ): Promise<PlanPerformanceReport> {
    const comparison = await this.fetchReport("lines-comparison", {
      ...(filter.lineId ? { id_line: filter.lineId } : {}),
    });
    const planIds = [
      ...new Set(
        tableRows(comparison, "plans")
          .map((row) => asString(row.id_plan))
          .filter(Boolean),
      ),
    ];
    const details = await this.loadPlanDetails(planIds);
    return BackendReportMapper.mapPlanPerformance(
      comparison,
      details,
      filter.days,
    );
  }

  async getCriticalityReinspection(
    filter: ReportFilter,
  ): Promise<CriticalityReinspectionReport> {
    const rawLines = await this.resolveLines(filter.lineId);
    const lineIds = new Set(rawLines.map((line) => line.id));
    const lineNameById = new Map(rawLines.map((line) => [line.id, line.name]));
    const summaries = await this.loadAllPlanSummaries();
    const allPlans = summaries
      .filter((plan) => lineIds.has(String(plan.id_line)))
      .map((plan) => this.toLoadedPlan(plan, lineNameById));
    const finalPlans = allPlans.filter((plan) =>
      FINAL_PLAN_STATUSES.has(plan.status),
    );
    const details = await this.loadPlanDetails(finalPlans.map((plan) => plan.id));
    const interventionsByPlan = await this.loadPlanInterventions(
      finalPlans.map((plan) => plan.id),
    );

    const cutoff = cutoffDate(filter.days).getTime();
    const [operatorGroups, reinspections] = await Promise.all([
      Promise.all(
        rawLines.map(async (line) => ({
          line,
          operators: await this.loadLineOperators(line.id),
        })),
      ),
      this.loadAllReinspections(),
    ]);

    const shiftCountsByLine = new Map<string, Record<ShiftKey, number>>();
    const operatorShiftByLine = new Map<string, Map<string, ShiftKey>>();
    for (const { line, operators } of operatorGroups) {
      const counts: Record<ShiftKey, number> = {
        morning: 0,
        afternoon: 0,
        night: 0,
      };
      const byId = new Map<string, ShiftKey>();
      for (const operator of operators) {
        const shiftKey = mapShiftKey(operator.shift);
        if (!shiftKey) continue;
        byId.set(String(operator.id_operator), shiftKey);
        counts[shiftKey] += 1;
      }
      shiftCountsByLine.set(line.name, counts);
      operatorShiftByLine.set(line.name, byId);
    }

    const planLineById = new Map<string, string>();
    for (const plan of allPlans) planLineById.set(plan.id, plan.lineName);

    const lineAccByLine = new Map<string, LineAccumulator>();
    for (const plan of finalPlans) {
      const detail = details.get(plan.id);
      if (!detail) continue;
      const lineName =
        plan.lineName ||
        lineNameById.get(plan.lineId) ||
        detail.line_name ||
        "Línea";
      const acc = lineAccByLine.get(lineName) ?? createLineAccumulator();
      lineAccByLine.set(lineName, acc);
      const tasksById = new Map(
        (detail.tasks ?? []).map((task) => [String(task.id_task), task]),
      );
      for (const intervention of interventionsByPlan.get(plan.id) ?? []) {
        const occurredAt = asNullableDate(intervention.occurred_at);
        if (!occurredAt || occurredAt.getTime() < cutoff) continue;
        const task = tasksById.get(String(intervention.id_task));
        if (!task) continue;
        const criticality = mapCriticality(task.criticality_level);
        const type = mapTaskType(task.type);
        const fulfilled = intervention.result === "fulfilled";

        acc.criticality[criticality].total += 1;
        if (fulfilled) acc.criticality[criticality].completed += 1;
        acc.types[type].total += 1;
        if (fulfilled) acc.types[type].completed += 1;

        const taskId = String(task.id_task);
        const taskItem = acc.tasks.get(taskId) ?? {
          taskId,
          title: asString(task.description, "Sin descripción"),
          type,
          criticality,
          system: asString(task.equipment_name, "No disponible"),
          authorName: asString(task.creator_name, "No disponible"),
          assigned: 0,
          completed: 0,
        };
        taskItem.assigned += 1;
        if (fulfilled) taskItem.completed += 1;
        acc.tasks.set(taskId, taskItem);

        const x = criticality === "high" ? 3 : criticality === "medium" ? 2 : 1;
        const y = fulfilled ? 1 : 0;
        acc.n += 1;
        acc.sumX += x;
        acc.sumY += y;
        acc.sumXX += x * x;
        acc.sumYY += y * y;
        acc.sumXY += x * y;

        const operatorId = String(intervention.id_operator);
        const operatorName = asString(
          intervention.operator_name,
          "No disponible",
        );
        const operatorItem = acc.operators.get(operatorId) ?? {
          id: operatorId,
          name: operatorName,
          interventions: 0,
          fulfilled: 0,
        };
        operatorItem.interventions += 1;
        if (fulfilled) operatorItem.fulfilled += 1;
        acc.operators.set(operatorId, operatorItem);
      }
    }

    const reinspectionCountByLineOperator = new Map<string, number>();
    for (const item of reinspections) {
      const requestedAt = asNullableDate(item.request_date);
      if (!requestedAt || requestedAt.getTime() < cutoff) continue;
      const lineName = planLineById.get(String(item.id_plan));
      if (!lineName) continue;
      const key = `${lineName}|${item.id_operator}`;
      reinspectionCountByLineOperator.set(
        key,
        (reinspectionCountByLineOperator.get(key) ?? 0) + 1,
      );
    }

    const lines: LineReinspectionSection[] = [];
    const sortedLineNames = [...lineAccByLine.keys()].sort((a, b) =>
      a.localeCompare(b, "es"),
    );
    for (const lineName of sortedLineNames) {
      const acc = lineAccByLine.get(lineName);
      if (!acc) continue;
      const bullets = CRITICALITY_DISPLAY_ORDER.map((criticality) => {
        const stat = acc.criticality[criticality];
        return {
          criticality,
          total: stat.total,
          completed: stat.completed,
          rate:
            stat.total > 0 ? round1((stat.completed * 100) / stat.total) : 0,
        };
      });
      const total = bullets.reduce((sum, item) => sum + item.total, 0);
      const completed = bullets.reduce((sum, item) => sum + item.completed, 0);
      const taskTypes: LineReinspectionTaskType[] = TASK_TYPES.map((type) => {
        const stat = acc.types[type];
        return {
          type,
          total: stat.total,
          completed: stat.completed,
          rate:
            stat.total > 0 ? round1((stat.completed * 100) / stat.total) : 0,
        };
      }).filter((item) => item.total > 0);
      const tasks: ReinspectionTaskRow[] = [...acc.tasks.values()]
        .map((item) => ({
          taskId: item.taskId,
          title: item.title,
          lineName,
          system: item.system,
          type: item.type,
          criticality: item.criticality,
          authorName: item.authorName,
          assigned: item.assigned,
          completed: item.completed,
          nonCompliance: round1(
            100 - (item.completed * 100) / item.assigned,
          ),
        }))
        .sort(
          (a, b) =>
            b.nonCompliance - a.nonCompliance ||
            b.assigned - a.assigned ||
            a.taskId.localeCompare(b.taskId, "es", { numeric: true }),
        )
        .slice(0, 10);

      let coefficient: number | null = null;
      if (acc.n > 0) {
        const numerator = acc.n * acc.sumXY - acc.sumX * acc.sumY;
        const denominator = Math.sqrt(
          (acc.n * acc.sumXX - acc.sumX * acc.sumX) *
            (acc.n * acc.sumYY - acc.sumY * acc.sumY),
        );
        coefficient =
          denominator > 0
            ? Math.round((numerator / denominator) * 1000) / 1000
            : null;
      }
      const correlation =
        acc.n > 0
          ? {
              interventions: acc.n,
              coefficient,
              interpretation: describeCorrelation(coefficient),
            }
          : null;

      const operatorShiftMap =
        operatorShiftByLine.get(lineName) ?? new Map<string, ShiftKey>();
      const shiftCounts = shiftCountsByLine.get(lineName);
      const gaps: ReinspectionGapRow[] = [];
      for (const operator of acc.operators.values()) {
        const reinspectionCount =
          reinspectionCountByLineOperator.get(`${lineName}|${operator.id}`) ??
          0;
        if (reinspectionCount <= 0) continue;
        const shiftKey = operatorShiftMap.get(operator.id) ?? null;
        const operatorRate =
          operator.interventions > 0
            ? round1((operator.fulfilled * 100) / operator.interventions)
            : 0;
        let shiftInterventions = 0;
        let shiftFulfilled = 0;
        if (shiftKey) {
          for (const other of acc.operators.values()) {
            const otherShift = operatorShiftMap.get(other.id) ?? null;
            if (otherShift === shiftKey) {
              shiftInterventions += other.interventions;
              shiftFulfilled += other.fulfilled;
            }
          }
        }
        const shiftAverage =
          shiftInterventions > 0
            ? round1((shiftFulfilled * 100) / shiftInterventions)
            : 0;
        const difference = round1(operatorRate - shiftAverage);
        gaps.push({
          operatorId: `${lineName}|${operator.name}`,
          operatorName: operator.name,
          shiftName: shiftKey ? mapShift(shiftKey) : "No disponible",
          operatorRate,
          shiftAverage,
          gap: round1(Math.abs(difference)),
          reinspections: reinspectionCount,
          shiftOperators: shiftKey
            ? (shiftCounts?.[shiftKey] ?? null)
            : null,
        });
      }
      gaps.sort((a, b) => a.operatorName.localeCompare(b.operatorName, "es"));

      if (total <= 0 && gaps.length === 0 && tasks.length === 0) continue;
      lines.push({
        lineId: lineName,
        lineName,
        correlation,
        total,
        completed,
        rate: total > 0 ? round1((completed * 100) / total) : 0,
        bullets,
        taskTypes,
        tasks,
        gaps,
      });
    }
    return BackendReportMapper.buildCriticalityReinspectionReport(lines);
  }
}
