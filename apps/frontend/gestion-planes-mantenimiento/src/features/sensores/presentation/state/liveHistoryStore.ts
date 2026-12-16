import type { SensorMetric } from "#/shared/types/domain";
import type { LiveSensorSnapshot } from "../../domain/entities/sensorSeries";

export interface LiveChartPoint {
  timestamp: Date;
  filterKey: string;
  values: Partial<Record<SensorMetric, number>>;
}

const MAX_POINTS = 60;
const METRICS: SensorMetric[] = ["temperature", "vibration", "pressure"];
const EMPTY_HISTORY: LiveChartPoint[] = [];

/**
 * Buffer en memoria de las últimas lecturas en vivo (máximo 60) para la gráfica.
 * Vive fuera de React para registrar cada respuesta del sondeo sin efectos de sincronización.
 */
class LiveHistoryStore {
  private points: LiveChartPoint[] = EMPTY_HISTORY;
  private filterKey = "";
  private readonly listeners = new Set<() => void>();

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): LiveChartPoint[] => this.points;

  record(filterKey: string, systemId: string, snapshot: LiveSensorSnapshot) {
    const system =
      snapshot.systems.find((item) => item.systemId === systemId) ??
      snapshot.systems[0];
    if (!system) return;

    const values: Partial<Record<SensorMetric, number>> = {};
    for (const metric of METRICS) {
      const reading = system.metrics[metric];
      if (reading) values[metric] = reading.value;
    }
    if (Object.keys(values).length === 0) return;

    if (this.filterKey !== filterKey) {
      this.filterKey = filterKey;
      this.points = [
        { timestamp: snapshot.timestamp, filterKey, values },
      ];
    } else {
      const last = this.points.at(-1);
      if (last?.timestamp.getTime() === snapshot.timestamp.getTime()) return;
      this.points = [
        ...this.points,
        { timestamp: snapshot.timestamp, filterKey, values },
      ].slice(-MAX_POINTS);
    }
    for (const listener of this.listeners) listener();
  }
}

export const liveHistoryStore = new LiveHistoryStore();
