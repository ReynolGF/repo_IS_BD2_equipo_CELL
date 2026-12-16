import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import {
  executionKeys,
  planKeys,
  reportKeys,
} from "#/shared/query/queryKeys";
import { invalidateKeys } from "#/shared/query/invalidateKeys";
import type { RecordInterventionDto } from "../../application/schemas/execution.schemas";
import { executionUseCases } from "../../composition";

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
      ]),
  });
}
