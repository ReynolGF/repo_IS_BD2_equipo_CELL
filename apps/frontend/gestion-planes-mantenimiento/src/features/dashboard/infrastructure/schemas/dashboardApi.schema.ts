/**
 * Esquemas Zod de las respuestas que consume `DashboardService`: planes, líneas con equipos, planes del operario, intervenciones y páginas reducidas.
 */

import { z } from "zod";
import {
  criticalitySchema,
  pageSchema,
  planStatusSchema,
} from "#/shared/validations/api.schemas";

/**
 * Esquema Zod de un plan del listado (`GET /plans` y `/operators/me/plans`).
 */
export const dashboardPlanSchema = z.object({
  id_plan: z.number().int(),
  creation_date: z.string(),
  status: planStatusSchema,
  criticality_level: criticalitySchema,
  preventive_percentage: z.number().int(),
  corrective_percentage: z.number().int(),
  predictive_percentage: z.number().int(),
  system_coverage: z.number().int(),
  total_task_count: z.number().int(),
  id_line: z.number().int(),
  line_name: z.string(),
  id_creator_technician: z.number().int(),
  creator_name: z.string(),
  id_origin_revision: z.number().int().nullable(),
});

/**
 * Plan tal como lo devuelve la API para el panel.
 */
export type DashboardPlanAPI = z.infer<typeof dashboardPlanSchema>;

/**
 * Página de planes (`GET /plans?limit=200`).
 */
export const dashboardPlanPageSchema = pageSchema(dashboardPlanSchema);

const dashboardEquipmentSchema = z.object({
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

const dashboardLineSchema = z.object({
  id_line: z.number().int(),
  name: z.string(),
  production_process: z.string(),
  equipment: z.array(dashboardEquipmentSchema),
});

/**
 * Línea con sus equipos tal como la devuelve `GET /lines`.
 */
export type DashboardLineAPI = z.infer<typeof dashboardLineSchema>;

/**
 * Página de líneas con equipos.
 */
export const dashboardLinePageSchema = pageSchema(dashboardLineSchema);

/**
 * Agrupación de planes asignados por línea que devuelve `GET /operators/me/plans`.
 */
export const operatorLinePlansSchema = z.array(
  z.object({
    line: z.object({ id_line: z.number().int() }),
    plans: z.array(z.object({ plan: dashboardPlanSchema })),
  }),
);

/**
 * Tipo inferido de `operatorLinePlansSchema`.
 */
export type OperatorLinePlansAPI = z.infer<typeof operatorLinePlansSchema>;

const dashboardInterventionSchema = z.object({
  id_intervention: z.number().int(),
  occurred_at: z.string(),
  result: z.enum(["fulfilled", "partial", "unfulfilled"]),
  observations: z.string().nullable(),
  id_plan: z.number().int(),
  id_task: z.number().int(),
  task_description: z.string(),
  id_operator: z.number().int(),
  operator_name: z.string(),
});

/**
 * Intervención tal como la devuelve `GET /plans/{id}/interventions`.
 */
export type DashboardInterventionAPI = z.infer<
  typeof dashboardInterventionSchema
>;

/**
 * Lista de intervenciones de un plan.
 */
export const dashboardInterventionListSchema = z.array(
  dashboardInterventionSchema,
);

/**
 * Página genérica usada solo para leer `total` (reinspecciones pendientes y tareas por línea).
 */
export const totalPageSchema = z.object({
  items: z.array(z.unknown()),
  total: z.number().int().nonnegative(),
  limit: z.number().int(),
  offset: z.number().int(),
});

/**
 * Lista mínima de autorizaciones (`id_line`) del técnico.
 */
export const authorizationListSchema = z.array(
  z.object({ id_line: z.number().int() }),
);
