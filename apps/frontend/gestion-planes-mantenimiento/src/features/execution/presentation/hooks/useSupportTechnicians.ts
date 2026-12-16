/**
 * Hook de consulta de los técnicos de apoyo candidatos para un plan (creadores de tareas y validadores del plan).
 */

import { useQuery } from "@tanstack/react-query";
import { executionKeys } from "#/shared/query/queryKeys";
import { executionUseCases } from "../../composition";
import { useExecutionScope } from "./useExecutionScope";

/**
 * Obtiene los técnicos de apoyo de un plan (`getSupportTechnicians(scope, planId)`).
 *
 * @param planId - Plan del que se derivan los candidatos.
 * @returns Resultado de `useQuery` habilitado con alcance y plan.
 */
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
