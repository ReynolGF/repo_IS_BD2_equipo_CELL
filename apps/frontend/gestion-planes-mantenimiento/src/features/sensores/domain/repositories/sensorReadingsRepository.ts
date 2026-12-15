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
} from "../entities/sensorReading";

export interface SensorReadingsRepository {
  listSystemReadings: (
    systemId: string,
    query: SystemReadingsQuery,
  ) => Promise<SystemReadingsPage>;
  listRejectedReadings: (
    systemId: string,
    query: Pick<SystemReadingsQuery, "limit" | "offset">,
  ) => Promise<RejectedReadingsPage>;
  getSystemReadingStats: (
    systemId: string,
    query: ReadingStatsQuery,
  ) => Promise<ReadingStatsRow[]>;
  getLineReadingStats: (
    lineId: string,
    query: ReadingStatsQuery,
  ) => Promise<ReadingStatsRow[]>;
  getSystemOperationalStatus: (
    systemId: string,
  ) => Promise<SystemOperationalStatus>;
  updateSystemOperationalStatus: (
    systemId: string,
    status: RawSystemStatus,
  ) => Promise<SystemOperationalStatus>;
  listLineSystemStatus: (lineId: string) => Promise<SystemOperationalStatus[]>;
  ingestReadings: (
    systemId: string,
    readings: IngestReadingInput[],
  ) => Promise<IngestReadingsResult>;
}
