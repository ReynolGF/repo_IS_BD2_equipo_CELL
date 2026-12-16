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

export const SENSOR_METRICS: SensorMetric[] = [
  "temperature",
  "vibration",
  "pressure",
];

export interface SensorsSearch {
  system: string;
  line: string;
  range: SensorRange;
  metric: SensorMetric;
}

export const METRIC_ICONS: Record<SensorMetric, typeof Thermometer> = {
  temperature: Thermometer,
  vibration: Activity,
  pressure: Gauge,
};

export const METRIC_COLORS: Record<SensorMetric, string> = {
  temperature: "var(--danger)",
  vibration: "var(--primary)",
  pressure: "var(--accent)",
};

export const RANGE_LABELS: Record<SensorRange, string> = {
  "1h": "Última hora",
  "6h": "Últimas 6 horas",
  "24h": "Últimas 24 horas",
  "7d": "Últimos 7 días",
  "30d": "Últimos 30 días",
};

export const RANGE_OPTIONS: SensorRange[] = ["1h", "6h", "24h", "7d", "30d"];

export const STATUS_META: Record<
  SensorReadingStatus,
  { label: string; tone: BadgeTone }
> = {
  normal: { label: "Normal", tone: "success" },
  warning: { label: "Cerca del umbral", tone: "warning" },
  critical: { label: "Sobre umbral", tone: "danger" },
};

export const liveClockFormatter = new Intl.DateTimeFormat("es-CO", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

export function average(values: number[]): number {
  return values.length > 0
    ? values.reduce((sum, value) => sum + value, 0) / values.length
    : 0;
}

export function aggregateStatus(system: LiveSensorSystem): SensorReadingStatus {
  const statuses = Object.values(system.metrics)
    .filter((reading): reading is LiveSensorReading => Boolean(reading))
    .map((reading) => reading.status);
  if (statuses.includes("critical")) return "critical";
  if (statuses.includes("warning")) return "warning";
  return "normal";
}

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
