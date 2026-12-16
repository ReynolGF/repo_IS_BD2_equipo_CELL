import { CRITICALITY_LABELS } from "#/shared/types/domain";
import type { Criticality, TaskType } from "#/shared/types/domain";
import type {
  EquipmentSeverityCounts,
  ExecutedTaskReport,
  ExecutedTaskReportRow,
  ReportFilter,
} from "../../domain/entities/reports";
import type { ReportPlanTaskAPI } from "../mappers/ReportAPI";
import type { ReportGateway } from "../services/ReportGateway";
import {
  CRITICALITY_DISPLAY_ORDER,
  FINAL_PLAN_STATUSES,
  asNullableDate,
  asString,
  cutoffDate,
  mapCriticality,
  mapTaskType,
  round1,
  type LoadedPlan,
} from "./reportUtils";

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

const MAX_ROWS_PER_LINE = 100;

function buildExecutedTasksReport(
  inputRows: ExecutedTaskReportRow[],
): ExecutedTaskReport {
  const rows = [...inputRows].sort(
    (a, b) =>
      b.executions - a.executions || a.title.localeCompare(b.title, "es"),
  );

  const equipmentMap = new Map<
    string,
    { name: string; lineName: string; counts: EquipmentSeverityCounts }
  >();
  for (const row of rows) {
    const key = `${row.lineName}|${row.equipmentName}`;
    const current = equipmentMap.get(key) ?? {
      name: row.equipmentName,
      lineName: row.lineName,
      counts: { high: 0, medium: 0, low: 0 },
    };
    current.counts[row.criticality] += row.executions;
    equipmentMap.set(key, current);
  }
  const equipment = [...equipmentMap.values()].sort(
    (a, b) =>
      b.counts.high +
        b.counts.medium +
        b.counts.low -
        (a.counts.high + a.counts.medium + a.counts.low) ||
      a.name.localeCompare(b.name, "es"),
  );

  const chart = CRITICALITY_DISPLAY_ORDER.map((criticality) => ({
    label: CRITICALITY_LABELS[criticality],
    value: rows
      .filter((row) => row.criticality === criticality)
      .reduce((sum, row) => sum + row.executions, 0),
  }));

  return {
    rows,
    chart,
    equipment,
    summary: {
      tasks: rows.length,
      executions: rows.reduce((sum, row) => sum + row.executions, 0),
      systems: equipmentMap.size,
    },
  };
}

export async function getMostExecutedTasksReport(
  gateway: ReportGateway,
  filter: ReportFilter,
): Promise<ExecutedTaskReport> {
  const lines = await gateway.resolveLines(filter.lineId);
  if (lines.length === 0) return buildExecutedTasksReport([]);

  const lineIds = new Set(lines.map((line) => line.id));
  const lineNames = new Map(lines.map((line) => [line.id, line.name]));
  const summaries = await gateway.loadAllPlanSummaries();
  const plans: LoadedPlan[] = summaries
    .filter((plan) => lineIds.has(String(plan.id_line)))
    .map((plan) => gateway.toLoadedPlan(plan, lineNames));
  const details = await gateway.loadPlanDetails(plans.map((plan) => plan.id));
  const finalPlans = plans.filter((plan) =>
    FINAL_PLAN_STATUSES.has(plan.status),
  );
  const interventionsByPlan = await gateway.loadPlanInterventions(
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
      equipmentName: asString(task.equipment_name, "—"),
      lineName: plan.lineName,
      creatorName: asString(task.creator_name, "—"),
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
    rows.push(...lineRows.slice(0, MAX_ROWS_PER_LINE));
  }
  return buildExecutedTasksReport(rows);
}
