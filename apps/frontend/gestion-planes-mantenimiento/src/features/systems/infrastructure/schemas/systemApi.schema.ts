/**
 * Esquemas Zod de equipos, líneas de búsqueda y lecturas recientes usadas para la criticidad.
 */

import { z } from "zod";
import { pageSchema } from "#/shared/validations/api.schemas";

/**
 * Esquema Zod de un equipo (`GET /equipment`, `POST /equipment`, `PATCH /equipment/{id}`).
 */
export const equipmentApiSchema = z.object({
  id_equipment: z.number().int(),
  name: z.string(),
  description: z.string().nullable(),
  operational_status: z.enum([
    "operational",
    "under_maintenance",
    "faulty",
    "stopped",
  ]),
  status_date: z.string(),
  line_ids: z.array(z.number().int()),
});

/**
 * Página de equipos (`GET /equipment?limit=200`).
 */
export const equipmentPageSchema = pageSchema(equipmentApiSchema);

const lineLookupSchema = z.object({
  id_line: z.number().int(),
  name: z.string(),
});

/**
 * Página reducida de líneas para resolver `line_ids`.
 */
export const lineLookupPageSchema = pageSchema(lineLookupSchema);

/**
 * Página de lecturas del equipo usada para calcular la criticidad.
 */
export const equipmentReadingsPageSchema = pageSchema(
  z.object({
    sensor_type: z.enum(["temperature", "vibration", "pressure"]),
    measured_at: z.string(),
    value: z.number(),
  }),
);
