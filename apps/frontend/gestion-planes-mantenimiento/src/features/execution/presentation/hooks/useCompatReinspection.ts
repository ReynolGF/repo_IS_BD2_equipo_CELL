/**
 * Hook de consulta del detalle de una reinspección con alcance de sesión.
 */

import { useQuery } from "@tanstack/react-query";
import { executionKeys } from "#/shared/query/queryKeys";
import { executionUseCases } from "../../composition";
import { useExecutionScope } from "./useExecutionScope";

/**
 * Consulta una reinspección por id (`executionUseCases.getCompatReinspection`).
 *
 * @param reinspectionId - Id de la reinspección o `undefined`.
 * @returns Resultado de `useQuery`; se habilita solo con alcance y id disponibles.
 */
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
