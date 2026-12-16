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
 * Envía lecturas simuladas al backend automáticamente mientras la vista de sensores está abierta.
 * Solo se ejecuta con los roles autorizados por la API para ingerir lecturas (técnico y admin).
 */
export function useSensorAutoSimulation() {
  const { can } = useAuthorization();
  const canIngest = can(canManageSensors);
  const systemsQuery = useSystems(canIngest, false);
  const systemIds = useMemo(
    () => (systemsQuery.data ?? []).map((system) => system.id),
    [systemsQuery.data],
  );

  useEffect(() => {
    if (!canIngest || systemIds.length === 0) return;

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
  }, [canIngest, systemIds]);
}
