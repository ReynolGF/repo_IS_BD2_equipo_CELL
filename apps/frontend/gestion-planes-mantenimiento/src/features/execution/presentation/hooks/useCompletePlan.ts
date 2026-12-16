import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import {
  executionKeys,
  planKeys,
  reportKeys,
} from "#/shared/query/queryKeys";
import { invalidateKeys } from "#/shared/query/invalidateKeys";
import { executionUseCases } from "../../composition";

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
      ]),
  });
}
