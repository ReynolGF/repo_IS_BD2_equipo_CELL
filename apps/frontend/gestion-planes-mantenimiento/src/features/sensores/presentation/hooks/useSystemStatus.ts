/**
 * Hooks de consulta y mutación del estado operativo de equipos y líneas (con caché Redis en el backend).
 */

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

/**
 * Consulta el estado operativo vigente de un sistema (`GET /equipment/{id}/status`).
 *
 * @param systemId - Sistema.
 * @param enabled - Habilita la consulta.
 */
export function useSystemStatus(systemId: string, enabled = true) {
  return useQuery({
    queryKey: sensorReadingKeys.statusSystem(systemId),
    queryFn: () => sensorReadingUseCases.getSystemOperationalStatus(systemId),
    enabled: Boolean(systemId && enabled),
  });
}

/**
 * Consulta el estado de todos los equipos de una línea (`GET /lines/{id}/equipment-status`).
 *
 * @param lineId - Línea.
 * @param enabled - Habilita la consulta.
 */
export function useLineSystemStatus(lineId: string, enabled = true) {
  return useQuery({
    queryKey: sensorReadingKeys.statusLine(lineId),
    queryFn: () => sensorReadingUseCases.listLineSystemStatus(lineId),
    enabled: Boolean(lineId && enabled),
  });
}

/**
 * Mutación de cambio de estado operativo (`PUT /equipment/{id}/status` + lectura).
 *
 * @returns Resultado de `useMutation`; al tener éxito invalida estados, sistemas, sensores y panel.
 */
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
