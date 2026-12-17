/**
 * Hook de consulta de la bandeja de reinspecciones con filtros y alcance.
 */

import { useQuery } from "@tanstack/react-query";
import { executionKeys } from "#/shared/query/queryKeys";
import type { CompatReinspectionFilters } from "../../domain/entities/executionPlan";
import { executionUseCases } from "../../composition";
import { useExecutionScope } from "./useExecutionScope";

/**
 * Lista reinspecciones según filtros (`status`, `planId`).
 *
 * @param filters - Filtros de estado/plan.
 * @returns Resultado de `useQuery` con clave que incluye filtros y alcance de sesión.
 */
export function useCompatReinspections(filters: CompatReinspectionFilters) {
  const scope = useExecutionScope();
  return useQuery({
    queryKey: executionKeys.compatReinspections(filters, scope),
    queryFn: () => {
      if (!scope) throw new Error("La sesión no está disponible.");
      return executionUseCases.listCompatReinspections(scope, filters);
    },
    enabled: Boolean(scope),
  });
}
