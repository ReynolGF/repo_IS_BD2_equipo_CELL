import { useEffect, useMemo } from "react";
import { useAuthorization } from "#/features/auth";
import { useSystems } from "#/features/systems/presentation/hooks/useSystems";
import { IngestReadingsUseCase } from "../../application/use-cases/IngestReadingsUseCase";
import {
  buildSimulatedReadings,
  SENSOR_SIMULATION_INTERVAL_MS,
} from "../../domain/entities/sensorSimulation";
import { SensorReadingService } from "../../infrastructure/services/sensorReadingService";

/**
 * Envía lecturas simuladas al backend automáticamente mientras la vista de sensores está abierta.
 * Solo se ejecuta con los roles autorizados por la API para ingerir lecturas (técnico y admin).
 */
export function useSensorAutoSimulation() {
  const { user } = useAuthorization();
  const canIngest = user?.role === "technician" || user?.role === "admin";
  const systemsQuery = useSystems(canIngest);
  const systems = systemsQuery.data;
  const systemIds = useMemo(
    () => (systems ?? []).map((system) => system.id),
    [systems],
  );
  const ingestReadings = useMemo(
    () => new IngestReadingsUseCase(new SensorReadingService()),
    [],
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
            ingestReadings.execute(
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
  }, [canIngest, ingestReadings, systemIds]);
}
