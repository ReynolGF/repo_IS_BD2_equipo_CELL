import { useQuery } from "@tanstack/react-query";
import { executionKeys } from "#/shared/query/queryKeys";
import { executionUseCases } from "../../composition";
import { useExecutionScope } from "./useExecutionScope";

export function useExecutionPlans() {
  const scope = useExecutionScope();
  return useQuery({
    queryKey: executionKeys.list(scope),
    queryFn: () => {
      if (!scope) throw new Error("La sesión no está disponible.");
      return executionUseCases.listExecutionPlans(scope);
    },
    enabled: Boolean(scope),
  });
}
