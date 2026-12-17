/**
 * Store externo (fuera de React) que conserva hasta 60 puntos en vivo por filtro para dibujar las gráficas de `LiveMonitoringPanel`.
 */

import type { SensorMetric } from "#/shared/types/domain";
import type { LiveSensorSnapshot } from "../../domain/entities/sensorSeries";

/**
 * Punto del buffer en vivo: instante, clave de filtro y valores por métrica.
 */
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

/**
 * Instancia única de `LiveHistoryStore`.
 *
 * `record(filterKey, systemId, snapshot)` agrega un punto si cambia el instante; si cambia el filtro reinicia el buffer. Notifica a los suscriptores (`useSyncExternalStore`). Máximo 60 puntos.
 */
export const liveHistoryStore = new LiveHistoryStore();
