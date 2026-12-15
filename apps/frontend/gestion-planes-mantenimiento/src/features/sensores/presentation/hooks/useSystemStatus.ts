import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { ManageSystemStatusUseCase } from "../../application/use-cases/ManageSystemStatusUseCase";
import type { RawSystemStatus } from "../../domain/entities/sensorReading";
import { SensorReadingService } from "../../infrastructure/services/sensorReadingService";

export function useSystemStatus(systemId: string, enabled = true) {
  const useCase = useMemo(
    () => new ManageSystemStatusUseCase(new SensorReadingService()),
    [],
  );
  return useQuery({
    queryKey: ["sensor-readings", "status", "system", systemId],
    queryFn: () => useCase.system(systemId),
    enabled: Boolean(systemId && enabled),
  });
}

export function useLineSystemStatus(lineId: string, enabled = true) {
  const useCase = useMemo(
    () => new ManageSystemStatusUseCase(new SensorReadingService()),
    [],
  );
  return useQuery({
    queryKey: ["sensor-readings", "status", "line", lineId],
    queryFn: () => useCase.line(lineId),
    enabled: Boolean(lineId && enabled),
  });
}

export function useUpdateSystemStatus() {
  const queryClient = useQueryClient();
  const useCase = useMemo(
    () => new ManageSystemStatusUseCase(new SensorReadingService()),
    [],
  );
  return useMutation({
    mutationFn: (input: { systemId: string; status: RawSystemStatus }) =>
      useCase.update(input.systemId, input.status),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["sensor-readings", "status"],
      });
      void queryClient.invalidateQueries({ queryKey: ["systems"] });
      void queryClient.invalidateQueries({ queryKey: ["system"] });
      void queryClient.invalidateQueries({ queryKey: ["sensors"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
