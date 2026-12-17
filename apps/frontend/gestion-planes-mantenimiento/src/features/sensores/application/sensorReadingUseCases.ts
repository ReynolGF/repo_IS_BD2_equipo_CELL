/**
 * Casos de uso de lecturas crudas, rechazadas, estadísticas, estado operativo e ingesta de lotes; validan identificadores y consultas con Zod.
 */

import { positiveIntString } from "#/shared/validations/common.schemas";
import { validateSchema } from "#/shared/validations/validateSchema";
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
} from "../domain/entities/sensorReading";
import type {
  SensorReadingsRepository,
} from "../domain/repositories/sensorReadingsRepository";
import {
  ingestReadingsInputSchema,
  readingStatsQuerySchema,
  rejectedReadingsQuerySchema,
  statusUpdateSchema,
  systemIdSchema,
  systemReadingsQuerySchema,
} from "./schemas/sensorReading.schema";

const lineIdSchema = positiveIntString("La línea seleccionada no es válida.");

/**
 * Crea los casos de uso de lecturas y estado.
 *
 * @param repository - `SensorReadingsRepository`.
 * @returns `listSystemReadings`, `listRejectedReadings`, `getSystemReadingStats`, `getLineReadingStats`, `getSystemOperationalStatus`, `listLineSystemStatus`, `updateSystemOperationalStatus` e `ingestReadings`; cada método valida ids y parámetros con los esquemas de `sensorReading.schema.ts` antes de delegar.
 */
export function createSensorReadingUseCases(
  repository: SensorReadingsRepository,
) {
  return {
    listSystemReadings: (
      systemId: string,
      query: SystemReadingsQuery,
    ): Promise<SystemReadingsPage> => {
      const id = validateSchema(systemIdSchema, systemId);
      const parsed = validateSchema(systemReadingsQuerySchema, query);
      return repository.listSystemReadings(id, parsed);
    },

    listRejectedReadings: (
      systemId: string,
      query: Pick<SystemReadingsQuery, "limit" | "offset">,
    ): Promise<RejectedReadingsPage> => {
      const id = validateSchema(systemIdSchema, systemId);
      const parsed = validateSchema(rejectedReadingsQuerySchema, query);
      return repository.listRejectedReadings(id, parsed);
    },

    getSystemReadingStats: (
      systemId: string,
      query: ReadingStatsQuery,
    ): Promise<ReadingStatsRow[]> => {
      const id = validateSchema(systemIdSchema, systemId);
      const parsed = validateSchema(readingStatsQuerySchema, query);
      return repository.getSystemReadingStats(id, parsed);
    },

    getLineReadingStats: (
      lineId: string,
      query: ReadingStatsQuery,
    ): Promise<ReadingStatsRow[]> => {
      const id = validateSchema(lineIdSchema, lineId);
      const parsed = validateSchema(readingStatsQuerySchema, query);
      return repository.getLineReadingStats(id, parsed);
    },

    getSystemOperationalStatus: (
      systemId: string,
    ): Promise<SystemOperationalStatus> => {
      const id = validateSchema(systemIdSchema, systemId);
      return repository.getSystemOperationalStatus(id);
    },

    listLineSystemStatus: (
      lineId: string,
    ): Promise<SystemOperationalStatus[]> => {
      const id = validateSchema(lineIdSchema, lineId);
      return repository.listLineSystemStatus(id);
    },

    updateSystemOperationalStatus: (
      systemId: string,
      status: RawSystemStatus,
    ): Promise<SystemOperationalStatus> => {
      const parsed = validateSchema(statusUpdateSchema, { systemId, status });
      return repository.updateSystemOperationalStatus(
        parsed.systemId,
        parsed.status,
      );
    },

    ingestReadings: (
      systemId: string,
      readings: IngestReadingInput[],
    ): Promise<IngestReadingsResult> => {
      const parsed = validateSchema(ingestReadingsInputSchema, {
        systemId,
        readings,
      });
      return repository.ingestReadings(parsed.systemId, parsed.readings);
    },
  };
}
