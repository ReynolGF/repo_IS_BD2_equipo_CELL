/**
 * Utilidad que invalida en bloque varias familias de consultas de TanStack Query tras una mutación y avisa a las demás pestañas del navegador.
 */

import type { QueryClient, QueryKey } from "@tanstack/react-query";
import { broadcastInvalidation } from "./crossTabSync";

/** Invalida en bloque varias familias de consultas tras una mutación y lo comunica al resto de pestañas. */
export function invalidateKeys(
  queryClient: QueryClient,
  keys: readonly QueryKey[],
): void {
  for (const queryKey of keys) {
    void queryClient.invalidateQueries({ queryKey });
  }
  broadcastInvalidation(keys);
}
