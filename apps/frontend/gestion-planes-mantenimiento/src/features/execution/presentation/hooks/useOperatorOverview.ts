import { useQuery } from "@tanstack/react-query";
import { isOperator } from "#/shared/domain/auth/accessSpecs";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import { executionKeys } from "#/shared/query/queryKeys";
import { executionUseCases } from "../../composition";
import { useExecutionScope } from "./useExecutionScope";

export function useOperatorOverview() {
  const scope = useExecutionScope();
  const { can } = useAuthorization();
  return useQuery({
    queryKey: executionKeys.operatorOverview(scope?.operatorId),
    queryFn: () => executionUseCases.getOperatorOverview(),
    enabled: can(isOperator),
  });
}
