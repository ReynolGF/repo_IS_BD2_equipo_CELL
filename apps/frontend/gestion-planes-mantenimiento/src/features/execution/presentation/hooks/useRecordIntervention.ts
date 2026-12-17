/**
 * Hook de mutación para registrar una intervención; invalida ejecución, planes, reportes, panel y operarios.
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
import type { RecordInterventionDto } from "../../application/schemas/execution.schemas";
import { executionUseCases } from "../../composition";

/**
 * Mutación de registro de intervención.
 *
 * @returns Resultado de `useMutation`; llama a `executionUseCases.recordIntervention(user, request)` y al tener éxito invalida `executionKeys.all`, `planKeys.all`, `reportKeys.all`, `dashboardKeys.all` y `operatorKeys.all` (también en otras pestañas).
 */
export function useRecordIntervention() {
  const { user } = useAuthorization();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: RecordInterventionDto) => {
      if (!user) throw new Error("La sesión no está disponible.");
      return executionUseCases.recordIntervention(user, request);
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
