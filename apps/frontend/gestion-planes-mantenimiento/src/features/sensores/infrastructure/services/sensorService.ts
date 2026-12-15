import type { SensorMetric } from "#/shared/types/domain";
import { HttpClient } from "#/shared/http/httpClient";
import { validateSchema } from "#/shared/validations/validateSchema";
import {
  liveSensorQuerySchema,
  sensorHistoryQuerySchema,
} from "../../application/schemas/sensorSeries.schema";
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

const httpClient = new HttpClient();

interface Page<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

interface SystemAPI {
  id_equipment: number;
  name: string;
  line_ids: number[];
}

interface LineAPI {
  id_line: number;
  name: string;
}

interface ReadingAPI {
  sensor_type: SensorMetric;
  measured_at: string;
  value: number;
}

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

export class SensorService implements SensorRepository {
  async getHistory(
    query: SensorHistoryQuery,
    scope: SensorScope,
  ): Promise<SensorSeries[]> {
    const parsed = validateSchema(sensorHistoryQuerySchema, query);
    const metric = parsed.metric;
    if (!metric) return [];

    let systems = await this.loadSystemReferences();
    if (!scope.allLines) {
      systems = systems.filter((system) =>
        system.lineIds.some((lineId) => scope.lineIds.includes(lineId)),
      );
    }
    if (parsed.systemId) {
      systems = systems.filter((system) => system.id === parsed.systemId);
    }
    if (parsed.lineId) {
      systems = systems.filter((system) => system.lineId === parsed.lineId);
    }
    if (systems.length === 0) return [];

    const dateFrom = new Date(
      Date.now() - RANGE_MS[parsed.range],
    ).toISOString();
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
    const parsed = validateSchema(liveSensorQuerySchema, query);
    if (!parsed.systemId) {
      return { timestamp: new Date(), systems: [] };
    }

    const readings = await this.fetchReadings(parsed.systemId, { limit: 100 });
    const latest = new Map<SensorMetric, ReadingAPI>();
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
        seriesId: `${parsed.systemId}:${metric}`,
        value: reading.value,
        unit: SENSOR_METRIC_UNITS[metric],
        threshold: SENSOR_METRIC_THRESHOLDS[metric],
        status: sensorMetricStatus(metric, reading.value),
        updatedAt,
      };
    }

    return {
      timestamp: latestMoment > 0 ? new Date(latestMoment) : new Date(),
      systems: [{ systemId: parsed.systemId, metrics }],
    };
  }

  private async fetchReadings(
    systemId: string,
    options: {
      sensorType?: SensorMetric;
      dateFrom?: string;
      limit?: number;
    },
  ): Promise<ReadingAPI[]> {
    const params = new URLSearchParams();
    if (options.sensorType) params.set("sensor_type", options.sensorType);
    if (options.dateFrom) params.set("date_from", options.dateFrom);
    params.set("limit", String(options.limit ?? 1000));
    const suffix = params.toString();
    const { data } = await httpClient.get<Page<ReadingAPI>>(
      `/equipment/${encodeURIComponent(systemId)}/readings${suffix ? `?${suffix}` : ""}`,
    );
    return data.items;
  }

  private async loadSystemReferences(): Promise<SystemReference[]> {
    const [{ data: systemsPage }, { data: linesPage }] = await Promise.all([
      httpClient.get<Page<SystemAPI>>("/equipment?limit=200"),
      httpClient.get<Page<LineAPI>>("/lines?limit=200"),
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
