import { CRITICALITY_LABELS } from "#/shared/types/domain";
import type { Criticality, TaskType } from "#/shared/types/domain";
import type { PlanStatus } from "#/features/plans/domain/entities/plan";
import type {
  CriticalityReinspectionReport,
  EquipmentSeverityCounts,
  ExecutedTaskReport,
  ExecutedTaskReportRow,
  GeneratedPlanReport,
  GeneratedPlanReportRow,
  LineReinspectionSection,
  LineReinspectionTaskType,
  OperatorSeverityGroup,
  OperatorSeverityReport,
  OperatorSeverityRow,
  PlanPerformancePlan,
  PlanPerformanceReport,
  PlanPerformanceRow,
  ReinspectionGapRow,
  ReinspectionTaskRow,
  ReportDays,
  ReportFilter,
  ValidatedPlanReport,
  ValidatedPlanReportRow,
} from "../../domain/entities/reports";
import type {
  BackendReport,
  BackendReportTable,
  ReportPlanDetailAPI,
  ReportPlanSummaryAPI,
} from "./ReportAPI";

export type BackendRow = Record<string, unknown>;

export interface LineOption {
  id: string;
  name: string;
}

export interface TechnicianOption {
  id: string;
  name: string;
}

export interface LineReportEntry {
  line: LineOption;
  report: BackendReport;
}

export interface TechnicianReportEntry {
  technician: TechnicianOption;
  report: BackendReport;
}

export interface PlanReportEntry {
  plan: { id: string; lineName: string };
  report: BackendReport;
}

export interface PlanInfo {
  id: string;
  code: string;
  lineId: string;
  lineName: string;
  createdByName: string;
  createdAt: Date | null;
  status: PlanStatus;
  criticality: Criticality | null;
}

export interface CriticalityReinspectionOptions {
  taskTypesByLine?: Map<string, LineReinspectionTaskType[]>;
  shiftCountsByLine?: Map<string, Record<string, number>>;
}

export type ShiftKey = "morning" | "afternoon" | "night";

const CRITICALITY_DISPLAY_ORDER: Criticality[] = ["high", "medium", "low"];
const CRITICALITY_SORT_INDEX: Record<Criticality, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export function tableRows(
  report: BackendReport | null | undefined,
  tableName: string,
): BackendRow[] {
  const table: BackendReportTable | undefined = report?.tables.find(
    (item) => item.name === tableName,
  );
  return table?.rows ?? [];
}

export function asString(value: unknown, fallback = ""): string {
  if (value === null || value === undefined) return fallback;
  const text = String(value).trim();
  return text || fallback;
}

export function asNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

export function asNullableNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

export function asBoolean(value: unknown): boolean | null {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    if (value.toLowerCase() === "true") return true;
    if (value.toLowerCase() === "false") return false;
  }
  return null;
}

export function asDate(value: unknown): Date {
  return asNullableDate(value) ?? new Date(0);
}

export function asNullableDate(value: unknown): Date | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (value === null || value === undefined || value === "") return null;
  const parsed = new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function cutoffDate(days: ReportDays): Date {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(0, 0, 0, 0);
  return date;
}

export function mapCriticality(value: unknown): Criticality {
  const normalized = asString(value).toLowerCase();
  if (normalized === "high" || normalized === "alta") return "high";
  if (normalized === "medium" || normalized === "media") return "medium";
  return "low";
}

export function mapTaskType(value: unknown): TaskType {
  const normalized = asString(value).toLowerCase();
  if (normalized === "corrective" || normalized === "correctivo") {
    return "corrective";
  }
  if (normalized === "predictive" || normalized === "predictivo") {
    return "predictive";
  }
  return "preventive";
}

export function mapPlanStatus(value: unknown): PlanStatus {
  const normalized = asString(value).toLowerCase();
  switch (normalized) {
    case "generated":
    case "borrador":
      return "borrador";
    case "validated":
    case "pendiente-revision":
      return "pendiente-revision";
    case "approved":
    case "aprobado":
      return "aprobado";
    case "assigned":
    case "asignado":
      return "asignado";
    case "in_execution":
    case "en-ejecucion":
      return "en-ejecucion";
    case "completed":
    case "completado":
      return "completado";
    case "rejected":
    case "rechazado":
      return "rechazado";
    default:
      return "borrador";
  }
}

