import type {
  CriticalityReinspectionReport,
  LineReinspectionSection,
  ReportFilter,
} from "../../domain/entities/reports";
import type { ReportGateway } from "../services/ReportGateway";
import {
  FINAL_PLAN_STATUSES,
  asNullableDate,
  cutoffDate,
  mapShiftKey,
  type ShiftKey,
} from "./reportUtils";
import {
  accumulateIntervention,
  buildLineSection,
  createLineAccumulator,
  type LineAccumulator,
} from "./reinspectionAccumulator";

function buildReport(
  lines: LineReinspectionSection[],
): CriticalityReinspectionReport {
  return {
    lines,
    summary: {
      lines: lines.length,
      interventions: lines.reduce((sum, line) => sum + line.total, 0),
      reinspections: lines.reduce(
        (sum, line) =>
          sum +
          line.gaps.reduce((gapSum, gap) => gapSum + gap.reinspections, 0),
        0,
      ),
    },
  };
}

export async function getCriticalityReinspectionReport(
  gateway: ReportGateway,
  filter: ReportFilter,
): Promise<CriticalityReinspectionReport> {
  const rawLines = await gateway.resolveLines(filter.lineId);
  const lineIds = new Set(rawLines.map((line) => line.id));
  const lineNameById = new Map(rawLines.map((line) => [line.id, line.name]));
  const summaries = await gateway.loadAllPlanSummaries();
  const allPlans = summaries
    .filter((plan) => lineIds.has(String(plan.id_line)))
    .map((plan) => gateway.toLoadedPlan(plan, lineNameById));
  const finalPlans = allPlans.filter((plan) =>
    FINAL_PLAN_STATUSES.has(plan.status),
  );
  const details = await gateway.loadPlanDetails(finalPlans.map((plan) => plan.id));
  const interventionsByPlan = await gateway.loadPlanInterventions(
    finalPlans.map((plan) => plan.id),
  );

  const cutoff = cutoffDate(filter.days).getTime();
  const [operatorGroups, reinspections, globalOperatorShift] =
    await Promise.all([
      Promise.all(
        rawLines.map(async (line) => ({
          line,
          operators: await gateway.loadLineOperators(line.id),
        })),
      ),
      gateway.loadAllReinspections(),
      gateway.loadOperatorShifts(),
    ]);

  type ShiftCounts = Record<ShiftKey, number>;
  const shiftCountsByLine = new Map<string, ShiftCounts>();
  const operatorShiftByLine = new Map<string, Map<string, ShiftKey>>();
  for (const { line, operators } of operatorGroups) {
    const counts: ShiftCounts = { morning: 0, afternoon: 0, night: 0 };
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
      accumulateIntervention(acc, task, intervention);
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
    const section = buildLineSection(acc, {
      lineName,
      reinspectionCountByLineOperator,
      operatorShiftMap:
        operatorShiftByLine.get(lineName) ?? new Map<string, ShiftKey>(),
      globalOperatorShift,
      shiftCounts: shiftCountsByLine.get(lineName),
    });
    if (section) lines.push(section);
  }
  return buildReport(lines);
}
