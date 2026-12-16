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

export const rejectedReadingsPageDtoSchema = z.object({
  items: z.array(rejectedReadingDtoSchema),
  total: z.number().int(),
  limit: z.number().int(),
  offset: z.number().int(),
});

export const readingStatsDtoSchema = z.object({
  id_equipment: z.number().int(),
  sensor_type: sensorTypeSchema,
  period_start: z.string().nullable(),
  count: z.number().int(),
  min: z.number(),
  max: z.number(),
  avg: z.number(),
});

export const systemStatusDtoSchema = z.object({
  id_equipment: z.number().int(),
  operational_status: systemStatusSchema,
  status_date: z.string(),
  source: z.enum(["database", "cache"]),
});

export const ingestResultSchema = z.object({
  accepted: z.number().int(),
  duplicates: z.number().int(),
  rejected: z.number().int(),
});

export type ReadingDto = z.infer<typeof readingDtoSchema>;
export type RejectedReadingDto = z.infer<typeof rejectedReadingDtoSchema>;
export type ReadingStatsDto = z.infer<typeof readingStatsDtoSchema>;
export type SystemStatusDto = z.infer<typeof systemStatusDtoSchema>;