export function mapShift(value: unknown): string {
  const normalized = asString(value).toLowerCase();
  if (normalized === "morning") return "Mañana";
  if (normalized === "afternoon") return "Tarde";
  if (normalized === "night") return "Noche";
  return asString(value, "No disponible");
}

export function mapShiftKey(value: unknown): ShiftKey | null {
  const normalized = asString(value).toLowerCase();
  if (normalized === "morning") return "morning";
  if (normalized === "afternoon") return "afternoon";
  if (normalized === "night") return "night";
  return null;
}

export function formatPlanCode(id: string, createdAt: Date | null): string {
  if (!createdAt) return `Plan #${id}`;
  return `PM-${createdAt.getFullYear()}-${id.padStart(3, "0")}`;
}

export function toPlanInfo(api: ReportPlanSummaryAPI): PlanInfo {
  const id = String(api.id_plan ?? "");
  const createdAt = asNullableDate(api.creation_date);
  return {
    id,
    code: formatPlanCode(id, createdAt),
    lineId: String(api.id_line ?? ""),
    lineName: asString(api.line_name, "Línea"),
    createdByName: asString(api.creator_name, "No disponible"),
    createdAt,
    status: mapPlanStatus(api.status),
    criticality: asString(api.criticality_level)
      ? mapCriticality(api.criticality_level)
      : null,
  };
}

export function describeCorrelation(coefficient: number | null): string {
  if (coefficient === null) return "datos insuficientes";
  const magnitude = Math.abs(coefficient);
  if (magnitude < 0.1) return "sin correlación apreciable";
  const strength =
    magnitude < 0.3 ? "débil" : magnitude < 0.6 ? "moderada" : "fuerte";
  const direction = coefficient > 0 ? "positiva" : "negativa";
  return `${strength} ${direction}`;
}

