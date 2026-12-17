/**
 * Hook de mutación para cerrar un plan en ejecución; invalida ejecución, planes, reportes, panel y operarios.
 */

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import {
  dashboardKeys,
  executionKeys,
  operatorKeys,
  planKeys,
  reportKeys,
} from "#/shared/query/queryKeys";
import { invalidateKeys } from "#/shared/query/invalidateKeys";
import { executionUseCases } from "../../composition";

/**
 * Mutación de cierre de plan.
 *
 * @returns Resultado de `useMutation`; usa `executionUseCases.completeExecutionPlan(user, planId)` y al tener éxito invalida `executionKeys.all`, `planKeys.all`, `reportKeys.all`, `dashboardKeys.all` y `operatorKeys.all` (también en otras pestañas).
 */
export function useCompletePlan() {
  const { user } = useAuthorization();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (planId: string) => {
      if (!user) throw new Error("La sesión no está disponible.");
      return executionUseCases.completeExecutionPlan(user, planId);
    },
    onSuccess: () =>
      invalidateKeys(queryClient, [
        executionKeys.all,
        planKeys.all,
        reportKeys.all,
        dashboardKeys.all,
        operatorKeys.all,
      ]),
  });
}
