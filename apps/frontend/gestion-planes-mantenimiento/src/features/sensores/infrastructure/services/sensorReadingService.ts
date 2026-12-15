import { HttpClient } from "#/shared/http/httpClient";
import type {
  IngestReadingInput,
  IngestReadingsResult,
  RawSensorType,
  RawSystemStatus,
  ReadingStatsQuery,
  ReadingStatsRow,
  RejectedReadingsPage,
  SystemOperationalStatus,
  SystemReading,
  SystemReadingsPage,
  SystemReadingsQuery,
} from "../../domain/entities/sensorReading";
import type { SensorReadingsRepository } from "../../domain/repositories/sensorReadingsRepository";

const httpClient = new HttpClient();

interface SystemReadingDto {
  id_equipment: number | string;
  sensor_type: RawSensorType;
  measured_at: string;
  value: number;
}

interface SystemReadingsPageDto {
  items: SystemReadingDto[];
  total: number;
  limit: number;
  offset: number;
}

interface RejectedReadingDto {
  id_equipment: number | string;
  received_at: string;
  reason: string;
  raw: string;
}

interface RejectedReadingsPageDto {
  items: RejectedReadingDto[];
  total: number;
  limit: number;
  offset: number;
}

interface ReadingStatsDto {
  id_equipment: number | string;
  sensor_type: RawSensorType;
  period_start: string | null;
  count: number;
  min: number;
  max: number;
  avg: number;
}

interface SystemStatusDto {
  id_equipment: number | string;
  operational_status: RawSystemStatus;
  status_date: string;
  source: "database" | "cache";
}

function mapReading(dto: SystemReadingDto): SystemReading {
  return {
    idSystem: String(dto.id_equipment),
    sensorType: dto.sensor_type,
    measuredAt: new Date(dto.measured_at),
    value: dto.value,
  };
}

function mapStats(dto: ReadingStatsDto): ReadingStatsRow {
  return {
    idSystem: String(dto.id_equipment),
    sensorType: dto.sensor_type,
    periodStart: dto.period_start ? new Date(dto.period_start) : null,
    count: dto.count,
    min: dto.min,
    max: dto.max,
    avg: dto.avg,
  };
}

function mapStatus(dto: SystemStatusDto): SystemOperationalStatus {
  return {
    idSystem: String(dto.id_equipment),
    operationalStatus: dto.operational_status,
    statusDate: new Date(dto.status_date),
    source: dto.source,
  };
}

function readingParams(query: SystemReadingsQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.sensorType) params.set("sensor_type", query.sensorType);
  if (query.dateFrom) params.set("date_from", query.dateFrom);
  if (query.dateTo) params.set("date_to", query.dateTo);
  if (query.limit !== undefined) params.set("limit", String(query.limit));
  if (query.offset !== undefined) params.set("offset", String(query.offset));
  return params;
}

function statsParams(query: ReadingStatsQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.sensorType) params.set("sensor_type", query.sensorType);
  if (query.dateFrom) params.set("date_from", query.dateFrom);
  if (query.dateTo) params.set("date_to", query.dateTo);
  if (query.granularity) params.set("granularity", query.granularity);
  return params;
}

export class SensorReadingService implements SensorReadingsRepository {
  async listSystemReadings(
    systemId: string,
    query: SystemReadingsQuery,
  ): Promise<SystemReadingsPage> {
    const suffix = readingParams(query).toString();
    const { data: page } = await httpClient.get<SystemReadingsPageDto>(
      `/equipment/${encodeURIComponent(systemId)}/readings${suffix ? `?${suffix}` : ""}`,
    );
    return { ...page, items: page.items.map(mapReading) };
  }

  async listRejectedReadings(
    systemId: string,
    query: Pick<SystemReadingsQuery, "limit" | "offset">,
  ): Promise<RejectedReadingsPage> {
    const params = new URLSearchParams();
    if (query.limit !== undefined) params.set("limit", String(query.limit));
    if (query.offset !== undefined) params.set("offset", String(query.offset));
    const suffix = params.toString();
    const { data: page } = await httpClient.get<RejectedReadingsPageDto>(
      `/equipment/${encodeURIComponent(systemId)}/readings/rejected${suffix ? `?${suffix}` : ""}`,
    );
    return {
      ...page,
      items: page.items.map((item) => ({
        idSystem: String(item.id_equipment),
        receivedAt: new Date(item.received_at),
        reason: item.reason,
        raw: item.raw,
      })),
    };
  }

  async getSystemReadingStats(
    systemId: string,
    query: ReadingStatsQuery,
  ): Promise<ReadingStatsRow[]> {
    const suffix = statsParams(query).toString();
    const { data: rows } = await httpClient.get<ReadingStatsDto[]>(
      `/equipment/${encodeURIComponent(systemId)}/readings/stats${suffix ? `?${suffix}` : ""}`,
    );
    return rows.map(mapStats);
  }

  async getLineReadingStats(
    lineId: string,
    query: ReadingStatsQuery,
  ): Promise<ReadingStatsRow[]> {
    const suffix = statsParams(query).toString();
    const { data: rows } = await httpClient.get<ReadingStatsDto[]>(
      `/lines/${encodeURIComponent(lineId)}/readings/stats${suffix ? `?${suffix}` : ""}`,
    );
    return rows.map(mapStats);
  }

  async getSystemOperationalStatus(
    systemId: string,
  ): Promise<SystemOperationalStatus> {
    const { data } = await httpClient.get<SystemStatusDto>(
      `/equipment/${encodeURIComponent(systemId)}/status`,
    );
    return mapStatus(data);
  }

  async updateSystemOperationalStatus(
    systemId: string,
    status: RawSystemStatus,
  ): Promise<SystemOperationalStatus> {
    const url = `/equipment/${encodeURIComponent(systemId)}/status`;
    await httpClient.put(url, { operational_status: status });
    const { data } = await httpClient.get<SystemStatusDto>(url);
    return mapStatus(data);
  }

  async listLineSystemStatus(
    lineId: string,
  ): Promise<SystemOperationalStatus[]> {
    const { data: items } = await httpClient.get<SystemStatusDto[]>(
      `/lines/${encodeURIComponent(lineId)}/equipment-status`,
    );
    return items.map(mapStatus);
  }

  async ingestReadings(
    systemId: string,
    readings: IngestReadingInput[],
  ): Promise<IngestReadingsResult> {
    const { data } = await httpClient.post<IngestReadingsResult>(
      `/equipment/${encodeURIComponent(systemId)}/readings`,
      { readings },
    );
    return data;
  }
}
