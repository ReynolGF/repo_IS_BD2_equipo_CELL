/**
 * Reglas de autorización evaluables sobre `SessionUser` (predicados de rol y línea). Complementan la matriz de permisos y no sustituyen la validación del backend.
 */

import type { Role } from "./Role";
import type { SessionUser } from "./SessionUser";

/** Regla de autorización evaluable sobre el usuario activo. */
export type UserRule = (user: SessionUser) => boolean;

function hasRole(...roles: Role[]): UserRule {
  return (user) => roles.includes(user.role);
}

/**
 * Predicado que indica si el usuario tiene rol `admin`.
 */
export const isAdmin = hasRole("admin");
/**
 * Predicado que indica si el usuario tiene rol `boss` (jefe de planta).
 */
export const isBoss = hasRole("boss");
/**
 * Predicado que indica si el usuario tiene rol `technician`.
 */
export const isTechnician = hasRole("technician");
/**
 * Predicado que indica si el usuario tiene rol `operator`.
 */
export const isOperator = hasRole("operator");
/**
 * Predicado que indica si el usuario es administrador o jefe de planta.
 */
export const isAdminOrBoss: UserRule = (user) =>
  isAdmin(user) || isBoss(user);

/** Admin y jefe pueden consultar todas las líneas; el resto solo las autorizadas. */
export const canViewAllLines = isAdminOrBoss;

/** Técnico y admin pueden ingerir/actualizar lecturas y estados de sensores. */
export const canManageSensors: UserRule = (user) =>
  isTechnician(user) || isAdmin(user);

/** Además de los anteriores, el jefe puede consultar lecturas de sensores. */
export const canReadSensors: UserRule = (user) =>
  canManageSensors(user) || isBoss(user);

/** Admin, jefe y técnico pueden consultar la criticidad calculada de los equipos. */
export const canReadSensorCriticality = canReadSensors;

/** El cierre de un plan corresponde al operario, al jefe o al administrador. */
export const canCompleteExecutionPlan: UserRule = (user) =>
  isOperator(user) || isAdminOrBoss(user);

/** El técnico no puede consultar las asignaciones de un plan. */
export const canViewPlanOperators: UserRule = (user) => !isTechnician(user);

/** La reinspección la resuelve un técnico de la línea. */
export const canResolveReinspection = isTechnician;

/** Acceso a una línea concreta: todas las líneas o una línea autorizada. */
export function canAccessLine(lineId: string): UserRule {
  return (user) =>
    canViewAllLines(user) || user.lineIds.includes(lineId);
}
