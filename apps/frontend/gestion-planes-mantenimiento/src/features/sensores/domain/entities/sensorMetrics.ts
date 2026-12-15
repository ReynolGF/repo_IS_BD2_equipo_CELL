import type { SensorMetric } from "#/shared/types/domain";

export type SensorReadingStatus = "normal" | "warning" | "critical";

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
