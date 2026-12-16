import { useQuery } from "@tanstack/react-query";
import { sensorReadingKeys } from "#/shared/query/queryKeys";
import { sensorReadingUseCases } from "../../composition";

export function useRejectedReadings(
  systemId: string,
  options: { enabled?: boolean; limit?: number; offset?: number } = {},
) {
  const query = {
    ...(options.limit !== undefined ? { limit: options.limit } : {}),
    ...(options.offset !== undefined ? { offset: options.offset } : {}),
  };
  return useQuery({
    queryKey: sensorReadingKeys.rejected(systemId, query),
    queryFn: () => sensorReadingUseCases.listRejectedReadings(systemId, query),
    enabled: Boolean(systemId && (options.enabled ?? true)),
  });
}
