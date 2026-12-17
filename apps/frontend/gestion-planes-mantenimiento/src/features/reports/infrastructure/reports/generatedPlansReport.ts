/**
 * Cálculo del reporte 01: consulta `line-plans` por línea y `lines-comparison` para equilibrio y sistemas; filtra por fecha de creación en cliente.
 */

import type {
  GeneratedPlanReport,
  GeneratedPlanReportRow,
  ReportFilter,
} from "../../domain/entities/reports";
import type { BackendReport } from "../mappers/ReportAPI";
import type { ReportGateway } from "../services/ReportGateway";
import {
  asBoolean,
  asNullableDate,
  asNumber,
  asString,
  cutoffDate,
  formatPlanCode,
  mapCriticality,
  mapPlanStatus,
  tableRows,
  type LineOption,
} from "./reportUtils";

interface LineReportEntry {
  line: LineOption;
  report: BackendReport;
}

function mapGeneratedPlans(
  entries: LineReportEntry[],
  comparison: BackendReport | null,
  filter: ReportFilter,
): GeneratedPlanReport {
  const balanceByPlan = new Map<string, boolean | null>();
  for (const row of tableRows(comparison, "plans")) {
    balanceByPlan.set(asString(row.id_plan), asBoolean(row.balanced));
  }

  const systemsByPlan = new Map<string, string[]>();
  for (const row of tableRows(comparison, "systems")) {
    const planId = asString(row.id_plan);
    const system = asString(row.system);
    if (!system) continue;
    const current = systemsByPlan.get(planId) ?? [];
    if (!current.includes(system)) current.push(system);
    systemsByPlan.set(planId, current);
  }

  const cutoff = cutoffDate(filter.days);
  const rows: GeneratedPlanReportRow[] = entries.flatMap(({ line, report }) =>
    tableRows(report, "plans")
      .map((row) => {
        const id = asString(row.id_plan);
        const totalTasks = asNumber(row.total_task_count);
        const systemCoverage = asNumber(row.system_coverage);
        const createdAtDate = asNullableDate(row.creation_date);
        return {
          id,
          code: formatPlanCode(id, createdAtDate),
          lineName: line.name,
          createdByName: asString(row.creator, "—"),
          createdAt: createdAtDate ?? new Date(0),
          status: mapPlanStatus(row.status),
          criticality: mapCriticality(row.criticality_level),
          preventiveShare: asNumber(row.preventive_percentage),
          correctiveShare: asNumber(row.corrective_percentage),
          predictiveShare: asNumber(row.predictive_percentage),
          systemCoverage,
          totalTasks,
          tasksCount: totalTasks,
          balance: balanceByPlan.has(id)
            ? (balanceByPlan.get(id) ?? null)
            : null,
          systems: systemsByPlan.get(id) ?? [],
        } satisfies GeneratedPlanReportRow;
      })
      .filter((row) => row.createdAt.getTime() >= cutoff.getTime()),
  );
  rows.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  const countsByLine = new Map<string, number>();
  for (const row of rows) {
    countsByLine.set(row.lineName, (countsByLine.get(row.lineName) ?? 0) + 1);
  }

  return {
    rows,
    chart: [...countsByLine.entries()].map(([label, value]) => ({
      label,
      value,
    })),
    summary: {
      plans: rows.length,
      tasks: rows.reduce((sum, row) => sum + row.tasksCount, 0),
      lines: countsByLine.size,
    },
  };
}

/**
 * Construye el reporte de planes generados.
 *
 * @param gateway - `ReportGateway`.
 * @param filter - Filtro (`lineId`, `days`).
 * @returns Filas con código, estado, criticidad, parámetros, equilibrio y sistemas; gráfico de planes por línea y resumen. El periodo `days` y los sistemas/equilibrio se resuelven en el cliente.
 */
/**
 * Construye el reporte 01 de planes generados.
 *
 * Resuelve las líneas visibles para el rol (acotadas a `filter.lineIds` cuando la sesión es
 * de técnico u operario), consulta `line-plans` por línea y `lines-comparison` para equilibrio
 * y sistemas cubiertos, y filtra por fecha de creación en el cliente.
 */
export async function getGeneratedPlansReport(
  gateway: ReportGateway,
  filter: ReportFilter,
): Promise<GeneratedPlanReport> {
  const lines = filter.lineIds
    ? await gateway.resolveLines(filter.lineId, filter.lineIds)
    : await gateway.resolveLines(filter.lineId);
  if (lines.length === 0) return mapGeneratedPlans([], null, filter);

  const comparisonQuery = filter.lineId ? { id_line: filter.lineId } : {};
  const [entries, comparison] = await Promise.all([
    Promise.all(
      lines.map(async (line) => ({
        line,
        report: await gateway.fetchReport("line-plans", { id_line: line.id }),
      })),
    ),
    gateway.fetchReport("lines-comparison", comparisonQuery).catch(() => null),
  ]);
  return mapGeneratedPlans(entries, comparison, filter);
}
