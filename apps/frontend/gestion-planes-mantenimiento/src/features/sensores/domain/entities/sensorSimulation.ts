/**
 * Generador determinista de lecturas simuladas de temperatura, vibración y presión por sistema y segundo, dentro de los rangos plausibles del backend.
 */

import type { IngestReadingInput, RawSensorType } from "./sensorReading";

/** Intervalo entre lotes simulados; coincide con el refresco de las vistas en vivo. */
export const SENSOR_SIMULATION_INTERVAL_MS = 1000;

const SENSOR_SEED_OFFSET: Record<RawSensorType, number> = {
  temperature: 0,
  vibration: 1,
  pressure: 2,
};

function hash(value: string): number {
  let result = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    result ^= value.charCodeAt(index);
    result = Math.imul(result, 16777619);
  }
  return result >>> 0;
}

function pseudoNoise(seed: number, tick: number): number {
  const value = Math.sin(seed * 0.001 + tick * 12.9898) * 43758.5453;
  return value - Math.floor(value);
}

function round(value: number, decimals: number): number {
  return Number(value.toFixed(decimals));
}

/**
 * Valor simulado y determinista por sistema, sensor y segundo.
 * Se mantiene dentro de los rangos plausibles que valida el backend.
 */
function simulatedSensorValue(
  systemId: string,
  sensorType: RawSensorType,
  timestampMs: number,
): number {
  const baseSeed = hash(systemId);
  const shift = baseSeed % 3;
  const phase = ((baseSeed * 37) % 360) * (Math.PI / 180);
  const seconds = timestampMs / 1000;
  const tick = Math.floor(seconds);
  const jitter = (sensorType: RawSensorType) =>
    pseudoNoise(baseSeed + SENSOR_SEED_OFFSET[sensorType] * 97, tick) - 0.5;

  if (sensorType === "temperature") {
    return round(
      56 +
        shift * 2.5 +
        Math.sin(seconds / 18 + phase) * 9 +
        jitter(sensorType) * 3,
      1,
    );
  }

  if (sensorType === "vibration") {
    return Math.max(
      0,
      round(
        2.1 +
          shift * 0.35 +
          Math.sin(seconds / 5 + phase) * 0.9 +
          jitter(sensorType) * 0.35,
        2,
      ),
    );
  }

  return Math.max(
    0,
    round(
      540 +
        shift * 35 +
        Math.sin(seconds / 10 + phase) * 45 +
        jitter(sensorType) * 10,
      1,
    ),
  );
}

/** Construye el lote de temperatura, vibración y presión para un sistema e instante. */
export function buildSimulatedReadings(
  systemId: string,
  timestampMs: number,
): IngestReadingInput[] {
  const measuredAt = new Date(timestampMs).toISOString();
  return (
    ["temperature", "vibration", "pressure"] as const
  ).map((sensorType) => ({
    sensor_type: sensorType,
    measured_at: measuredAt,
    value: simulatedSensorValue(systemId, sensorType, timestampMs),
  }));
}
