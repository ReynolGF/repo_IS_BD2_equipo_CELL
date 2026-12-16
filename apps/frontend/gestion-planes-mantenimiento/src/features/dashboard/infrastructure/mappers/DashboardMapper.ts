/**
 * Mapper que agrega respuestas del backend (planes, líneas, intervenciones y reinspecciones) en un `DashboardSummary`, ya que el backend no expone un endpoint de panel.
 */

import { INTERVENTION_RESULT_FROM_API } from "#/shared/domain/interventionResults";
import {
  PLAN_STATUS_LABELS,
  type EquipmentStatus,
  type PlanStatus,
} from "#/shared/types/domain";
import { PLAN_STATUS_TONES, type BadgeTone } from "#/shared/types/ui";
import { formatPlanCode } from "#/shared/utils/formatPlanCode";
import type {
  DashboardActivityPoint,
  DashboardEquipmentAlert,
  DashboardIntervention,
  DashboardLineStatus,
  DashboardPipelineItem,
  DashboardPriorityPlan,
  DashboardSummary,
} from "../../domain/models/DashboardSummary";
import type {
  DashboardInterventionAPI,
  DashboardLineAPI,
  DashboardPlanAPI,
} from "../schemas/dashboardApi.schema";

interface DashboardSource {
  plans: DashboardPlanAPI[];
  lines: DashboardLineAPI[];
  /** Intervenciones agrupadas por ``id_plan``. */
  interventions: Map<number, DashboardInterventionAPI[]>;
  openReinspections: number;
  totalTasks: number | null;
  now?: Date;
}

type PlanStatusAPI = DashboardPlanAPI["status"];

const planStatusMap: Record<PlanStatusAPI, PlanStatus> = {
  generated: "borrador",
  validated: "pendiente-revision",
  approved: "aprobado",
  rejected: "rechazado",
  in_execution: "en-ejecucion",
  completed: "completado",
};

const PIPELINE_ORDER: PlanStatusAPI[] = [
  "generated",
  "validated",
  "approved",
  "in_execution",
  "completed",
  "rejected",
];

const PRIORITY_ORDER: PlanStatusAPI[] = [
  "validated",
  "approved",
  "in_execution",
];

const ACTIVE_STATUSES = new Set<PlanStatusAPI>(["approved", "in_execution"]);

const toneColor: Record<BadgeTone, string> = {
  neutral: "var(--text-muted)",
  info: "var(--info)",
  success: "var(--success)",
  warning: "var(--warning)",
  danger: "var(--danger)",
  primary: "var(--primary)",
  accent: "var(--accent)",
};

const equipmentStatusMap: Record<
  DashboardLineAPI["equipment"][number]["operational_status"],
  EquipmentStatus
> = {
  operational: "operative",
  under_maintenance: "in-risk",
  faulty: "in-risk",
  stopped: "stoped",
};

const ACTIVITY_DAYS = 7;
const LIST_LIMIT = 6;
const PRIORITY_LIMIT = 5;

function percent(part: number, total: number): number {
  return total === 0 ? 0 : Math.round((part / total) * 100);
}

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function planProgress(
  plan: DashboardPlanAPI,
  interventions: DashboardInterventionAPI[],
): number {
  if (plan.status === "completed") return 100;
  const doneTasks = new Set(interventions.map((item) => item.id_task)).size;
  return Math.min(100, percent(doneTasks, plan.total_task_count));
}

