/**
 * Hook de mutación para resolver una reinspección; invalida ejecución, reportes y panel.
 */

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import {
  dashboardKeys,
  executionKeys,
  reportKeys,
} from "#/shared/query/queryKeys";
import { invalidateKeys } from "#/shared/query/invalidateKeys";
import type { ResolveReinspectionDto } from "../../application/schemas/execution.schemas";
import { executionUseCases } from "../../composition";

/**
 * Mutación de resolución de reinspección.
 *
 * @returns Resultado de `useMutation`; usa `resolveReinspection(user, request)` e invalida `executionKeys.all`, `reportKeys.all` y `dashboardKeys.all` (también en otras pestañas).
 */
export function useResolveReinspection() {
  const { user } = useAuthorization();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: ResolveReinspectionDto) => {
      if (!user) throw new Error("La sesión no está disponible.");
      return executionUseCases.resolveReinspection(user, request);
    },
    onSuccess: () =>
      invalidateKeys(queryClient, [
        executionKeys.all,
        reportKeys.all,
        dashboardKeys.all,
      ]),
  });
}
