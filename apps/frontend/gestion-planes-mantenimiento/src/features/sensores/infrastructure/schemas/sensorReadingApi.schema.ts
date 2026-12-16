/**
 * Esquemas Zod de respuestas de lecturas crudas, rechazadas, estadísticas, estado operativo y resultado de ingesta.
 */

import { z } from "zod";

const sensorTypeSchema = z.enum(["temperature", "vibration", "pressure"]);
const systemStatusSchema = z.enum([
  "operational",
  "under_maintenance",
  "faulty",
  "stopped",
]);

const readingDtoSchema = z.object({
  id_equipment: z.number().int(),
  sensor_type: sensorTypeSchema,
  measured_at: z.string(),
  value: z.number(),
});

/**
 * Página de lecturas de `/equipment/{id}/readings`.
 */
export const readingsPageDtoSchema = z.object({
  items: z.array(readingDtoSchema),
  total: z.number().int(),
  limit: z.number().int(),
  offset: z.number().int(),
});

const rejectedReadingDtoSchema = z.object({
  id_equipment: z.number().int(),
  received_at: z.string(),
  reason: z.string(),
  raw: z.string(),
});

/**
 * Página de lecturas rechazadas.
 */
export const rejectedReadingsPageDtoSchema = z.object({
  items: z.array(rejectedReadingDtoSchema),
  total: z.number().int(),
  limit: z.number().int(),
  offset: z.number().int(),
});

/**
 * Estadísticas por sistema/sensor/periodo.
 */
export const readingStatsDtoSchema = z.object({
  id_equipment: z.number().int(),
  sensor_type: sensorTypeSchema,
  period_start: z.string().nullable(),
  count: z.number().int(),
  min: z.number(),
  max: z.number(),
  avg: z.number(),
});

/**
 * Estado operativo con `source` (`database`/`cache`).
 */
export const systemStatusDtoSchema = z.object({
  id_equipment: z.number().int(),
  operational_status: systemStatusSchema,
  status_date: z.string(),
  source: z.enum(["database", "cache"]),
});

/**
 * Resultado de ingesta (`accepted`, `duplicates`, `rejected`).
 */
export const ingestResultSchema = z.object({
  accepted: z.number().int(),
  duplicates: z.number().int(),
  rejected: z.number().int(),
});

/**
 * Lectura cruda tal como la devuelve la API.
 */
export type ReadingDto = z.infer<typeof readingDtoSchema>;
/**
 * Lectura rechazada tal como la devuelve la API.
 */
export type RejectedReadingDto = z.infer<typeof rejectedReadingDtoSchema>;
/**
 * Estadística tal como la devuelve la API.
 */
export type ReadingStatsDto = z.infer<typeof readingStatsDtoSchema>;
/**
 * Estado operativo tal como lo devuelve la API.
 */
export type SystemStatusDto = z.infer<typeof systemStatusDtoSchema>;
