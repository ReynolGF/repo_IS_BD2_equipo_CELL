import { useQuery } from "@tanstack/react-query";
import { executionKeys } from "#/shared/query/queryKeys";
import { executionUseCases } from "../../composition";
import { useExecutionScope } from "./useExecutionScope";

export function useCompatReinspection(reinspectionId: string | undefined) {
  const scope = useExecutionScope();
  return useQuery({
    queryKey: executionKeys.compatReinspection(reinspectionId, scope),
    queryFn: () => {
      if (!scope || !reinspectionId) {
        throw new Error("La sesión o la reinspección no están disponibles.");
      }
      return executionUseCases.getCompatReinspection(scope, reinspectionId);
    },
    enabled: Boolean(scope && reinspectionId),
  });
}
