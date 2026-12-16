/**
 * Esquemas Zod de líneas, usuarios operarios, operarios por línea, planes, asignaciones, intervenciones y reinspecciones usados por `ShiftService`.
 */

import { z } from "zod";
import { pageSchema, planStatusSchema } from "#/shared/validations/api.schemas";

const shiftIdSchema = z.enum(["morning", "afternoon", "night"]);

const shiftLineSchema = z.object({
  id_line: z.number().int(),
  name: z.string(),
});

/**
 * Página de líneas (`GET /lines`).
 */
export const shiftLinePageSchema = pageSchema(shiftLineSchema);

const shiftOperatorUserSchema = z.object({
  id_user: z.number().int(),
  name: z.string(),
  occupation: z.literal("operator"),
  is_active: z.boolean(),
  id_operator: z.number().int().nullable(),
  shift: shiftIdSchema.nullable(),
});

/**
 * Página de usuarios operarios (`GET /users?occupation=operator`).
 */
export const shiftOperatorUserPageSchema = pageSchema(shiftOperatorUserSchema);

const shiftAssignedOperatorSchema = z.object({
  id_operator: z.number().int(),
  id_user: z.number().int(),
  name: z.string(),
  shift: shiftIdSchema,
  is_active: z.boolean(),
});

/**
 * Operarios asignados a una línea (`GET /lines/{id}/operators`).
 */
export const shiftAssignedOperatorListSchema = z.array(
  shiftAssignedOperatorSchema,
);

const shiftPlanSchema = z.object({
  id_plan: z.number().int(),
  status: planStatusSchema,
});

/**
 * Página reducida de planes (`id_plan`, `status`).
 */
export const shiftPlanPageSchema = pageSchema(shiftPlanSchema);

/**
 * Detalle reducido de plan (ids de tareas).
 */
export const shiftPlanDetailSchema = z.object({
  tasks: z.array(z.object({ id_task: z.number().int() })),
});

const shiftAssignmentSchema = z.object({
  id_operator: z.number().int(),
  id_plan: z.number().int(),
});

/**
 * Asignaciones de un plan (`id_operator`, `id_plan`).
 */
export const shiftAssignmentListSchema = z.array(shiftAssignmentSchema);

const shiftInterventionSchema = z.object({
  id_operator: z.number().int(),
  id_task: z.number().int(),
});

/**
 * Intervenciones reducidas (`id_operator`, `id_task`).
 */
export const shiftInterventionListSchema = z.array(shiftInterventionSchema);

const shiftReinspectionSchema = z.object({
  id_operator: z.number().int(),
});

/**
 * Página reducida de reinspecciones (`id_operator`).
 */
export const shiftReinspectionPageSchema = pageSchema(shiftReinspectionSchema);
