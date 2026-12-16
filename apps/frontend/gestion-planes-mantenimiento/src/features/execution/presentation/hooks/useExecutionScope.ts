import { useMemo } from "react";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import type { ExecutionScope } from "../../domain/repositories/ExecutionRepository";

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