export class BackendReportMapper {
  static mapGeneratedPlans(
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
            createdByName: asString(row.creator, "No disponible"),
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

  static buildExecutedTasksReport(
    inputRows: ExecutedTaskReportRow[],
  ): ExecutedTaskReport {
    const rows = [...inputRows].sort(
      (a, b) =>
        b.executions - a.executions || a.title.localeCompare(b.title, "es"),
    );

    const equipmentMap = new Map<
      string,
      {
        name: string;
        lineName: string;
        counts: EquipmentSeverityCounts;
      }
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

  static mapExecutedTasks(entries: LineReportEntry[]): ExecutedTaskReport {
    const rows: ExecutedTaskReportRow[] = [];
    for (const { line, report } of entries) {
      for (const row of tableRows(report, "tasks")) {
        rows.push({
          taskId: asString(row.id_task),
          title: asString(row.description, "Sin descripción"),
          type: mapTaskType(row.type),
          criticality: mapCriticality(row.criticality_level),
          equipmentName: asString(row.system, "No disponible"),
          lineName: line.name,
          creatorName: asString(row.creator_name, "No disponible"),
          planCodes: [],
          lastExecutedAt: null,
          executions: asNumber(row.executions),
          fulfilled: asNumber(row.fulfilled),
          complianceRate: asNullableNumber(row.compliance_rate),
        });
      }
    }
    return BackendReportMapper.buildExecutedTasksReport(rows);
  }

  static mapValidatedPlans(
    entries: TechnicianReportEntry[],
    lines: LineOption[],
    filter: ReportFilter,
    planInfoById?: Map<string, PlanInfo>,
  ): ValidatedPlanReport {
    const selectedLine = filter.lineId
      ? lines.find((line) => line.id === filter.lineId)
      : undefined;
    const cutoff = cutoffDate(filter.days);
    const rows: ValidatedPlanReportRow[] = entries.flatMap(
      ({ technician, report }) =>
        tableRows(report, "validations")
          .map((row) => {
            const planId = asString(row.id_plan);
            const reviewedAt = asDate(row.validation_date);
            const info = planInfoById?.get(planId);
            return {
              planId,
              planCode: info?.code ?? formatPlanCode(planId, null),
              planStatus: mapPlanStatus(row.status),
              planCreatedAt: info?.createdAt ?? null,
              planCreatedByName: info?.createdByName ?? null,
              planCriticality: info?.criticality ?? null,
              lineName: asString(row.line, "Línea"),
              reviewerName: technician.name,
              reviewedAt,
              observations: asString(row.observations),
            } satisfies ValidatedPlanReportRow;
          })
          .filter((row) => {
            if (
              selectedLine &&
              row.lineName.trim().toLowerCase() !==
                selectedLine.name.trim().toLowerCase()
            ) {
              return false;
            }
            return row.reviewedAt.getTime() >= cutoff.getTime();
          }),
    );
    rows.sort((a, b) => b.reviewedAt.getTime() - a.reviewedAt.getTime());

    const byReviewer = new Map<string, number>();
    for (const row of rows) {
      byReviewer.set(
        row.reviewerName,
        (byReviewer.get(row.reviewerName) ?? 0) + 1,
      );
    }

    return {
      rows,
      chart: [...byReviewer.entries()].map(([label, value]) => ({
        label,
        value,
      })),
      summary: {
        validated: rows.length,
        reviewers: byReviewer.size,
        latest: rows[0]?.reviewedAt ?? null,
      },
    };
  }

  static buildOperatorSeverityReport(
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

  static mapOperatorSeverity(
    entries: PlanReportEntry[],
  ): OperatorSeverityReport {
    const rows: OperatorSeverityRow[] = [];
    for (const { plan, report } of entries) {
      for (const row of tableRows(report, "operators")) {
        const operatorName = asString(row.operator, "No disponible");
        const tasks = asNumber(row.interventions);
        const completed = asNumber(row.fulfilled);
        const compliance =
          asNullableNumber(row.compliance_rate) ??
          (tasks > 0 ? round1((completed * 100) / tasks) : 0);
        rows.push({
          planId: plan.id,
          planCode: `Plan #${plan.id}`,
          lineName: plan.lineName,
          operatorId: operatorName,
          operatorName,
          criticality: mapCriticality(row.criticality_level),
          tasks,
          completed,
          compliance: round1(compliance),
          taskCompliance: null,
        });
      }
    }
    return BackendReportMapper.buildOperatorSeverityReport(rows);
  }

  static mapPlanPerformance(
    comparison: BackendReport,
    details?: Map<string, ReportPlanDetailAPI>,
    filterDays?: ReportDays,
  ): PlanPerformanceReport {
    const systemsByPlan = new Map<string, Map<string, number>>();
    for (const row of tableRows(comparison, "systems")) {
      const planId = asString(row.id_plan);
      const system = asString(row.system, "No disponible");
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
      const code = detail
        ? formatPlanCode(id, createdAt)
        : `Plan #${id}`;

      let systemEntries: Array<{
        name: string;
        tasks: number;
        counts: EquipmentSeverityCounts | null;
      }> = [];
      if (detail) {
        const grouped = new Map<string, EquipmentSeverityCounts>();
        for (const task of detail.tasks ?? []) {
          const system = asString(task.equipment_name, "No disponible");
          const counts = grouped.get(system) ?? {
            high: 0,
            medium: 0,
            low: 0,
          };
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
        systemEntries = [
          ...(systemsByPlan.get(id) ?? new Map<string, number>()),
        ]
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
        createdByName: detail
          ? asString(detail.creator_name, "No disponible")
          : null,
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
          {
            type: "preventive",
            value: asNumber(row.preventive_real),
          },
          {
            type: "corrective",
            value: asNumber(row.corrective_real),
          },
          {
            type: "predictive",
            value: asNumber(row.predictive_real),
          },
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

  static buildCriticalityReinspectionReport(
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

  static mapCriticalityReinspection(
    performance: BackendReport,
    nonCompliance: BackendReport,
    reinspection: BackendReport,
    options: CriticalityReinspectionOptions = {},
  ): CriticalityReinspectionReport {
    const correlationByLine = new Map<
      string,
      { interventions: number; coefficient: number | null; interpretation: string }
    >();
    for (const row of tableRows(performance, "correlation")) {
      const lineName = asString(row.line, "Línea");
      correlationByLine.set(lineName, {
        interventions: asNumber(row.interventions),
        coefficient: asNullableNumber(row.coefficient),
        interpretation: asString(row.interpretation, "datos insuficientes"),
      });
    }

    const performanceByLine = new Map<
      string,
      Map<Criticality, { total: number; completed: number; rate: number }>
    >();
    for (const row of tableRows(performance, "by_criticality")) {
      const lineName = asString(row.line, "Línea");
      const total = asNumber(row.interventions);
      const completed = asNumber(row.fulfilled);
      const rate =
        asNullableNumber(row.compliance_rate) ??
        (total > 0 ? round1((completed * 100) / total) : 0);
      const byCriticality = performanceByLine.get(lineName) ?? new Map();
      byCriticality.set(mapCriticality(row.criticality_level), {
        total,
        completed,
        rate: round1(rate),
      });
      performanceByLine.set(lineName, byCriticality);
    }

    const tasksByLine = new Map<string, ReinspectionTaskRow[]>();
    for (const row of tableRows(nonCompliance, "tasks")) {
      const lineName = asString(row.line, "Línea");
      const assigned = asNumber(row.interventions);
      const completed = Math.max(0, assigned - asNumber(row.non_fulfilled));
      const tasks = tasksByLine.get(lineName) ?? [];
      tasks.push({
        taskId: asString(row.id_task),
        title: asString(row.description, "Sin descripción"),
        lineName,
        system: asString(row.system, "No disponible"),
        type: mapTaskType(row.type),
        criticality: mapCriticality(row.criticality_level),
        authorName: asString(row.creator, "No disponible"),
        assigned,
        completed,
        nonCompliance: asNumber(row.non_compliance_rate),
      });
      tasksByLine.set(lineName, tasks);
    }

    const gapsByLine = new Map<string, ReinspectionGapRow[]>();
    for (const row of tableRows(reinspection, "operators")) {
      const lineName = asString(row.line, "Línea");
      const operatorName = asString(row.operator, "No disponible");
      const operatorRate = round1(asNumber(row.compliance_rate));
      const shiftAverage = round1(asNumber(row.shift_compliance_rate));
      const difference = asNullableNumber(row.difference);
      const shiftKey = mapShiftKey(row.shift);
      const shiftOperators =
        shiftKey !== null
          ? (options.shiftCountsByLine?.get(lineName)?.[shiftKey] ?? null)
          : null;
      const gaps = gapsByLine.get(lineName) ?? [];
      gaps.push({
        operatorId: `${lineName}|${operatorName}`,
        operatorName,
        shiftName: mapShift(row.shift),
        operatorRate,
        shiftAverage,
        gap: round1(Math.abs(difference ?? operatorRate - shiftAverage)),
        reinspections: asNumber(row.reinspections),
        shiftOperators,
      });
      gapsByLine.set(lineName, gaps);
    }

    const lineNames = [
      ...new Set([
        ...performanceByLine.keys(),
        ...tasksByLine.keys(),
        ...gapsByLine.keys(),
      ]),
    ].sort((a, b) => a.localeCompare(b, "es"));

    const lines: LineReinspectionSection[] = lineNames.map((lineName) => {
      const byCriticality = performanceByLine.get(lineName) ?? new Map();
      const sections = CRITICALITY_DISPLAY_ORDER.map((criticality) => {
        const stat = byCriticality.get(criticality);
        return {
          criticality,
          total: stat?.total ?? 0,
          completed: stat?.completed ?? 0,
          rate: stat?.rate ?? 0,
        };
      });
      const total = sections.reduce((sum, item) => sum + item.total, 0);
      const completed = sections.reduce((sum, item) => sum + item.completed, 0);
      return {
        lineId: lineName,
        lineName,
        correlation: correlationByLine.get(lineName) ?? null,
        total,
        completed,
        rate: total > 0 ? round1((completed * 100) / total) : 0,
        bullets: sections,
        taskTypes: options.taskTypesByLine?.get(lineName) ?? [],
        tasks: tasksByLine.get(lineName) ?? [],
        gaps: gapsByLine.get(lineName) ?? [],
      };
    });

    return BackendReportMapper.buildCriticalityReinspectionReport(lines);
  }
}
