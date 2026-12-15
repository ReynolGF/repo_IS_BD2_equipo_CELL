import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { GetReadingStatsUseCase } from "../../application/use-cases/GetReadingStatsUseCase";
import type { ReadingStatsQuery } from "../../domain/entities/sensorReading";
import { SensorReadingService } from "../../infrastructure/services/sensorReadingService";

export function useSystemReadingStats(
  systemId: string,
  query: ReadingStatsQuery,
  enabled = true,
) {
  const useCase = useMemo(
    () => new GetReadingStatsUseCase(new SensorReadingService()),
    [],
  );
  return useQuery({
    queryKey: ["sensor-readings", "stats", "system", systemId, query],
    queryFn: () => useCase.system(systemId, query),
    enabled: Boolean(systemId && enabled),
  });
}

export function useLineReadingStats(
  lineId: string,
  query: ReadingStatsQuery,
  enabled = true,
) {
  const useCase = useMemo(
    () => new GetReadingStatsUseCase(new SensorReadingService()),
    [],
  );
  return useQuery({
    queryKey: ["sensor-readings", "stats", "line", lineId, query],
    queryFn: () => useCase.line(lineId, query),
    enabled: Boolean(lineId && enabled),
  });
}
