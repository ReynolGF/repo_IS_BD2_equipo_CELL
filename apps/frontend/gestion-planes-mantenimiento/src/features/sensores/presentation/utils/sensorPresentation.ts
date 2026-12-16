/**
 * Constantes y funciones de presentación para la página de sensores: iconos, colores, etiquetas de rango, estados, promedio, estado agregado y datos para la gráfica histórica.
 */

import { Activity, Gauge, Thermometer } from "lucide-react";
import type { SensorMetric } from "#/shared/types/domain";
import { formatDate } from "#/shared/utils/formatDate";
import { formatTime } from "#/shared/utils/formatTime";
import type { BadgeTone } from "#/shared/types/ui";
import type {
  LiveSensorReading,
  LiveSensorSystem,
  SensorRange,
  SensorSeries,
} from "../../domain/entities/sensorSeries";
import type { SensorReadingStatus } from "../../domain/entities/sensorMetrics";

/**
 * Lista ordenada de métricas de sensores mostradas en la UI.
 */
export const SENSOR_METRICS: SensorMetric[] = [
  "temperature",
  "vibration",
  "pressure",
];

/**
 * Search params de la página de sensores (`system`, `line`, `range`, `metric`).
 */
export interface SensorsSearch {
  system: string;
  line: string;
  range: SensorRange;
  metric: SensorMetric;
}

/**
 * Icono Lucide asociado a cada métrica.
 */
export const METRIC_ICONS: Record<SensorMetric, typeof Thermometer> = {
  temperature: Thermometer,
  vibration: Activity,
  pressure: Gauge,
};

/**
 * Color CSS asociado a cada métrica.
 */
export const METRIC_COLORS: Record<SensorMetric, string> = {
  temperature: "var(--danger)",
  vibration: "var(--primary)",
  pressure: "var(--accent)",
};

/**
 * Etiquetas en español de las ventanas históricas.
 */
export const RANGE_LABELS: Record<SensorRange, string> = {
  "1h": "Última hora",
  "6h": "Últimas 6 horas",
  "24h": "Últimas 24 horas",
  "7d": "Últimos 7 días",
  "30d": "Últimos 30 días",
};

/**
 * Ventanas históricas disponibles en orden.
 */
export const RANGE_OPTIONS: SensorRange[] = ["1h", "6h", "24h", "7d", "30d"];

/**
 * Etiqueta y tono de badge por estado de lectura (`normal`, `warning`, `critical`).
 */
export const STATUS_META: Record<
  SensorReadingStatus,
  { label: string; tone: BadgeTone }
> = {
  normal: { label: "Normal", tone: "success" },
  warning: { label: "Cerca del umbral", tone: "warning" },
  critical: { label: "Sobre umbral", tone: "danger" },
};

/**
 * Formateador `Intl.DateTimeFormat` de hora con segundos para el eje de las gráficas en vivo.
 */
export const liveClockFormatter = new Intl.DateTimeFormat("es-CO", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

/**
 * Calcula el promedio de una lista de números.
 *
 * @param values - Valores numéricos.
 * @returns Promedio o `0` si la lista está vacía.
 */
export function average(values: number[]): number {
  return values.length > 0
    ? values.reduce((sum, value) => sum + value, 0) / values.length
    : 0;
}

/**
 * Calcula el estado agregado de un sistema en vivo: `critical` si alguna métrica es crítica, `warning` si alguna lo es, `normal` en caso contrario.
 *
 * @param system - Sistema con lecturas en vivo.
 * @returns Estado agregado.
 */
export function aggregateStatus(system: LiveSensorSystem): SensorReadingStatus {
  const statuses = Object.values(system.metrics)
    .filter((reading): reading is LiveSensorReading => Boolean(reading))
    .map((reading) => reading.status);
  if (statuses.includes("critical")) return "critical";
  if (statuses.includes("warning")) return "warning";
  return "normal";
}

/**
 * Punto etiqueta/valor usado por los gráficos SVG.
 */
export interface ChartPoint {
  label: string;
  value: number;
}

/** Promedia las series de la métrica por instante para dibujar una sola curva histórica. */
export function buildHistoryChartData(
  series: SensorSeries[],
  range: SensorRange,
): ChartPoint[] {
  if (series.length === 0) return [];
  const grouped = new Map<number, { sum: number; count: number; date: Date }>();
  for (const item of series) {
    for (const point of item.points) {
      const key = point.timestamp.getTime();
      const current = grouped.get(key);
      if (current) {
        current.sum += point.value;
        current.count += 1;
      } else {
        grouped.set(key, {
          sum: point.value,
          count: 1,
          date: point.timestamp,
        });
      }
    }
  }
  return [...grouped.values()]
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .map((entry) => ({
      label:
        range === "7d" || range === "30d"
          ? formatDate(entry.date)
          : formatTime(entry.date),
      value: Number((entry.sum / entry.count).toFixed(2)),
    }));
}
