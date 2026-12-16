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
