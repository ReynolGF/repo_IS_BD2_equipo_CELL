/**
 * Hooks de consulta de estadísticas de lecturas por sistema y por línea.
 */

import { useQuery } from "@tanstack/react-query";
import { sensorReadingKeys } from "#/shared/query/queryKeys";
import { sensorReadingUseCases } from "../../composition";
import type { ReadingStatsQuery } from "../../domain/entities/sensorReading";

/**
 * Estadísticas de un sistema (`getSystemReadingStats`).
 *
 * @param systemId - Sistema.
 * @param query - Filtros de estadísticas.
 * @param enabled - Habilita la consulta (por defecto `true`).
 */
export function useSystemReadingStats(
  systemId: string,
  query: ReadingStatsQuery,
  enabled = true,
) {
  return useQuery({
    queryKey: sensorReadingKeys.statsSystem(systemId, query),
    queryFn: () =>
      sensorReadingUseCases.getSystemReadingStats(systemId, query),
    enabled: Boolean(systemId && enabled),
  });
}

/**
 * Estadísticas agregadas de una línea (`getLineReadingStats`).
 *
 * @param lineId - Línea.
 * @param query - Filtros de estadísticas.
 * @param enabled - Habilita la consulta.
 */
export function useLineReadingStats(
  lineId: string,
  query: ReadingStatsQuery,
  enabled = true,
) {
  return useQuery({
    queryKey: sensorReadingKeys.statsLine(lineId, query),
    queryFn: () => sensorReadingUseCases.getLineReadingStats(lineId, query),
    enabled: Boolean(lineId && enabled),
  });
}
