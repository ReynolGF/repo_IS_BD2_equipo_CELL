/**
 * Esquemas Zod de línea, página de líneas y respuestas auxiliares usadas para calcular planes activos y cumplimiento.
 */

import { z } from "zod";
import { pageSchema, planStatusSchema } from "#/shared/validations/api.schemas";

const equipmentSummarySchema = z.object({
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
});

/**
 * Esquema Zod de una línea con sus equipos (`GET /lines`, `GET /lines/{id}`).
 */
export const lineApiSchema = z.object({
  id_line: z.number().int(),
  name: z.string(),
  production_process: z.string(),
  equipment: z.array(equipmentSummarySchema),
});

/**
 * Página de líneas (`GET /lines?limit=200`).
 */
export const linePageSchema = pageSchema(lineApiSchema);

const planSummarySchema = z.object({
  id_plan: z.number().int(),
  id_line: z.number().int(),
  status: planStatusSchema,
});

/**
 * Página reducida de planes (`id_plan`, `id_line`, `status`).
 */
export const planPageSchema = pageSchema(planSummarySchema);

/**
 * Planes asignados por línea del operario (`GET /operators/me/plans`).
 */
export const operatorLinePlansSchema = z.array(
  z.object({
    line: z.object({ id_line: z.number().int() }),
    plans: z.array(z.object({ plan: planSummarySchema })),
  }),
);

const interventionResultSchema = z.enum([
  "fulfilled",
  "partial",
  "unfulfilled",
]);

/**
 * Lista mínima de intervenciones (solo `result`) para calcular cumplimiento.
 */
export const interventionListSchema = z.array(
  z.object({ result: interventionResultSchema }),
);
