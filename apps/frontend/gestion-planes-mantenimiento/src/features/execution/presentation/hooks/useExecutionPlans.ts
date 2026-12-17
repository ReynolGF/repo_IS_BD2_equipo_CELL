/**
 * Hook de consulta de los planes en ejecución visibles según el alcance de sesión.
 */

import { useQuery } from "@tanstack/react-query";
import { executionKeys } from "#/shared/query/queryKeys";
import { executionUseCases } from "../../composition";
import { useExecutionScope } from "./useExecutionScope";

/**
 * Lista los planes de ejecución (`executionUseCases.listExecutionPlans(scope)`).
 *
 * @returns Resultado de `useQuery` con clave `executionKeys.list(scope)`; se deshabilita sin sesión.
 */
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
