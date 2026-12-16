import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import { executionKeys, reportKeys } from "#/shared/query/queryKeys";
import { invalidateKeys } from "#/shared/query/invalidateKeys";
import type { ResolveReinspectionDto } from "../../application/schemas/execution.schemas";
import { executionUseCases } from "../../composition";

export function useResolveReinspection() {
  const { user } = useAuthorization();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: ResolveReinspectionDto) => {
      if (!user) throw new Error("La sesión no está disponible.");
      return executionUseCases.resolveReinspection(user, request);
    },
    onSuccess: () =>
      invalidateKeys(queryClient, [executionKeys.all, reportKeys.all]),
  });
}
