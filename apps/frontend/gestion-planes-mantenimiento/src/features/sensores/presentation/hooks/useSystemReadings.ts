import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { ListSystemReadingsUseCase } from "../../application/use-cases/ListSystemReadingsUseCase";
import type { SystemReadingsQuery } from "../../domain/entities/sensorReading";
import { SensorReadingService } from "../../infrastructure/services/sensorReadingService";

export function useSystemReadings(
  systemId: string,
  query: SystemReadingsQuery,
  options: { enabled?: boolean; live?: boolean } = {},
) {
  const useCase = useMemo(
    () => new ListSystemReadingsUseCase(new SensorReadingService()),
    [],
  );
  return useQuery({
    queryKey: ["sensor-readings", "system", systemId, query],
    queryFn: () => useCase.readings(systemId, query),
    enabled: Boolean(systemId && (options.enabled ?? true)),
    refetchInterval: options.live ? 1000 : false,
  });
}
