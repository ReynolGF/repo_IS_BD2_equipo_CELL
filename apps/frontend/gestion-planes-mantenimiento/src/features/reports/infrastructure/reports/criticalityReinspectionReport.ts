/**
 * Cálculo del reporte 06 (criticidad, cumplimiento y reinspecciones).
 *
 * - Admin y jefe (sin `filter.lineIds`): recorren planes finales, intervenciones y
 *   reinspecciones en el cliente para construir cada sección por línea (incluye cumplimiento
 *   por tipo de tarea).
 * - Técnico y operario (la sesión aporta `filter.lineIds`): consumen los tres reportes JSON
 *   del backend (`criticality-performance`, `top-non-compliance`, `reinspection-vs-shift`),
 *   que ya aplican el alcance de líneas por rol y no requieren `GET /plans`,
 *   `GET /lines/{id}/operators` ni `GET /users` (no accesibles para esos roles). En esta vía
 *   el backend no desglosa el cumplimiento por tipo de tarea, por lo que `taskTypes` queda vacío.
 */

import type { Criticality } from "#/shared/types/domain";
import type {
  CriticalityReinspectionReport,
  LineReinspectionSection,
  ReinspectionGapRow,
  ReinspectionTaskRow,
  ReportFilter,
} from "../../domain/entities/reports";
import type { ReportGateway } from "../services/ReportGateway";
import {
  CRITICALITY_DISPLAY_ORDER,
  FINAL_PLAN_STATUSES,
  asNullableDate,
  asNullableNumber,
  asNumber,
  asString,
  cutoffDate,
  describeCorrelation,
  mapCriticality,
  mapShift,
  mapShiftKey,
  mapTaskType,
  round1,
  tableRows,
  type BackendRow,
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

/**
 * Construye el reporte de criticidad, cumplimiento y reinspecciones.
 *
 * @param gateway - `ReportGateway`.
 * @param filter - Filtro.
 * @returns Secciones por línea (punta a punta calculadas en el cliente) y resumen de líneas, intervenciones y reinspecciones.
 */
function groupRowsByLine(rows: BackendRow[]): Map<string, BackendRow[]> {
  const grouped = new Map<string, BackendRow[]>();
  for (const row of rows) {
    const line = asString(row.line, "Línea");
    const list = grouped.get(line) ?? [];
    list.push(row);
    grouped.set(line, list);
  }
  return grouped;
}

/**
 * Construye el reporte 06 a partir de los reportes JSON del backend (técnico y operario).
 * El backend ya filtra por las líneas visibles del rol y calcula Pearson, ranking de
 * incumplimiento y brecha frente al turno.
 */
async function getReportFromBackend(
  gateway: ReportGateway,
  filter: ReportFilter,
): Promise<CriticalityReinspectionReport> {
  const params = filter.lineId ? { id_line: filter.lineId } : {};
  const [criticalityReport, nonComplianceReport, gapsReport] =
    await Promise.all([
      gateway.fetchReport("criticality-performance", params),
      gateway.fetchReport("top-non-compliance", params),
      gateway.fetchReport("reinspection-vs-shift", params),
    ]);

  const criticalityRows = tableRows(criticalityReport, "by_criticality");
  const correlationRows = tableRows(criticalityReport, "correlation");
  const taskRows = tableRows(nonComplianceReport, "tasks");
  const gapRows = tableRows(gapsReport, "operators");

  const tasksByLine = groupRowsByLine(taskRows);
  const gapsByLine = groupRowsByLine(gapRows);
  const correlationByLine = new Map(
    correlationRows.map((row) => [asString(row.line, "Línea"), row]),
  );

  const lineNames = new Set<string>([
    ...criticalityRows.map((row) => asString(row.line, "Línea")),
    ...correlationRows.map((row) => asString(row.line, "Línea")),
    ...tasksByLine.keys(),
    ...gapsByLine.keys(),
  ]);

  const lines: LineReinspectionSection[] = [];
  for (const lineName of [...lineNames].sort((a, b) =>
    a.localeCompare(b, "es"),
  )) {
    const stats = new Map<
      Criticality,
      { total: number; completed: number }
    >();
    for (const row of criticalityRows) {
      if (asString(row.line, "Línea") !== lineName) continue;
      const criticality = mapCriticality(row.criticality_level);
      const current = stats.get(criticality) ?? { total: 0, completed: 0 };
      current.total += asNumber(row.interventions);
      current.completed += asNumber(row.fulfilled);
      stats.set(criticality, current);
    }
    const bullets = CRITICALITY_DISPLAY_ORDER.map((criticality) => {
      const stat = stats.get(criticality) ?? { total: 0, completed: 0 };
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

    const correlationRow = correlationByLine.get(lineName);
    const coefficient = correlationRow
      ? asNullableNumber(correlationRow.coefficient)
      : null;
    const correlation = correlationRow
      ? {
          interventions: asNumber(correlationRow.interventions),
          coefficient,
          interpretation: asString(
            correlationRow.interpretation,
            describeCorrelation(coefficient),
          ),
        }
      : null;

    const tasks: ReinspectionTaskRow[] = (tasksByLine.get(lineName) ?? []).map(
      (row) => {
        const assigned = asNumber(row.interventions);
        const completedTasks = assigned - asNumber(row.non_fulfilled);
        const nonCompliance =
          asNullableNumber(row.non_compliance_rate) ??
          (assigned > 0 ? round1(100 - (completedTasks * 100) / assigned) : 0);
        return {
          taskId: asString(row.id_task),
          title: asString(row.description, "Sin descripción"),
          lineName,
          system: asString(row.system, "-"),
          type: mapTaskType(row.type),
          criticality: mapCriticality(row.criticality_level),
          authorName: asString(row.creator, "-"),
          assigned,
          completed: completedTasks,
          nonCompliance,
        };
      },
    );

    const gaps: ReinspectionGapRow[] = (gapsByLine.get(lineName) ?? []).map(
      (row) => {
        const operatorName = asString(row.operator, "-");
        const operatorRate = asNullableNumber(row.compliance_rate) ?? 0;
        const shiftAverage = asNullableNumber(row.shift_compliance_rate) ?? 0;
        const difference = asNullableNumber(row.difference);
        return {
          operatorId: `${lineName}|${operatorName}`,
          operatorName,
          shiftName: mapShift(row.shift),
          operatorRate,
          shiftAverage,
          gap: round1(Math.abs(difference ?? operatorRate - shiftAverage)),
          reinspections: asNumber(row.reinspections),
          shiftOperators: null,
        };
      },
    );

    if (total <= 0 && gaps.length === 0 && tasks.length === 0) continue;
    lines.push({
      lineId: lineName,
      lineName,
      correlation,
      total,
      completed,
      rate: total > 0 ? round1((completed * 100) / total) : 0,
      bullets,
      taskTypes: [],
      tasks,
      gaps,
    });
  }
  return buildReport(lines);
}

/**
 * Construye el reporte de criticidad, cumplimiento y reinspecciones.
 *
 * @param gateway - `ReportGateway`.
 * @param filter - Filtro (`lineId`, `days` y `lineIds` de la sesión para técnico/operario).
 * @returns Secciones por línea y resumen. Con `lineIds` delega en los reportes JSON del
 * backend; sin `lineIds` calcula en cliente desde planes e intervenciones.
 */
export async function getCriticalityReinspectionReport(
  gateway: ReportGateway,
  filter: ReportFilter,
): Promise<CriticalityReinspectionReport> {
  if (filter.lineIds) return getReportFromBackend(gateway, filter);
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
