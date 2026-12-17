/**
 * Hook que deriva el alcance de ejecución (rol, líneas, nombre y operario) a partir del usuario en sesión.
 */

import { useMemo } from "react";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import type { ExecutionScope } from "../../domain/repositories/ExecutionRepository";

/**
 * Devuelve el `ExecutionScope` memoizado del usuario actual o `null` si no hay sesión.
 *
 * @returns `{ role, lineIds, userName, operatorId? }`.
 */
export function useExecutionScope(): ExecutionScope | null {
  const { user } = useAuthorization();
  return useMemo(() => {
    if (!user) return null;
    return {
      role: user.role,
      lineIds: user.lineIds,
      userName: user.name,
      ...(user.operatorId ? { operatorId: user.operatorId } : {}),
    };
  }, [user]);
}
