import type { PlanStatus } from "./domain";

export type BadgeTone =
  | "neutral"
  | "info"
  | "success"
  | "warning"
  | "danger"
  | "primary"
  | "accent";

export const PLAN_STATUS_TONES: Record<PlanStatus, BadgeTone> = {
  borrador: "neutral",
  "pendiente-revision": "warning",
  rechazado: "danger",
  aprobado: "success",
  asignado: "info",
  "en-ejecucion": "primary",
  completado: "success",
};
