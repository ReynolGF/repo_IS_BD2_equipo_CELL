/**
 * Hook de consulta en vivo con sondeo cada segundo; registra cada instantánea en `liveHistoryStore`.
 */

import { useQuery } from "@tanstack/react-query";
import { canViewAllLines } from "#/shared/domain/auth/accessSpecs";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import { sensorKeys } from "#/shared/query/queryKeys";
import { sensorUseCases } from "../../composition";
import type { LiveSensorQuery } from "../../domain/entities/sensorSeries";
import { liveHistoryStore } from "../state/liveHistoryStore";

/**
 * Consulta la instantánea en vivo del sistema indicado.
 *
 * @param input - `systemId?` y `lineId?`.
 * @returns Resultado de `useQuery` con `refetchInterval: 1000`, sin sondeo en segundo plano y con alcance de líneas en la clave. Efecto secundario: llama a `liveHistoryStore.record(filterKey, systemId, snapshot)` en cada respuesta. El servicio devuelve una instantánea vacía si no hay `systemId`.
 */
export function useLiveSensors(input: LiveSensorQuery) {
  const { user, can } = useAuthorization();
  const scope = {
    allLines: can(canViewAllLines),
    lineIds: user?.lineIds ?? [],
  };
  const query: LiveSensorQuery = {
    ...(input.lineId ? { lineId: input.lineId } : {}),
    ...(input.systemId ? { systemId: input.systemId } : {}),
  };
  const filterKey = `${input.lineId ?? ""}|${input.systemId ?? ""}`;

  return useQuery({
    queryKey: sensorKeys.live(query, scope),
    queryFn: async () => {
      const snapshot = await sensorUseCases.getLiveSensors(query);
      liveHistoryStore.record(filterKey, input.systemId ?? "", snapshot);
      return snapshot;
    },
    enabled: Boolean(user),
    staleTime: 0,
    refetchInterval: 1_000,
    refetchIntervalInBackground: false,
    retry: 1,
  });
}
