/**
 * Hook de mutación para ingerir lotes de lecturas; invalida lecturas, sensores y sistemas.
 */

import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  sensorKeys,
  sensorReadingKeys,
  systemKeys,
} from "#/shared/query/queryKeys";
import { invalidateKeys } from "#/shared/query/invalidateKeys";
import { sensorReadingUseCases } from "../../composition";
import type { IngestReadingInput } from "../../domain/entities/sensorReading";

/**
 * Mutación de ingesta (`sensorReadingUseCases.ingestReadings`).
 *
 * @returns Resultado de `useMutation`; al tener éxito invalida `sensorReadingKeys.all`, `sensorKeys.all` y `systemKeys.all`.
 */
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
