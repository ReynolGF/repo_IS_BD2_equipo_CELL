/**
 * Utilidad que invalida en bloque varias familias de consultas de TanStack Query tras una mutación.
 */

import type { QueryClient, QueryKey } from "@tanstack/react-query";

/** Invalida en bloque varias familias de consultas tras una mutación. */
export function invalidateKeys(
  queryClient: QueryClient,
  keys: readonly QueryKey[],
): void {
  for (const queryKey of keys) {
    void queryClient.invalidateQueries({ queryKey });
  }
}
