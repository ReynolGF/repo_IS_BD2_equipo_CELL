/**
 * Tipos y mapas visuales compartidos por los componentes de UI (tonos de badge y tono por estado de plan).
 */

import type { PlanStatus } from "./domain";

/**
 * Tonos semánticos disponibles para `Badge`: `neutral`, `info`, `success`, `warning`, `danger`, `primary` y `accent`.
 */
export type BadgeTone =
  | "neutral"
  | "info"
  | "success"
  | "warning"
  | "danger"
  | "primary"
  | "accent";

/**
 * Tono visual asignado a cada estado de plan de la UI.
 */
export const PLAN_STATUS_TONES: Record<PlanStatus, BadgeTone> = {
  borrador: "neutral",
  "pendiente-revision": "warning",
  rechazado: "danger",
  aprobado: "success",
  asignado: "info",
  "en-ejecucion": "primary",
  completado: "success",
};
