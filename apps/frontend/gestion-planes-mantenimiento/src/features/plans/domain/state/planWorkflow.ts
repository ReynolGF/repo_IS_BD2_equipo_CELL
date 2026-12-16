/**
 * Máquina de estados de UI para el ciclo de vida de un plan: transiciones permitidas (`validate`, `approve`, `reject`, `assign`), permisos y autorización por línea.
 */

import type { Permission } from "#/shared/domain/auth/Permission";
import type { SessionUser } from "#/shared/domain/auth/SessionUser";
import type { PlanStatus } from "#/shared/types/domain";
import type { Plan } from "../entities/plan";

/**
 * Acciones de flujo soportadas en la UI del plan: validar, aprobar, rechazar y asignar.
 */
export type PlanAction = "validate" | "approve" | "reject" | "assign";

/**
 * Transición de estado del plan con su acción, estado origen/destino, permiso de UI y autorización de línea opcional.
 */
export interface PlanTransition {
  action: PlanAction;
  from: PlanStatus;
  to: PlanStatus;
  /** Permiso de UI requerido para ejecutar la acción. */
  permission: Permission;
  /** El técnico solo valida en las líneas donde tiene autorización `can_validate`. */
  requiresLineAuth?: "validate";
}

/**
 * Máquina de estados del ciclo de vida del plan.
 *
 * Refleja las transiciones del backend (`plan_states.py`):
 * borrador → pendiente-revision → aprobado | rechazado; aprobado → en_ejecucion → completado.
 * `asignado` es un estado visual derivado (plan `approved` con operarios asignados). El backend
 * permite asignar en `approved` (visual `aprobado` o `asignado`) y en `in_execution` (visual
 * `en-ejecucion`), por lo que `assign` está disponible en esos tres estados de UI.
 * `rechazado` y `completado` son finales.
 */
export const PLAN_TRANSITIONS: readonly PlanTransition[] = [
  {
    action: "validate",
    from: "borrador",
    to: "pendiente-revision",
    permission: "plans.validate",
    requiresLineAuth: "validate",
  },
  {
    action: "approve",
    from: "pendiente-revision",
    to: "aprobado",
    permission: "plans.review",
  },
  {
    action: "reject",
    from: "pendiente-revision",
    to: "rechazado",
    permission: "plans.review",
  },
  {
    action: "assign",
    from: "aprobado",
    to: "asignado",
    permission: "plans.assign",
  },
  {
    action: "assign",
    from: "asignado",
    to: "asignado",
    permission: "plans.assign",
  },
  {
    action: "assign",
    from: "en-ejecucion",
    to: "en-ejecucion",
    permission: "plans.assign",
  },
];

/** Orden de columnas del tablero y de los filtros de estado. */
export const PLAN_STATUS_ORDER: readonly PlanStatus[] = [
  "borrador",
  "pendiente-revision",
  "rechazado",
  "aprobado",
  "asignado",
  "en-ejecucion",
  "completado",
];

/**
 * Contexto necesario para evaluar una acción: usuario de sesión y función `hasPermission`.
 */
export interface PlanWorkflowContext {
  user: SessionUser | null;
  hasPermission: (permission: Permission) => boolean;
}

function isLineAuthorizedForValidation(
  user: SessionUser | null,
  lineId: string,
): boolean {
  if (!user) return false;
  // Alineado con el backend: el técnico solo valida donde tiene `can_validate`
  // (`validateLineIds`). Si la sesión no lo trae, no se asume autorización.
  const allowed = user.validateLineIds ?? [];
  return allowed.includes(lineId);
}

/** Indica si el usuario puede ejecutar `action` sobre el plan en su estado actual. */
export function canPlanAction(
  action: PlanAction,
  plan: Pick<Plan, "status" | "lineId">,
  context: PlanWorkflowContext,
): boolean {
  return PLAN_TRANSITIONS.some(
    (transition) =>
      transition.action === action &&
      transition.from === plan.status &&
      context.hasPermission(transition.permission) &&
      (transition.requiresLineAuth !== "validate" ||
        isLineAuthorizedForValidation(context.user, plan.lineId)),
  );
}

/** El jefe puede abrir la revisión si el plan admite aprobar o rechazar. */
export function canReviewPlan(
  plan: Pick<Plan, "status" | "lineId">,
  context: PlanWorkflowContext,
): boolean {
  return (
    canPlanAction("approve", plan, context) ||
    canPlanAction("reject", plan, context)
  );
}
