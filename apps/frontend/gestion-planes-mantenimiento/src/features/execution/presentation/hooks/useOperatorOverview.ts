/**
 * Hook de consulta de líneas y planes del operario; solo se habilita para usuarios con rol operario.
 */

import { useQuery } from "@tanstack/react-query";
import { isOperator } from "#/shared/domain/auth/accessSpecs";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import { executionKeys } from "#/shared/query/queryKeys";
import { executionUseCases } from "../../composition";
import { useExecutionScope } from "./useExecutionScope";

/**
 * Obtiene el resumen del operario (`getOperatorOverview`: planes por línea y líneas).
 *
 * @returns Resultado de `useQuery` habilitado solo si `can(isOperator)`.
 */
export function useOperatorOverview() {
  const scope = useExecutionScope();
  const { can } = useAuthorization();
  return useQuery({
    queryKey: executionKeys.operatorOverview(scope?.operatorId),
    queryFn: () => executionUseCases.getOperatorOverview(),
    enabled: can(isOperator),
  });
}
