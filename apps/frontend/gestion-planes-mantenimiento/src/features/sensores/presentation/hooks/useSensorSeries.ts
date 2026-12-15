import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useAuthorization } from "#/features/auth";
import type { SensorMetric } from "#/shared/types/domain";
import { GetSensorSeriesUseCase } from "../../application/use-cases/GetSensorSeriesUseCase";
import type {
  SensorHistoryQuery,
  SensorRange,
} from "../../domain/entities/sensorSeries";
import { SensorService } from "../../infrastructure/services/sensorService";

interface UseSensorSeriesInput {
  lineId?: string;
  systemId?: string;
  metric?: SensorMetric;
  range: SensorRange;
}

export function useSensorSeries(input: UseSensorSeriesInput) {
  const { user } = useAuthorization();
  const useCase = useMemo(
    () => new GetSensorSeriesUseCase(new SensorService()),
    [],
  );
  const scope = {
    allLines: user?.role === "admin" || user?.role === "boss",
    lineIds: user?.lineIds ?? [],
  };
  const query: SensorHistoryQuery = {
    ...(input.lineId ? { lineId: input.lineId } : {}),
    ...(input.systemId ? { systemId: input.systemId } : {}),
    ...(input.metric ? { metric: input.metric } : {}),
    range: input.range,
  };

  return useQuery({
    queryKey: ["sensors", "history", query, scope],
    queryFn: () => useCase.execute(query, scope),
    enabled: Boolean(user),
    staleTime: 15_000,
    refetchInterval: 30_000,
  });
}
