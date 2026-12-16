/**
 * Esquemas Zod de tareas, páginas, detalle de plan e intervenciones usados por `TaskService`.
 */

import { z } from "zod";
import {
  criticalitySchema,
  pageSchema,
  taskTypeSchema,
} from "#/shared/validations/api.schemas";

/**
 * Esquema Zod de una tarea (`TaskRead`).
 */
export const taskApiSchema = z.object({
  id_task: z.number().int(),
  description: z.string(),
  type: taskTypeSchema,
  criticality_level: criticalitySchema,
  id_equipment: z.number().int(),
  equipment_name: z.string(),
  id_creator_technician: z.number().int(),
  creator_name: z.string(),
});

/**
 * Página de tareas de una línea (`GET /lines/{id}/tasks`).
 */
export const taskPageSchema = pageSchema(taskApiSchema);

const taskLineSchema = z.object({
  id_line: z.number().int(),
  name: z.string(),
  equipment: z.array(z.object({ id_equipment: z.number().int() })),
});

/**
 * Página de líneas con los ids de sus equipos.
 */
export const taskLinePageSchema = pageSchema(taskLineSchema);

const planSummarySchema = z.object({
  id_plan: z.number().int(),
});

/**
 * Página reducida de planes (`GET /plans?limit=200`).
 */
export const planPageSchema = pageSchema(planSummarySchema);

/**
 * Detalle de plan reducido a sus tareas (para contar usos).
 */
export const planDetailSchema = z.object({
  id_plan: z.number().int(),
  tasks: z.array(taskApiSchema),
});

/**
 * Lista reducida de intervenciones (id de tarea).
 */
export const interventionListSchema = z.array(
  z.object({ id_task: z.number().int() }),
);

/**
 * Lista reducida de autorizaciones del técnico (`id_line`).
 */
export const authorizationListSchema = z.array(
  z.object({ id_line: z.number().int() }),
);
