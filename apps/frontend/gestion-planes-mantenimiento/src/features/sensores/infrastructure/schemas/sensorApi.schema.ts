/**
 * Esquemas Zod de sistemas, líneas y lecturas usados por `SensorService`.
 */

import { z } from "zod";
import { pageSchema } from "#/shared/validations/api.schemas";

const sensorSystemSchema = z.object({
  id_equipment: z.number().int(),
  name: z.string(),
  line_ids: z.array(z.number().int()),
});

/**
 * Página de equipos con `line_ids` (`GET /equipment`).
 */
export const sensorSystemPageSchema = pageSchema(sensorSystemSchema);

const sensorLineSchema = z.object({
  id_line: z.number().int(),
  name: z.string(),
});

/**
 * Página de líneas (`GET /lines`).
 */
export const sensorLinePageSchema = pageSchema(sensorLineSchema);

const sensorReadingSchema = z.object({
  sensor_type: z.enum(["temperature", "vibration", "pressure"]),
  measured_at: z.string(),
  value: z.number(),
});

/**
 * Página de lecturas de un equipo.
 */
export const sensorReadingPageSchema = pageSchema(sensorReadingSchema);
