import { useQuery } from "@tanstack/react-query";
import { sensorReadingKeys } from "#/shared/query/queryKeys";
import { sensorReadingUseCases } from "../../composition";
import type { SystemReadingsQuery } from "../../domain/entities/sensorReading";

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