function buildActivity(
  interventions: DashboardInterventionAPI[],
  now: Date,
): DashboardActivityPoint[] {
  const formatter = new Intl.DateTimeFormat("es", { weekday: "short" });
  const counts = new Map<string, number>();
  for (const item of interventions) {
    const key = dayKey(new Date(item.occurred_at));
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return Array.from({ length: ACTIVITY_DAYS }, (_, index) => {
    const day = new Date(now);
    day.setDate(now.getDate() - (ACTIVITY_DAYS - 1 - index));
    return {
      label: formatter.format(day).replace(".", ""),
      value: counts.get(dayKey(day)) ?? 0,
    };
  });
}

function buildPipeline(plans: DashboardPlanAPI[]): DashboardPipelineItem[] {
  return PIPELINE_ORDER.map((status) => {
    const mapped = planStatusMap[status];
    return {
      label: PLAN_STATUS_LABELS[mapped],
      value: plans.filter((plan) => plan.status === status).length,
      color: toneColor[PLAN_STATUS_TONES[mapped]],
    };
  });
}

function buildPriorityPlans(
  plans: DashboardPlanAPI[],
  byPlan: Map<number, DashboardInterventionAPI[]>,
): DashboardPriorityPlan[] {
  return plans
    .filter((plan) => PRIORITY_ORDER.includes(plan.status))
    .sort(
      (a, b) =>
        PRIORITY_ORDER.indexOf(a.status) - PRIORITY_ORDER.indexOf(b.status) ||
        new Date(b.creation_date).getTime() -
          new Date(a.creation_date).getTime(),
    )
    .slice(0, PRIORITY_LIMIT)
    .map((plan) => {
      const status = planStatusMap[plan.status];
      return {
        id: String(plan.id_plan),
        code: formatPlanCode(plan.id_plan, plan.creation_date),
        lineName: plan.line_name,
        statusLabel: PLAN_STATUS_LABELS[status],
        statusTone: PLAN_STATUS_TONES[status],
        progress: planProgress(plan, byPlan.get(plan.id_plan) ?? []),
        tasksCount: plan.total_task_count,
        createdByName: plan.creator_name,
      };
    });
}

function buildEquipment(lines: DashboardLineAPI[]): DashboardEquipmentAlert[] {
  const unique = new Map<number, DashboardEquipmentAlert>();
  for (const line of lines) {
    for (const item of line.equipment) {
      if (unique.has(item.id_equipment)) continue;
      unique.set(item.id_equipment, {
        id: String(item.id_equipment),
        name: item.name,
        code: null,
        lineName: line.name,
        status: equipmentStatusMap[item.operational_status],
        updatedAt: item.status_date,
      });
    }
  }
  return [...unique.values()];
}

function buildLineStatus(
  line: DashboardLineAPI,
  plans: DashboardPlanAPI[],
  byPlan: Map<number, DashboardInterventionAPI[]>,
): DashboardLineStatus {
  const linePlans = plans.filter((plan) => plan.id_line === line.id_line);
  const interventions = linePlans.flatMap(
    (plan) => byPlan.get(plan.id_plan) ?? [],
  );
  return {
    id: String(line.id_line),
    name: line.name,
    equipmentCount: line.equipment.length,
    atRisk: line.equipment.filter(
      (item) => equipmentStatusMap[item.operational_status] !== "operative",
    ).length,
    activePlans: linePlans.filter((plan) => ACTIVE_STATUSES.has(plan.status))
      .length,
    compliance:
      interventions.length === 0
        ? 0
        : percent(
            interventions.filter((item) => item.result === "fulfilled").length,
            interventions.length,
          ),
  };
}

function buildRecentInterventions(
  interventions: DashboardInterventionAPI[],
  plans: DashboardPlanAPI[],
): DashboardIntervention[] {
  const planById = new Map(plans.map((plan) => [plan.id_plan, plan]));
  return [...interventions]
    .sort(
      (a, b) =>
        new Date(b.occurred_at).getTime() - new Date(a.occurred_at).getTime(),
    )
    .slice(0, LIST_LIMIT)
    .map((item) => {
      const plan = planById.get(item.id_plan);
      return {
        id: String(item.id_intervention),
        operatorName: item.operator_name,
        planCode: plan
          ? formatPlanCode(plan.id_plan, plan.creation_date)
          : `PM-${item.id_plan}`,
        taskTitle: item.task_description,
        result: INTERVENTION_RESULT_FROM_API[item.result],
        createdAt: item.occurred_at,
      };
    });
}

/**
 * Agrega las respuestas del backend en el resumen del panel.
 *
 * El backend no expone un endpoint de panel, así que los indicadores se derivan de los planes,
 * líneas, intervenciones y reinspecciones. El cumplimiento sigue la regla del backend:
 * porcentaje de intervenciones con resultado conforme (`fulfilled`) sobre las registradas.
 */
export class DashboardMapper {
  static toDomain(source: DashboardSource): DashboardSummary {
    const { plans, lines, interventions: byPlan } = source;
    const now = source.now ?? new Date();
    const allInterventions = [...byPlan.values()].flat();
    const equipment = buildEquipment(lines);
    const atRisk = equipment.filter((item) => item.status !== "operative");
    const weekAgo = new Date(now);
    weekAgo.setDate(now.getDate() - (ACTIVITY_DAYS - 1));
    weekAgo.setHours(0, 0, 0, 0);

    return {
      activePlans: plans.filter((plan) => ACTIVE_STATUSES.has(plan.status))
        .length,
      pendingReview: plans.filter((plan) => plan.status === "validated").length,
      inExecution: plans.filter((plan) => plan.status === "in_execution")
        .length,
      compliance: percent(
        allInterventions.filter((item) => item.result === "fulfilled").length,
        allInterventions.length,
      ),
      equipmentAtRisk: atRisk.length,
      openReinspections: source.openReinspections,
      totalTasks: source.totalTasks,
      totalEquipment: equipment.length,
      activity: buildActivity(
        allInterventions.filter(
          (item) => new Date(item.occurred_at).getTime() >= weekAgo.getTime(),
        ),
        now,
      ),
      pipeline: buildPipeline(plans),
      priorityPlans: buildPriorityPlans(plans, byPlan),
      equipmentAlerts: atRisk
        .sort(
          (a, b) =>
            new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
        )
        .slice(0, LIST_LIMIT),
      recentInterventions: buildRecentInterventions(allInterventions, plans),
      lines: lines.map((line) => buildLineStatus(line, plans, byPlan)),
    };
  }
}
