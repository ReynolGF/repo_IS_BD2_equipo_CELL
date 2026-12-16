import { useQuery } from "@tanstack/react-query";
import { sensorReadingKeys } from "#/shared/query/queryKeys";
import { sensorReadingUseCases } from "../../composition";
import type { ReadingStatsQuery } from "../../domain/entities/sensorReading";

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
