import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  dashboardKeys,
  sensorKeys,
  sensorReadingKeys,
  systemKeys,
} from "#/shared/query/queryKeys";
import { invalidateKeys } from "#/shared/query/invalidateKeys";
import { sensorReadingUseCases } from "../../composition";
import type { RawSystemStatus } from "../../domain/entities/sensorReading";

export function useSystemStatus(systemId: string, enabled = true) {
  return useQuery({
    queryKey: sensorReadingKeys.statusSystem(systemId),
    queryFn: () => sensorReadingUseCases.getSystemOperationalStatus(systemId),
    enabled: Boolean(systemId && enabled),
  });
}

export function useLineSystemStatus(lineId: string, enabled = true) {
  return useQuery({
    queryKey: sensorReadingKeys.statusLine(lineId),
    queryFn: () => sensorReadingUseCases.listLineSystemStatus(lineId),
    enabled: Boolean(lineId && enabled),
  });
}

export function useUpdateSystemStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { systemId: string; status: RawSystemStatus }) =>
      sensorReadingUseCases.updateSystemOperationalStatus(
        input.systemId,
        input.status,
      ),
    onSuccess: () =>
      invalidateKeys(queryClient, [
        sensorReadingKeys.statusAll,
        systemKeys.all,
        sensorKeys.all,
        dashboardKeys.all,
      ]),
  });
}
