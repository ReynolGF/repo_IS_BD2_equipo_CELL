import type { ExecutionReinspection, ExecutionStatus } from "../entities/executionPlan";

export type ExecutionAction = "record-intervention" | "complete";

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

export function canExecuteAction(
  action: ExecutionAction,
  status: ExecutionStatus,
): boolean {
  return EXECUTION_TRANSITIONS.some(
    (transition) => transition.action === action && transition.from === status,
  );
}

export type ReinspectionStatus = ExecutionReinspection["status"];
export type ReinspectionAction = "resolve" | "close";

export interface ReinspectionTransition {
  action: ReinspectionAction;
  from: ReinspectionStatus;
  to: ReinspectionStatus;
}

/**
 * Máquina de estados de la reinspección:
 * `pendiente` → (técnico registra resultado) → `atendida` → `cerrada`.
 */
export const REINSPECTION_TRANSITIONS: readonly ReinspectionTransition[] = [
  { action: "resolve", from: "pendiente", to: "atendida" },
  { action: "close", from: "atendida", to: "cerrada" },
];

export function canReinspectionAction(
  action: ReinspectionAction,
  status: ReinspectionStatus,
): boolean {
  return REINSPECTION_TRANSITIONS.some(
    (transition) => transition.action === action && transition.from === status,
  );
}

/** Una reinspección sigue abierta mientras no esté cerrada. */
export function isReinspectionOpen(status: ReinspectionStatus): boolean {
  return status !== "cerrada";
}
