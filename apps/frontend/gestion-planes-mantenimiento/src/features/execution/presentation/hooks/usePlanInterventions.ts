/**
 * Hook de consulta de las intervenciones de un plan.
 */

import { useQuery } from "@tanstack/react-query";
import { executionKeys } from "#/shared/query/queryKeys";
import { executionUseCases } from "../../composition";
import { useExecutionScope } from "./useExecutionScope";

/**
 * Lista las intervenciones de un plan (`listPlanInterventions(scope, planId)`).
 *
 * @param planId - Plan a consultar.
 * @returns Resultado de `useQuery` habilitado con alcance y plan.
 */
export function usePlanInterventions(planId: string | undefined) {
  const scope = useExecutionScope();
  return useQuery({
    queryKey: executionKeys.planInterventions(planId, scope),
    queryFn: () => {
      if (!scope || !planId) {
        throw new Error("La sesión o el plan no están disponibles.");
      }
      return executionUseCases.listPlanInterventions(scope, planId);
    },
    enabled: Boolean(scope && planId),
  });
}
