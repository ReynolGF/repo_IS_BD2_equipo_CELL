/**
 * Cálculo del reporte 04: agrega intervenciones por plan, operario y criticidad desde planes finales e incluye operarios asignados sin intervenciones en la ventana.
 */

import type {
  OperatorSeverityGroup,
  OperatorSeverityReport,
  OperatorSeverityRow,
  ReportFilter,
} from "../../domain/entities/reports";
import type { ReportGateway } from "../services/ReportGateway";
import {
  CRITICALITY_DISPLAY_ORDER,
  CRITICALITY_SORT_INDEX,
  FINAL_PLAN_STATUSES,
  asNullableDate,
  asNullableNumber,
  asNumber,
  asString,
  cutoffDate,
  formatPlanCode,
  mapCriticality,
  round1,
  tableRows,
  type LoadedPlan,
} from "./reportUtils";

function buildOperatorSeverityReport(
  inputRows: OperatorSeverityRow[],
): OperatorSeverityReport {
  const rows = [...inputRows].sort(
    (a, b) =>
      a.planId.localeCompare(b.planId, "es", { numeric: true }) ||
      CRITICALITY_SORT_INDEX[a.criticality] -
        CRITICALITY_SORT_INDEX[b.criticality] ||
      a.operatorName.localeCompare(b.operatorName, "es"),
  );

  const severityGroups: OperatorSeverityGroup[] =
    CRITICALITY_DISPLAY_ORDER.map((criticality) => {
      const operators = new Map<
        string,
        { name: string; assigned: number; completed: number }
      >();
      for (const row of rows.filter(
        (item) => item.criticality === criticality,
      )) {
        const current = operators.get(row.operatorId) ?? {
          name: row.operatorName,
          assigned: 0,
          completed: 0,
        };
        current.assigned += row.tasks;
        current.completed += row.completed;
        operators.set(row.operatorId, current);
      }
      return {
        criticality,
        operators: [...operators.values()]
          .map((operator) => ({
            ...operator,
            rate:
              operator.assigned > 0
                ? Math.round((operator.completed / operator.assigned) * 100)
                : 0,
          }))
          .sort((a, b) => a.name.localeCompare(b.name, "es")),
      };
    });

  return {
    rows,
    severityGroups,
    summary: {
      operators: new Set(rows.map((row) => row.operatorId)).size,
      assigned: rows.reduce((sum, row) => sum + row.tasks, 0),
      completed: rows.reduce((sum, row) => sum + row.completed, 0),
    },
  };
}

/**
 * Construye el reporte de desempeño por operario y criticidad.
 *
 * @param gateway - `ReportGateway`.
 * @param filter - Filtro.
 * @returns Filas por plan/operario/criticidad con `compliance` (cumplidas/intervenciones) y `taskCompliance` (tareas distintas cumplidas / tareas del plan), grupos por criticidad y resumen. Añade filas con cero intervenciones para operarios asignados a planes finales.
 */
/**
 * Alternativa para roles sin acceso a `GET /plans` (operario): usa sus planes asignados
 * (`GET /operators/me/plans`) y el reporte JSON `operator-performance` del backend por plan.
 *
 * El backend no devuelve el id del operario ni el cumplimiento por tareas distintas en ese
 * reporte, por lo que `operatorId` usa el nombre y `taskCompliance` queda en `null`.
 */
async function buildReportFromBackend(
  gateway: ReportGateway,
): Promise<OperatorSeverityReport> {
  const summaries = await gateway.loadOperatorPlanSummaries();
  const groups = await Promise.all(
    summaries.map(async (summary) => {
      const planId = String(summary.id_plan);
      const createdAt = asNullableDate(summary.creation_date);
      const planCode = formatPlanCode(planId, createdAt);
      const lineName = asString(summary.line_name, "Línea");
      const report = await gateway.fetchReport("operator-performance", {
        id_plan: planId,
      });
      return tableRows(report, "operators").map(
        (row): OperatorSeverityRow => ({
          planId,
          planCode,
          lineName,
          operatorId: asString(row.operator, "-"),
          operatorName: asString(row.operator, "-"),
          criticality: mapCriticality(row.criticality_level),
          tasks: asNumber(row.interventions),
          completed: asNumber(row.fulfilled),
          compliance: asNullableNumber(row.compliance_rate) ?? 0,
          taskCompliance: null,
        }),
      );
    }),
  );
  return buildOperatorSeverityReport(groups.flat());
}

/**
 * Construye el reporte 04 (desempeño de operarios por plan y criticidad).
 *
 * Con acceso a `GET /plans` agrega las intervenciones de los planes finales (incluyendo
 * operarios asignados sin intervenciones en la ventana). Si el rol no puede listar planes
 * (operario), usa sus planes asignados y el reporte JSON `operator-performance` del backend.
 */
export async function getOperatorSeverityReport(
  gateway: ReportGateway,
  filter: ReportFilter,
): Promise<OperatorSeverityReport> {
  const lines = filter.lineIds
    ? await gateway.resolveLines(filter.lineId, filter.lineIds)
    : await gateway.resolveLines(filter.lineId);
  if (lines.length === 0) return buildOperatorSeverityReport([]);

  const lineIds = new Set(lines.map((line) => line.id));
  const lineNames = new Map(lines.map((line) => [line.id, line.name]));
  let summaries: Awaited<ReturnType<ReportGateway["loadAllPlanSummaries"]>>;
  try {
    summaries = await gateway.loadAllPlanSummaries();
  } catch {
    return buildReportFromBackend(gateway);
  }
  const plans: LoadedPlan[] = summaries
    .filter((plan) => lineIds.has(String(plan.id_line)))
    .map((plan) => gateway.toLoadedPlan(plan, lineNames));
  if (plans.length === 0) return buildOperatorSeverityReport([]);

  const details = await gateway.loadPlanDetails(plans.map((plan) => plan.id));
  const finalPlans = plans.filter((plan) =>
    FINAL_PLAN_STATUSES.has(plan.status),
  );
  const interventionsByPlan = await gateway.loadPlanInterventions(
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
      const operatorName = asString(intervention.operator_name, "—");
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
      assignments: await gateway.loadPlanAssignments(plan.id),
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
          operatorName: asString(assignment.operator_name, "—"),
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
      compliance: row.tasks > 0 ? round1((row.completed * 100) / row.tasks) : 0,
      taskCompliance:
        totalPlanTasks > 0
          ? round1((fulfilledDistinct * 100) / totalPlanTasks)
          : null,
    };
  });
  return buildOperatorSeverityReport(rows);
}
