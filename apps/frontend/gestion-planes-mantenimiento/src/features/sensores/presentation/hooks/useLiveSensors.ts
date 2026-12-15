import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useAuthorization } from "#/features/auth";
import { GetLiveSensorsUseCase } from "../../application/use-cases/GetLiveSensorsUseCase";
import type { LiveSensorQuery } from "../../domain/entities/sensorSeries";
import { SensorService } from "../../infrastructure/services/sensorService";

export function useLiveSensors(input: LiveSensorQuery) {
  const { user } = useAuthorization();
  const useCase = useMemo(
    () => new GetLiveSensorsUseCase(new SensorService()),
    [],
  );
  const scope = {
    allLines: user?.role === "admin" || user?.role === "boss",
    lineIds: user?.lineIds ?? [],
  };
  const query: LiveSensorQuery = {
    ...(input.lineId ? { lineId: input.lineId } : {}),
    ...(input.systemId ? { systemId: input.systemId } : {}),
  };

  return useQuery({
    queryKey: ["sensors", "live", query, scope],
    queryFn: () => useCase.execute(query),
    enabled: Boolean(user),
    staleTime: 0,
    refetchInterval: 1_000,
    refetchIntervalInBackground: false,
    retry: 1,
  });
}
