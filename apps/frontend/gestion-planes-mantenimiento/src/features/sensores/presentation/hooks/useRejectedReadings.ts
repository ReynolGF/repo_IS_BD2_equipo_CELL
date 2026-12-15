import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { ListSystemReadingsUseCase } from "../../application/use-cases/ListSystemReadingsUseCase";
import { SensorReadingService } from "../../infrastructure/services/sensorReadingService";

export function useRejectedReadings(
  systemId: string,
  options: { enabled?: boolean; limit?: number; offset?: number } = {},
) {
  const useCase = useMemo(
    () => new ListSystemReadingsUseCase(new SensorReadingService()),
    [],
  );
  const query = {
    ...(options.limit !== undefined ? { limit: options.limit } : {}),
    ...(options.offset !== undefined ? { offset: options.offset } : {}),
  };
  return useQuery({
    queryKey: ["sensor-readings", "rejected", systemId, query],
    queryFn: () => useCase.rejected(systemId, query),
    enabled: Boolean(systemId && (options.enabled ?? true)),
  });
}
