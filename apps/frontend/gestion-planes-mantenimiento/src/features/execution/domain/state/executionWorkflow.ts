/**
 * Máquinas de estados de UI para la ejecución del plan (`asignado` → `en-ejecucion` → `completado`) y las reinspecciones (`pendiente` → `atendida`, según el backend).
 */

import type { ExecutionReinspection, ExecutionStatus } from "../entities/executionPlan";

/**
 * Acciones de ejecución: `record-intervention` y `complete`.
 */
export type ExecutionAction = "record-intervention" | "complete";

/**
 * Transición de estado de ejecución (acción, estado origen y destino).
 */
export interface ExecutionTransition {
  action: ExecutionAction;
  from: ExecutionStatus;
  to: ExecutionStatus;
}

/**
 * Máquina de estados de la ejecución del plan:
 * - La primera intervención pasa de `asignado` a `en-ejecucion`.
 * - Registrar más intervenciones mantiene `en-ejecucion`.
 * - El cierre explícito lleva de `en-ejecucion` a `completado`.
 */
export const EXECUTION_TRANSITIONS: readonly ExecutionTransition[] = [
  { action: "record-intervention", from: "asignado", to: "en-ejecucion" },
  { action: "record-intervention", from: "en-ejecucion", to: "en-ejecucion" },
  { action: "complete", from: "en-ejecucion", to: "completado" },
];

/**
 * Comprueba si una acción de ejecución está permitida en el estado dado.
 *
 * @param action - `record-intervention` o `complete`.
 * @param status - Estado del plan en la UI.
 * @returns `true` si existe una transición con esa acción y estado origen (registrar intervención desde `asignado`/`en-ejecucion`; completar solo desde `en-ejecucion`).
 */
export function canExecuteAction(
  action: ExecutionAction,
  status: ExecutionStatus,
): boolean {
  return EXECUTION_TRANSITIONS.some(
    (transition) => transition.action === action && transition.from === status,
  );
}

/**
 * Estados de reinspección en UI (`pendiente`, `atendida`), alineados con el backend.
 */
export type ReinspectionStatus = ExecutionReinspection["status"];
/**
 * Acciones de reinspección en UI: solo `resolve` (el backend no tiene cierre posterior).
 */
export type ReinspectionAction = "resolve";

/**
 * Transición de estado de reinspección.
 */
export interface ReinspectionTransition {
  action: ReinspectionAction;
  from: ReinspectionStatus;
  to: ReinspectionStatus;
}

/**
 * Máquina de estados de la reinspección según el backend:
 * `pendiente` → (técnico autorizado registra el resultado manual) → `atendida`.
 */
export const REINSPECTION_TRANSITIONS: readonly ReinspectionTransition[] = [
  { action: "resolve", from: "pendiente", to: "atendida" },
];

/**
 * Comprueba si una acción de reinspección está permitida en el estado dado.
 *
 * @param action - Acción de reinspección (`resolve`).
 * @param status - Estado de la reinspección.
 * @returns `true` si la transición existe (`resolve` solo desde `pendiente`).
 */
export function canReinspectionAction(
  action: ReinspectionAction,
  status: ReinspectionStatus,
): boolean {
  return REINSPECTION_TRANSITIONS.some(
    (transition) => transition.action === action && transition.from === status,
  );
}

/**
 * Una reinspección está abierta mientras siga pendiente de atención; al atenderse queda
 * resuelta (el backend la marca como `attended`).
 */
export function isReinspectionOpen(status: ReinspectionStatus): boolean {
  return status === "pendiente";
}
