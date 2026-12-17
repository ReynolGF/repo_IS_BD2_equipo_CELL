/**
 * Hook de consulta de series históricas de sensores con alcance de líneas y refresco periódico.
 */

import { useQuery } from "@tanstack/react-query";
import { canViewAllLines } from "#/shared/domain/auth/accessSpecs";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import { sensorKeys } from "#/shared/query/queryKeys";
import type { SensorMetric } from "#/shared/types/domain";
import { sensorUseCases } from "../../composition";
import type {
  SensorHistoryQuery,
  SensorRange,
} from "../../domain/entities/sensorSeries";

interface UseSensorSeriesInput {
  lineId?: string;
  systemId?: string;
  metric?: SensorMetric;
  range: SensorRange;
}

/**
 * Consulta series históricas (`sensorUseCases.getSensorSeries`).
 *
 * @param input - `lineId?`, `systemId?`, `metric?` y `range`.
 * @returns Resultado de `useQuery` con `staleTime` de 15 s y `refetchInterval` de 30 s; se deshabilita sin usuario.
 */
export function useSensorSeries(input: UseSensorSeriesInput) {
  const { user, can } = useAuthorization();
  const scope = {
    allLines: can(canViewAllLines),
    lineIds: user?.lineIds ?? [],
  };
  const query: SensorHistoryQuery = {
    ...(input.lineId ? { lineId: input.lineId } : {}),
    ...(input.systemId ? { systemId: input.systemId } : {}),
    ...(input.metric ? { metric: input.metric } : {}),
    range: input.range,
  };

  return useQuery({
    queryKey: sensorKeys.history(query, scope),
    queryFn: () => sensorUseCases.getSensorSeries(query, scope),
    enabled: Boolean(user),
    staleTime: 15_000,
    refetchInterval: 30_000,
  });
}
