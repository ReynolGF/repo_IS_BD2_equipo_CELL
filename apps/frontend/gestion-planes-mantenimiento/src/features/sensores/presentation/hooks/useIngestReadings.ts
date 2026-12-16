import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  sensorKeys,
  sensorReadingKeys,
  systemKeys,
} from "#/shared/query/queryKeys";
import { invalidateKeys } from "#/shared/query/invalidateKeys";
import { sensorReadingUseCases } from "../../composition";
import type { IngestReadingInput } from "../../domain/entities/sensorReading";

export function useIngestReadings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { systemId: string; readings: IngestReadingInput[] }) =>
      sensorReadingUseCases.ingestReadings(input.systemId, input.readings),
    onSuccess: () =>
      invalidateKeys(queryClient, [
        sensorReadingKeys.all,
        sensorKeys.all,
        systemKeys.all,
      ]),
  });
}
