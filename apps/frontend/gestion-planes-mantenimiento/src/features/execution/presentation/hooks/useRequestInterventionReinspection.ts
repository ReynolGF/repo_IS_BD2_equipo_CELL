/**
 * Hook de mutación para solicitar una reinspección de una intervención; invalida ejecución y reportes.
 */

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import { executionKeys, reportKeys } from "#/shared/query/queryKeys";
import { invalidateKeys } from "#/shared/query/invalidateKeys";
import type { RequestInterventionReinspectionDto } from "../../application/schemas/execution.schemas";
import { executionUseCases } from "../../composition";

/**
 * Mutación de solicitud de reinspección.
 *
 * @returns Resultado de `useMutation`; usa `requestInterventionReinspection(user, request)` e invalida `executionKeys.all` y `reportKeys.all`.
 */
export function useRequestInterventionReinspection() {
  const { user } = useAuthorization();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: RequestInterventionReinspectionDto) => {
      if (!user) throw new Error("La sesión no está disponible.");
      return executionUseCases.requestInterventionReinspection(user, request);
    },
    onSuccess: () =>
      invalidateKeys(queryClient, [executionKeys.all, reportKeys.all]),
  });
}
