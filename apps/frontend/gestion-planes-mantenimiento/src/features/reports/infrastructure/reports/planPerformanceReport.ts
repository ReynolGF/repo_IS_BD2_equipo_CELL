/**
 * Cálculo del reporte 05: usa `lines-comparison` del backend y el detalle de cada plan para desglosar tareas por sistema y criticidad, mezcla real y motivos de desequilibrio.
 */

import type {
  EquipmentSeverityCounts,
  PlanPerformancePlan,
  PlanPerformanceReport,
  PlanPerformanceRow,
  ReportDays,
  ReportFilter,
} from "../../domain/entities/reports";
import type { BackendReport, ReportPlanDetailAPI } from "../mappers/ReportAPI";
import type { ReportGateway } from "../services/ReportGateway";
import {
  asNullableDate,
  asNullableNumber,
  asNumber,
  asString,
  cutoffDate,
  formatPlanCode,
  mapCriticality,
  mapPlanStatus,
  tableRows,
} from "./reportUtils";

function mapPlanPerformance(
  comparison: BackendReport,
  details?: Map<string, ReportPlanDetailAPI>,
  filterDays?: ReportDays,
): PlanPerformanceReport {
  const systemsByPlan = new Map<string, Map<string, number>>();
  for (const row of tableRows(comparison, "systems")) {
    const planId = asString(row.id_plan);
    const system = asString(row.system, "—");
    const tasks = asNumber(row.tasks);
    const current = systemsByPlan.get(planId) ?? new Map<string, number>();
    current.set(system, (current.get(system) ?? 0) + tasks);
    systemsByPlan.set(planId, current);
  }

  const cutoff =
    filterDays !== undefined ? cutoffDate(filterDays).getTime() : null;
  const plans: PlanPerformancePlan[] = [];
  const detailRows: PlanPerformanceRow[] = [];

  for (const row of tableRows(comparison, "plans")) {
    const id = asString(row.id_plan);
    const detail = details?.get(id);
    const createdAt = detail ? asNullableDate(detail.creation_date) : null;
    if (cutoff !== null && createdAt && createdAt.getTime() < cutoff) continue;

    const low = asNumber(row.low);
    const medium = asNumber(row.medium);
    const high = asNumber(row.high);
    const total = low + medium + high;
    if (total <= 0) continue;

    const lineName = asString(row.line ?? detail?.line_name, "Línea");
    const code = detail ? formatPlanCode(id, createdAt) : `Plan #${id}`;

    let systemEntries: Array<{
      name: string;
      tasks: number;
      counts: EquipmentSeverityCounts | null;
    }> = [];
    if (detail) {
      const grouped = new Map<string, EquipmentSeverityCounts>();
      for (const task of detail.tasks ?? []) {
        const system = asString(task.equipment_name, "—");
        const counts = grouped.get(system) ?? { high: 0, medium: 0, low: 0 };
        counts[mapCriticality(task.criticality_level)] += 1;
        grouped.set(system, counts);
      }
      systemEntries = [...grouped.entries()]
        .map(([name, counts]) => ({
          name,
          counts,
          tasks: counts.high + counts.medium + counts.low,
        }))
        .sort(
          (a, b) => b.tasks - a.tasks || a.name.localeCompare(b.name, "es"),
        );
    }
    if (systemEntries.length === 0) {
      systemEntries = [...(systemsByPlan.get(id) ?? new Map<string, number>())]
        .map(([name, tasks]) => ({ name, tasks, counts: null }))
        .sort(
          (a, b) => b.tasks - a.tasks || a.name.localeCompare(b.name, "es"),
        );
    }

    plans.push({
      id,
      code,
      name: null,
      lineName,
      status: mapPlanStatus(row.status ?? detail?.status),
      createdAt,
      createdByName: detail ? asString(detail.creator_name, "—") : null,
      reasons: asString(row.reasons)
        .split(";")
        .map((reason) => reason.trim())
        .filter(Boolean),
      systemsCovered: asNullableNumber(row.systems_covered),
      systemsCoverageRequested: asNullableNumber(row.system_coverage),
      total,
      systems: systemEntries.map((system) => ({
        name: system.name,
        counts: system.counts,
      })),
      mix: [
        { type: "preventive", value: asNumber(row.preventive_real) },
        { type: "corrective", value: asNumber(row.corrective_real) },
        { type: "predictive", value: asNumber(row.predictive_real) },
      ],
      systemShare: systemEntries.map((system) => ({
        name: system.name,
        value: system.tasks,
      })),
    });
    for (const system of systemEntries) {
      detailRows.push({
        planId: id,
        planCode: code,
        lineName,
        systemName: system.name,
        tasks: system.tasks,
        counts: system.counts,
      });
    }
  }

  return {
    plans,
    rows: detailRows,
    summary: {
      plans: plans.length,
      tasks: plans.reduce((sum, plan) => sum + plan.total, 0),
      systems: new Set(
        plans.flatMap((plan) => plan.systems.map((system) => system.name)),
      ).size,
    },
  };
}

/**
 * Construye el reporte de desempeño por plan.
 *
 * @param gateway - `ReportGateway`.
 * @param filter - Filtro.
 * @returns Tarjetas por plan (sistemas, mezcla, motivos, cobertura) y filas plan-sistema; filtra por fecha de creación del plan en cliente.
 */
export async function getPlanPerformanceReport(
  gateway: ReportGateway,
  filter: ReportFilter,
): Promise<PlanPerformanceReport> {
  const comparison = await gateway.fetchReport(
    "lines-comparison",
    filter.lineId ? { id_line: filter.lineId } : {},
  );
  const planIds = [
    ...new Set(
      tableRows(comparison, "plans")
        .map((row) => asString(row.id_plan))
        .filter(Boolean),
    ),
  ];
  const details = await gateway.loadPlanDetails(planIds);
  return mapPlanPerformance(comparison, details, filter.days);
}
