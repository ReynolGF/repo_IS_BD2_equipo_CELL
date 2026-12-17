/**
 * Implementación de `SensorRepository`: arma series históricas y la instantánea en vivo consultando equipos, líneas y lecturas de la API.
 */

import type { SensorMetric } from "#/shared/types/domain";
import { BaseHttpService } from "#/shared/http/BaseHttpService";
import type { HttpClient } from "#/shared/http/httpClient";
import {
  SENSOR_METRIC_THRESHOLDS,
  SENSOR_METRIC_UNITS,
  sensorMetricStatus,
} from "../../domain/entities/sensorMetrics";
import type {
  LiveSensorQuery,
  LiveSensorReading,
  LiveSensorSnapshot,
  SensorHistoryQuery,
  SensorPoint,
  SensorScope,
  SensorSeries,
} from "../../domain/entities/sensorSeries";
import type { SensorRepository } from "../../domain/repositories/sensorRepository";
import {
  sensorLinePageSchema,
  sensorReadingPageSchema,
  sensorSystemPageSchema,
} from "../schemas/sensorApi.schema";

interface SystemReference {
  id: string;
  name: string;
  lineId: string;
  lineName: string;
  lineIds: string[];
}

const RANGE_MS: Record<SensorHistoryQuery["range"], number> = {
  "1h": 60 * 60 * 1000,
  "6h": 6 * 60 * 60 * 1000,
  "24h": 24 * 60 * 60 * 1000,
  "7d": 7 * 24 * 60 * 60 * 1000,
  "30d": 30 * 24 * 60 * 60 * 1000,
};

/**
 * Servicio de series de sensores.
 *
 * - `getHistory(query, scope)`: carga sistemas (`/equipment?limit=200`) y líneas (`/lines?limit=200`), filtra por alcance (`scope.lineIds`), `systemId` y `lineId` (comparando solo la primera línea del equipo), consulta `GET /equipment/{id}/readings?sensor_type=&date_from=&limit=1000` por sistema y devuelve series ordenadas con al menos un punto.
 * - `getLive(query)`: devuelve una instantánea vacía si no hay `systemId`; consulta `GET /equipment/{id}/readings?limit=100` y toma la lectura más reciente por tipo, calculando estado con `sensorMetricStatus`.
 *
 * Limitaciones: histórico truncado a 1000 lecturas por sistema y en vivo solo para un sistema por consulta.
 */
export class SensorService extends BaseHttpService implements SensorRepository {
  constructor(http: HttpClient) {
    super(http);
  }

  async getHistory(
    query: SensorHistoryQuery,
    scope: SensorScope,
  ): Promise<SensorSeries[]> {
    const metric = query.metric;
    if (!metric) return [];

    let systems = await this.loadSystemReferences();
    if (!scope.allLines) {
      systems = systems.filter((system) =>
        system.lineIds.some((lineId) => scope.lineIds.includes(lineId)),
      );
    }
    if (query.systemId) {
      systems = systems.filter((system) => system.id === query.systemId);
    }
    if (query.lineId) {
      systems = systems.filter((system) => system.lineIds.includes(query.lineId!));
    }
    if (systems.length === 0) return [];

    const dateFrom = new Date(Date.now() - RANGE_MS[query.range]).toISOString();
    const results = await Promise.all(
      systems.map(async (system) => {
        const readings = await this.fetchReadings(system.id, {
          sensorType: metric,
          dateFrom,
          limit: 1000,
        });
        const points = readings
          .map<SensorPoint>((reading) => ({
            timestamp: new Date(reading.measured_at),
            value: reading.value,
          }))
          .filter((point) => !Number.isNaN(point.timestamp.getTime()))
          .sort(
            (left, right) =>
              left.timestamp.getTime() - right.timestamp.getTime(),
          );
        return { system, points };
      }),
    );

    return results
      .filter(({ points }) => points.length > 0)
      .map(({ system, points }) => ({
        id: `${system.id}:${metric}`,
        systemId: system.id,
        systemName: system.name,
        systemCode: null,
        lineId: system.lineId,
        lineName: system.lineName,
        metric,
        unit: SENSOR_METRIC_UNITS[metric],
        threshold: SENSOR_METRIC_THRESHOLDS[metric],
        points,
      }));
  }

  async getLive(query: LiveSensorQuery): Promise<LiveSensorSnapshot> {
    if (!query.systemId) {
      return { timestamp: new Date(), systems: [] };
    }

    const readings = await this.fetchReadings(query.systemId, { limit: 100 });
    const latest = new Map<SensorMetric, (typeof readings)[number]>();
    for (const reading of readings) {
      const measuredAt = new Date(reading.measured_at).getTime();
      if (Number.isNaN(measuredAt)) continue;
      const current = latest.get(reading.sensor_type);
      if (!current || measuredAt > new Date(current.measured_at).getTime()) {
        latest.set(reading.sensor_type, reading);
      }
    }

    const metrics: Partial<Record<SensorMetric, LiveSensorReading>> = {};
    let latestMoment = 0;
    for (const [metric, reading] of latest.entries()) {
      const updatedAt = new Date(reading.measured_at);
      latestMoment = Math.max(latestMoment, updatedAt.getTime());
      metrics[metric] = {
        seriesId: `${query.systemId}:${metric}`,
        value: reading.value,
        unit: SENSOR_METRIC_UNITS[metric],
        threshold: SENSOR_METRIC_THRESHOLDS[metric],
        status: sensorMetricStatus(metric, reading.value),
        updatedAt,
      };
    }

    return {
      timestamp: latestMoment > 0 ? new Date(latestMoment) : new Date(),
      systems: [{ systemId: query.systemId, metrics }],
    };
  }

  private async fetchReadings(
    systemId: string,
    options: { sensorType?: SensorMetric; dateFrom?: string; limit?: number },
  ) {
    const params = new URLSearchParams();
    if (options.sensorType) params.set("sensor_type", options.sensorType);
    if (options.dateFrom) params.set("date_from", options.dateFrom);
    params.set("limit", String(options.limit ?? 1000));
    const suffix = params.toString();
    const page = await this.getValidated(
      `/equipment/${encodeURIComponent(systemId)}/readings${suffix ? `?${suffix}` : ""}`,
      sensorReadingPageSchema,
    );
    return page.items;
  }

  private async loadSystemReferences(): Promise<SystemReference[]> {
    const [systemsPage, linesPage] = await Promise.all([
      this.getValidated("/equipment?limit=200", sensorSystemPageSchema),
      this.getValidated("/lines?limit=200", sensorLinePageSchema),
    ]);
    const lineNames = new Map(
      linesPage.items.map((line) => [String(line.id_line), line.name]),
    );
    return systemsPage.items.map((item) => {
      const lineIds = item.line_ids.map((lineId) => String(lineId));
      const names = lineIds
        .map((lineId) => lineNames.get(lineId))
        .filter((name): name is string => Boolean(name));
      return {
        id: String(item.id_equipment),
        name: item.name,
        lineId: lineIds[0] ?? "",
        lineName: names.length > 0 ? names.join(", ") : "Sin línea asignada",
        lineIds,
      };
    });
  }
}
