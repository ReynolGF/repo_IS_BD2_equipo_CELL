import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { IngestReadingsUseCase } from "../../application/use-cases/IngestReadingsUseCase";
import type { IngestReadingInput } from "../../domain/entities/sensorReading";
import { SensorReadingService } from "../../infrastructure/services/sensorReadingService";

export function useIngestReadings() {
  const queryClient = useQueryClient();
  const useCase = useMemo(
    () => new IngestReadingsUseCase(new SensorReadingService()),
    [],
  );
  return useMutation({
    mutationFn: (input: { systemId: string; readings: IngestReadingInput[] }) =>
      useCase.execute(input.systemId, input.readings),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["sensor-readings"] });
      void queryClient.invalidateQueries({ queryKey: ["sensors"] });
      void queryClient.invalidateQueries({ queryKey: ["systems"] });
      void queryClient.invalidateQueries({ queryKey: ["system"] });
    },
  });
}
