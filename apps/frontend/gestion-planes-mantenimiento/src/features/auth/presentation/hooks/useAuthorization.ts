/**
 * Hook de autorización de interfaz: expone la sesión, el usuario, el rol, `hasPermission` (matriz de permisos) y `can` (predicados de `accessSpecs`).
 */

import { useCallback } from "react";
import type { UserRule } from "#/shared/domain/auth/accessSpecs";
import type { Permission } from "#/shared/domain/auth/Permission";
import { roleHasPermission } from "#/shared/domain/auth/permissions";
import type { Role } from "#/shared/domain/auth/Role";
import { useSessionStore } from "../store/sessionStore";

/** Contexto de autorización de UI; nunca sustituye la validación del servidor. */
export function useAuthorization() {
  const session = useSessionStore((state) => state.session);
  const user = session?.user ?? null;

  const hasPermission = useCallback(
    (permission: Permission, role: Role | undefined = session?.user.role) =>
      roleHasPermission(role, permission),
    [session],
  );

  const can = useCallback(
    (rule: UserRule) => (user ? rule(user) : false),
    [user],
  );

  return {
    session,
    user,
    role: session?.user.role,
    hasPermission,
    can,
  };
}
