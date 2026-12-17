/**
 * Esquemas Zod de usuarios operarios, operarios asignados a líneas, planes, asignaciones, intervenciones y reinspecciones.
 */

import { z } from "zod";
import { pageSchema, planStatusSchema } from "#/shared/validations/api.schemas";

/**
 * Usuario operario devuelto por `/users` (incluye `id_operator`, `age`, `shift`).
 */
export const operatorUserSchema = z.object({
  id_user: z.number().int(),
  name: z.string(),
  email: z.string(),
  occupation: z.literal("operator"),
  is_active: z.boolean(),
  id_operator: z.number().int(),
  age: z.number().int(),
  shift: z.enum(["morning", "afternoon", "night"]),
});

/**
 * Página de usuarios operarios.
 */
export const operatorUserPageSchema = pageSchema(operatorUserSchema);

/**
 * Operario asignado a una línea (`GET /lines/{id}/operators`).
 */
export const assignedOperatorSchema = z.object({
  id_operator: z.number().int(),
  id_user: z.number().int(),
  name: z.string(),
  shift: z.enum(["morning", "afternoon", "night"]),
  is_active: z.boolean(),
});

const operatorLineSchema = z.object({
  id_line: z.number().int(),
  name: z.string(),
});

/**
 * Líneas de un operario (`GET /operators/{id}/lines`).
 */
export const operatorLineListSchema = z.array(operatorLineSchema);
/**
 * Página de líneas (para el listado alternativo del jefe).
 */
export const operatorLinePageSchema = pageSchema(operatorLineSchema);

const operatorPlanSchema = z.object({
  id_plan: z.number().int(),
  status: planStatusSchema,
});

/**
 * Página reducida de planes (`id_plan`, `status`).
 */
export const operatorPlanPageSchema = pageSchema(operatorPlanSchema);

const operatorAssignmentSchema = z.object({
  id_operator: z.number().int(),
  id_plan: z.number().int(),
});

/**
 * Asignaciones de plan (`id_operator`, `id_plan`).
 */
export const operatorAssignmentListSchema = z.array(operatorAssignmentSchema);

/**
 * Respuesta de asignar/quitar operario a línea.
 */
export const operatorLineAssignmentSchema = z.object({
  id_operator: z.number().int(),
  id_line: z.number().int(),
});

/**
 * Detalle de plan reducido a sus tareas.
 */
export const planDetailTasksSchema = z.object({
  tasks: z.array(z.object({ id_task: z.number().int() })),
});

const operatorInterventionSchema = z.object({
  id_operator: z.number().int(),
  id_task: z.number().int(),
});

/**
 * Intervenciones reducidas (`id_operator`, `id_task`).
 */
export const operatorInterventionListSchema = z.array(
  operatorInterventionSchema,
);

const operatorReinspectionSchema = z.object({
  id_operator: z.number().int(),
});

/**
 * Página reducida de reinspecciones (`id_operator`).
 */
export const operatorReinspectionPageSchema = pageSchema(
  operatorReinspectionSchema,
);
