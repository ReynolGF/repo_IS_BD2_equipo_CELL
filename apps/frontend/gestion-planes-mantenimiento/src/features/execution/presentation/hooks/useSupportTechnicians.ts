import { useQuery } from "@tanstack/react-query";
import { executionKeys } from "#/shared/query/queryKeys";
import { executionUseCases } from "../../composition";
import { useExecutionScope } from "./useExecutionScope";

export function useSupportTechnicians(planId: string | undefined) {
  const scope = useExecutionScope();
  return useQuery({
    queryKey: executionKeys.supportTechnicians(planId, scope),
    queryFn: () => {
      if (!scope || !planId) {
        throw new Error("La sesión o el plan no están disponibles.");
      }
      return executionUseCases.getSupportTechnicians(scope, planId);
    },
    enabled: Boolean(scope && planId),
  });
}
