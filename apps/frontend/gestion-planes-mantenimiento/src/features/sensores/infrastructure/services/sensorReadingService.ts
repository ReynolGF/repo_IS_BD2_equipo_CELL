/**
 * Implementación de `SensorReadingsRepository`: adapta los endpoints `/equipment/{id}/readings*`, `/equipment/{id}/status` y `/lines/{id}/...status` al dominio, construyendo query strings y validando respuestas.
 */

import { BaseHttpService } from "#/shared/http/BaseHttpService";
import type { HttpClient } from "#/shared/http/httpClient";
import type {
  IngestReadingInput,
  IngestReadingsResult,
  RawSystemStatus,
  ReadingStatsQuery,
  ReadingStatsRow,
  RejectedReadingsPage,
  SystemOperationalStatus,
  SystemReadingsPage,
  SystemReadingsQuery,
} from "../../domain/entities/sensorReading";
import type {
  SensorReadingsRepository,
} from "../../domain/repositories/sensorReadingsRepository";
import {
  ingestResultSchema,
  readingStatsDtoSchema,
  readingsPageDtoSchema,
  rejectedReadingsPageDtoSchema,
  systemStatusDtoSchema,
  type ReadingDto,
  type ReadingStatsDto,
  type RejectedReadingDto,
  type SystemStatusDto,
} from "../schemas/sensorReadingApi.schema";

function mapReading(dto: ReadingDto) {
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

function mapRejected(dto: RejectedReadingDto) {
  return {
    idSystem: String(dto.id_equipment),
    receivedAt: new Date(dto.received_at),
    reason: dto.reason,
    raw: dto.raw,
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

function withQuery(path: string, params: URLSearchParams): string {
  const suffix = params.toString();
  return suffix ? `${path}?${suffix}` : path;
}

/**
 * Servicio de lecturas y estado de sensores.
 *
 * Métodos: lista lecturas paginadas y rechazadas, obtiene estadísticas por sistema o línea, consulta estado operativo individual o por línea (cache-aside en backend), actualiza el estado (`PUT /equipment/{id}/status` seguido de `GET` para leer la representación con `source`) e ingesta lotes (`POST /equipment/{id}/readings`).
 *
 * @param systemId/lineId - Identificadores validados previamente por los casos de uso; se codifican con `encodeURIComponent`.
 */
export class SensorReadingService
  extends BaseHttpService
  implements SensorReadingsRepository
{
  constructor(http: HttpClient) {
    super(http);
  }

  async listSystemReadings(
    systemId: string,
    query: SystemReadingsQuery,
  ): Promise<SystemReadingsPage> {
    const page = await this.getValidated(
      withQuery(
        `/equipment/${encodeURIComponent(systemId)}/readings`,
        readingParams(query),
      ),
      readingsPageDtoSchema,
    );
    return { ...page, items: page.items.map(mapReading) };
  }

  async listRejectedReadings(
    systemId: string,
    query: Pick<SystemReadingsQuery, "limit" | "offset">,
  ): Promise<RejectedReadingsPage> {
    const params = new URLSearchParams();
    if (query.limit !== undefined) params.set("limit", String(query.limit));
    if (query.offset !== undefined) {
      params.set("offset", String(query.offset));
    }
    const page = await this.getValidated(
      withQuery(
        `/equipment/${encodeURIComponent(systemId)}/readings/rejected`,
        params,
      ),
      rejectedReadingsPageDtoSchema,
    );
    return { ...page, items: page.items.map(mapRejected) };
  }

  async getSystemReadingStats(
    systemId: string,
    query: ReadingStatsQuery,
  ): Promise<ReadingStatsRow[]> {
    const rows = await this.getValidated(
      withQuery(
        `/equipment/${encodeURIComponent(systemId)}/readings/stats`,
        statsParams(query),
      ),
      readingStatsDtoSchema.array(),
    );
    return rows.map(mapStats);
  }

  async getLineReadingStats(
    lineId: string,
    query: ReadingStatsQuery,
  ): Promise<ReadingStatsRow[]> {
    const rows = await this.getValidated(
      withQuery(
        `/lines/${encodeURIComponent(lineId)}/readings/stats`,
        statsParams(query),
      ),
      readingStatsDtoSchema.array(),
    );
    return rows.map(mapStats);
  }

  async getSystemOperationalStatus(
    systemId: string,
  ): Promise<SystemOperationalStatus> {
    const dto = await this.getValidated(
      `/equipment/${encodeURIComponent(systemId)}/status`,
      systemStatusDtoSchema,
    );
    return mapStatus(dto);
  }

  async updateSystemOperationalStatus(
    systemId: string,
    status: RawSystemStatus,
  ): Promise<SystemOperationalStatus> {
    const url = `/equipment/${encodeURIComponent(systemId)}/status`;
    await this.http.put<unknown>(url, { operational_status: status });
    const dto = await this.getValidated(url, systemStatusDtoSchema);
    return mapStatus(dto);
  }

  async listLineSystemStatus(
    lineId: string,
  ): Promise<SystemOperationalStatus[]> {
    const rows = await this.getValidated(
      `/lines/${encodeURIComponent(lineId)}/equipment-status`,
      systemStatusDtoSchema.array(),
    );
    return rows.map(mapStatus);
  }

  async ingestReadings(
    systemId: string,
    readings: IngestReadingInput[],
  ): Promise<IngestReadingsResult> {
    return this.postValidated(
      `/equipment/${encodeURIComponent(systemId)}/readings`,
      { readings },
      ingestResultSchema,
    );
  }
}
