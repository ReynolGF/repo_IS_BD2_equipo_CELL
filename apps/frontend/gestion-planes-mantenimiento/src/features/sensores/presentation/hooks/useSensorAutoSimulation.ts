/**
 * Hook de simulación de lecturas de sensores (opt-in). Solo envía lecturas simuladas al backend
 * cuando la persona usuaria lo activa explícitamente y su rol puede ingerir lecturas.
 */

import { useEffect, useMemo } from "react";
import { canManageSensors } from "#/shared/domain/auth/accessSpecs";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import { useSystems } from "#/features/systems/presentation/hooks/systemHooks";
import { sensorReadingUseCases } from "../../composition";
import {
  buildSimulatedReadings,
  SENSOR_SIMULATION_INTERVAL_MS,
} from "../../domain/entities/sensorSimulation";

/**
 * Envía lecturas simuladas al backend cada segundo mientras `enabled` sea verdadero y la
 * persona usuaria pueda ingerir lecturas (técnico o administrador).
 *
 * Es una utilidad de demostración **opt-in**: por defecto está desactivada para no escribir
 * datos simulados en MongoDB ni alterar el histórico real. Mientras está activa consulta los
 * sistemas visibles con `useSystems(true, false)` y llama a la ingesta con un lote de
 * temperatura, vibración y presión por sistema en cada tick, evitando solapamientos
 * (`inFlight`) y limpiando el temporizador al desactivarse o desmontarse.
 *
 * @param enabled - Activa la simulación (por defecto `false`).
 */
export function useSensorAutoSimulation(enabled = false) {
  const { can } = useAuthorization();
  const active = enabled && can(canManageSensors);
  const systemsQuery = useSystems(active, false);
  const systemIds = useMemo(
    () => (active ? (systemsQuery.data ?? []).map((system) => system.id) : []),
    [active, systemsQuery.data],
  );

  useEffect(() => {
    if (!active || systemIds.length === 0) return;

    let cancelled = false;
    let timer: number | undefined;
    let inFlight = false;

    const tick = async () => {
      if (cancelled || inFlight) return;
      inFlight = true;
      const timestamp = Date.now();
      try {
        await Promise.allSettled(
          systemIds.map((systemId) =>
            sensorReadingUseCases.ingestReadings(
              systemId,
              buildSimulatedReadings(systemId, timestamp),
            ),
          ),
        );
      } finally {
        inFlight = false;
      }
      if (!cancelled) {
        timer = window.setTimeout(
          () => void tick(),
          SENSOR_SIMULATION_INTERVAL_MS,
        );
      }
    };

    void tick();
    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [active, systemIds]);
}
