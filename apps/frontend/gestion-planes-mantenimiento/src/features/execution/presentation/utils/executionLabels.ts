/**
 * Etiquetas y tonos visuales para los estados de ejecución y de reinspección.
 */

import type { BadgeTone } from "#/shared/types/ui";
import type {
  ExecutionReinspection,
  ExecutionStatus,
} from "../../domain/entities/executionPlan";

/**
 * Mapa de etiqueta y tono de badge para cada estado de ejecución (`asignado`, `en-ejecucion`, `completado`).
 */
export const EXECUTION_STATUS_META: Record<
  ExecutionStatus,
  { label: string; tone: BadgeTone }
> = {
  asignado: { label: "Asignado", tone: "info" },
  "en-ejecucion": { label: "En ejecución", tone: "primary" },
  completado: { label: "Completado", tone: "success" },
};

/**
 * Mapa de etiqueta y tono para los estados de reinspección del backend (`pendiente`, `atendida`).
 */
export const REINSPECTION_STATUS_META: Record<
  ExecutionReinspection["status"],
  { label: string; tone: BadgeTone }
> = {
  pendiente: { label: "Pendiente", tone: "warning" },
  atendida: { label: "Atendida", tone: "info" },
};

/**
 * Devuelve el tono de badge de un estado de reinspección.
 *
 * @param status - Estado de la reinspección.
 * @returns `BadgeTone` asociado en `REINSPECTION_STATUS_META`.
 */
export function reinspectionTone(
  status: ExecutionReinspection["status"],
): BadgeTone {
  return REINSPECTION_STATUS_META[status].tone;
}
