import type { Criticality, PlanStatus, TaskType } from "#/shared/types/domain";
import type { ReportDays } from "../../domain/entities/reports";
import type {
  BackendReport,
  BackendReportTable,
  ReportPlanSummaryAPI,
} from "../mappers/ReportAPI";

export type BackendRow = Record<string, unknown>;
export type ShiftKey = "morning" | "afternoon" | "night";

export interface LineOption {
  id: string;
  name: string;
}

export interface TechnicianOption {
  id: string;
  name: string;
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

export interface LoadedPlan {
  id: string;
  lineId: string;
  lineName: string;
  createdAt: Date | null;
  createdByName: string;
  status: string;
  code: string;
}

export const FINAL_PLAN_STATUSES = new Set([
  "approved",
  "in_execution",
  "completed",
]);

export const TASK_TYPES: TaskType[] = [
  "preventive",
  "corrective",
  "predictive",
];

export const CRITICALITY_DISPLAY_ORDER: Criticality[] = [
  "high",
  "medium",
  "low",
];

export const CRITICALITY_SORT_INDEX: Record<Criticality, number> = {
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

export function asNullableDate(value: unknown): Date | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (value === null || value === undefined || value === "") return null;
  const parsed = new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function asDate(value: unknown): Date {
  return asNullableDate(value) ?? new Date(0);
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
  return asString(value, "—");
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
    createdByName: asString(api.creator_name, "—"),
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
