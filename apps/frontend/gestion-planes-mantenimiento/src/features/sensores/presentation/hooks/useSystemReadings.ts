/**
 * Hook de consulta de lecturas crudas de un sistema; puede activar refresco cada segundo para la vista en vivo.
 */

import { useQuery } from "@tanstack/react-query";
import { sensorReadingKeys } from "#/shared/query/queryKeys";
import { sensorReadingUseCases } from "../../composition";
import type { SystemReadingsQuery } from "../../domain/entities/sensorReading";

/**
 * Consulta lecturas de un sistema (`listSystemReadings`).
 *
 * @param systemId - Sistema.
 * @param query - Filtros (`sensorType`, fechas, `limit`, `offset`).
 * @param options - `enabled` y `live` (activa `refetchInterval: 1000`).
 */
export function useSystemReadings(
  systemId: string,
  query: SystemReadingsQuery,
  options: { enabled?: boolean; live?: boolean } = {},
) {
  return useQuery({
    queryKey: sensorReadingKeys.system(systemId, query),
    queryFn: () =>
      sensorReadingUseCases.listSystemReadings(systemId, query),
    enabled: Boolean(systemId && (options.enabled ?? true)),
    refetchInterval: options.live ? 1000 : false,
  });
}
