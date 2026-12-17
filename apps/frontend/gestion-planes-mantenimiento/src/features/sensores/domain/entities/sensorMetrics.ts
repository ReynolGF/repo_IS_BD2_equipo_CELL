/**
 * Unidades, umbrales de referencia definidos en frontend y clasificación de una lectura como `normal`, `warning` o `critical`.
 */

import type { SensorMetric } from "#/shared/types/domain";

/**
 * Clasificación de una lectura: `normal`, `warning` o `critical`.
 */
export type SensorReadingStatus = "normal" | "warning" | "critical";

/**
 * Unidades canónicas por métrica (°C, mm/s, kPa).
 */
export const SENSOR_METRIC_UNITS: Record<SensorMetric, string> = {
  temperature: "°C",
  vibration: "mm/s",
  pressure: "kPa",
};

/**
 * Umbrales de referencia para la vista de sensores. El backend no expone una
 * configuración de umbrales por sistema; si la planta define otros, se cambian aquí.
 */
export const SENSOR_METRIC_THRESHOLDS: Record<SensorMetric, number> = {
  temperature: 75,
  vibration: 4.5,
  pressure: 700,
};

/**
 * Clasifica una lectura según los umbrales de `SENSOR_METRIC_THRESHOLDS` y los criterios de criticidad de equipos (temperatura ≥ 90 crítica; vibración > 7.1 crítica; presión fuera de 400-800 crítica).
 *
 * @param metric - Magnitud medida.
 * @param value - Valor numérico.
 * @returns Estado `normal`, `warning` o `critical`.
 */
export function sensorMetricStatus(
  metric: SensorMetric,
  value: number,
): SensorReadingStatus {
  switch (metric) {
    case "temperature":
      if (value >= 90) return "critical";
      if (value >= 75) return "warning";
      return "normal";
    case "vibration":
      if (value > 7.1) return "critical";
      if (value >= 4.5) return "warning";
      return "normal";
    case "pressure":
      if (value < 400 || value > 800) return "critical";
      if (value < 500 || value > 700) return "warning";
      return "normal";
  }
}
