/**
 * Utilidades compartidas por los cálculos de reportes: lectura segura de filas y valores de la respuesta genérica del backend, redondeo, fecha de corte, mapeo de vocabularios y descripción de correlación.
 */

import type { Criticality, PlanStatus, TaskType } from "#/shared/types/domain";
import type { ReportDays } from "../../domain/entities/reports";
import type {
  BackendReport,
  BackendReportTable,
  ReportPlanSummaryAPI,
} from "../mappers/ReportAPI";

/**
 * Fila genérica de una tabla de reporte del backend.
 */
export type BackendRow = Record<string, unknown>;
/**
 * Clave de turno (`morning`, `afternoon`, `night`).
 */
export type ShiftKey = "morning" | "afternoon" | "night";

/**
 * Línea mínima (`id`, `name`).
 */
export interface LineOption {
  id: string;
  name: string;
}

/**
 * Información resumida de un plan para enriquecer reportes.
 */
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

/**
 * Plan cargado con estado en minúsculas y código formateado.
 */
export interface LoadedPlan {
  id: string;
  lineId: string;
  lineName: string;
  createdAt: Date | null;
  createdByName: string;
  status: string;
  code: string;
}

/**
 * Estados considerados finales para reportes: `approved`, `in_execution`, `completed`.
 */
export const FINAL_PLAN_STATUSES = new Set([
  "approved",
  "in_execution",
  "completed",
]);

/**
 * Tipos de tarea en orden de presentación.
 */
export const TASK_TYPES: TaskType[] = [
  "preventive",
  "corrective",
  "predictive",
];

/**
 * Orden de criticidad para gráficos: alta, media, baja.
 */
export const CRITICALITY_DISPLAY_ORDER: Criticality[] = [
  "high",
  "medium",
  "low",
];

/**
 * Índice de ordenación por criticidad.
 */
export const CRITICALITY_SORT_INDEX: Record<Criticality, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

/**
 * Obtiene las filas de una tabla nombrada de un reporte del backend.
 *
 * @param report - Reporte genérico o `null`.
 * @param tableName - Nombre de la tabla (`plans`, `systems`, `validations`, ...).
 * @returns Filas de la tabla o `[]` si no existe.
 */
export function tableRows(
  report: BackendReport | null | undefined,
  tableName: string,
): BackendRow[] {
  const table: BackendReportTable | undefined = report?.tables.find(
    (item) => item.name === tableName,
  );
  return table?.rows ?? [];
}

/**
 * Convierte un valor desconocido a texto recortado; devuelve `fallback` si es nulo o vacío.
 */
export function asString(value: unknown, fallback = ""): string {
  if (value === null || value === undefined) return fallback;
  const text = String(value).trim();
  return text || fallback;
}

/**
 * Convierte un valor desconocido a número finito; devuelve `fallback` (0) si no es convertible.
 */
export function asNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

/**
 * Convierte un valor desconocido a número finito o `null`.
 */
export function asNullableNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

/**
 * Convierte un valor desconocido a booleano (`true`/`false`, también en texto) o `null`.
 */
export function asBoolean(value: unknown): boolean | null {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    if (value.toLowerCase() === "true") return true;
    if (value.toLowerCase() === "false") return false;
  }
  return null;
}

/**
 * Convierte un valor desconocido a `Date` válido o `null`.
 */
export function asNullableDate(value: unknown): Date | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (value === null || value === undefined || value === "") return null;
  const parsed = new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Convierte un valor desconocido a `Date`; si es inválido devuelve la época (`new Date(0)`).
 */
export function asDate(value: unknown): Date {
  return asNullableDate(value) ?? new Date(0);
}

/**
 * Redondea a un decimal.
 *
 * @param value - Número a redondear.
 * @returns Número redondeado a décimas.
 */
export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Calcula la fecha de corte (inicio del día) para una ventana de `days` días.
 *
 * @param days - 30, 90 o 365.
 * @returns `Date` de corte en hora local.
 */
export function cutoffDate(days: ReportDays): Date {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(0, 0, 0, 0);
  return date;
}

/**
 * Normaliza criticidad del backend (`high`/`medium`/`low` o en español) a `Criticality`; por defecto `low`.
 */
export function mapCriticality(value: unknown): Criticality {
  const normalized = asString(value).toLowerCase();
  if (normalized === "high" || normalized === "alta") return "high";
  if (normalized === "medium" || normalized === "media") return "medium";
  return "low";
}

/**
 * Normaliza el tipo de tarea (`preventive`/`corrective`/`predictive` o en español); por defecto `preventive`.
 */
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

/**
 * Normaliza estados de plan del backend o de UI a `PlanStatus`; por defecto `borrador`.
 */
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

/**
 * Traduce la clave de turno a etiqueta en español (`Mañana`, `Tarde`, `Noche`) o devuelve el valor original.
 */
export function mapShift(value: unknown): string {
  const normalized = asString(value).toLowerCase();
  if (normalized === "morning") return "Mañana";
  if (normalized === "afternoon") return "Tarde";
  if (normalized === "night") return "Noche";
  return asString(value, "—");
}

/**
 * Normaliza el turno a `ShiftKey` (`morning`/`afternoon`/`night`) o `null`.
 */
export function mapShiftKey(value: unknown): ShiftKey | null {
  const normalized = asString(value).toLowerCase();
  if (normalized === "morning") return "morning";
  if (normalized === "afternoon") return "afternoon";
  if (normalized === "night") return "night";
  return null;
}

/**
 * Formatea el código visible de un plan (`PM-AAAA-NNN` o `Plan #id` si no hay fecha).
 */
export function formatPlanCode(id: string, createdAt: Date | null): string {
  if (!createdAt) return `Plan #${id}`;
  return `PM-${createdAt.getFullYear()}-${id.padStart(3, "0")}`;
}

/**
 * Convierte el resumen de plan de la API a `PlanInfo` (código, línea, creador, estado, criticidad).
 */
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

/**
 * Describe cualitativamente un coeficiente de correlación (`sin correlación apreciable`, `débil`, `moderada`, `fuerte`, positiva/negativa o `datos insuficientes`).
 */
export function describeCorrelation(coefficient: number | null): string {
  if (coefficient === null) return "datos insuficientes";
  const magnitude = Math.abs(coefficient);
  if (magnitude < 0.1) return "sin correlación apreciable";
  const strength =
    magnitude < 0.3 ? "débil" : magnitude < 0.6 ? "moderada" : "fuerte";
  const direction = coefficient > 0 ? "positiva" : "negativa";
  return `${strength} ${direction}`;
}
