/**
 * Esquemas Zod de usuarios técnicos, líneas, autorizaciones, planes y tareas usados por `TechnicianService`.
 */

import { z } from "zod";
import { pageSchema, planStatusSchema } from "#/shared/validations/api.schemas";

/**
 * Usuario técnico de `/users` (incluye `id_technician`, `specialty`).
 */
export const technicianUserSchema = z.object({
  id_user: z.number().int(),
  name: z.string(),
  email: z.string(),
  occupation: z.literal("technician"),
  is_active: z.boolean(),
  id_technician: z.number().int(),
  specialty: z.string(),
});

/**
 * Página de usuarios técnicos.
 */
export const technicianUserPageSchema = pageSchema(technicianUserSchema);

const technicianLineSchema = z.object({
  id_line: z.number().int(),
  name: z.string(),
});

/**
 * Página de líneas.
 */
export const technicianLinePageSchema = pageSchema(technicianLineSchema);

/**
 * Autorización de una línea para un técnico.
 */
export const technicianAuthorizationSchema = z.object({
  id_line: z.number().int(),
  can_generate: z.boolean(),
  can_validate: z.boolean(),
});

/**
 * Lista de autorizaciones de un técnico.
 */
export const technicianAuthorizationListSchema = z.array(
  technicianAuthorizationSchema,
);

const technicianPlanSchema = z.object({
  id_plan: z.number().int(),
  id_creator_technician: z.number().int(),
  status: planStatusSchema,
});

/**
 * Página reducida de planes (creador y estado).
 */
export const technicianPlanPageSchema = pageSchema(technicianPlanSchema);

const technicianTaskSchema = z.object({
  id_task: z.number().int(),
  id_creator_technician: z.number().int(),
});

/**
 * Página reducida de tareas de una línea (creador).
 */
export const technicianTaskPageSchema = pageSchema(technicianTaskSchema);
