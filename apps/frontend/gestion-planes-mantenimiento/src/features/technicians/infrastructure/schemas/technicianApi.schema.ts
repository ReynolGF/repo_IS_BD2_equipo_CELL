import { z } from "zod";
import { pageSchema, planStatusSchema } from "#/shared/validations/api.schemas";

export const technicianUserSchema = z.object({
  id_user: z.number().int(),
  name: z.string(),
  email: z.string(),
  occupation: z.literal("technician"),
  is_active: z.boolean(),
  id_technician: z.number().int(),
  specialty: z.string(),
});

export const technicianUserPageSchema = pageSchema(technicianUserSchema);

const technicianLineSchema = z.object({
  id_line: z.number().int(),
  name: z.string(),
});

export const technicianLinePageSchema = pageSchema(technicianLineSchema);

export const technicianAuthorizationSchema = z.object({
  id_line: z.number().int(),
  can_generate: z.boolean(),
  can_validate: z.boolean(),
});

export const technicianAuthorizationListSchema = z.array(
  technicianAuthorizationSchema,
);

const technicianPlanSchema = z.object({
  id_plan: z.number().int(),
  id_creator_technician: z.number().int(),
  status: planStatusSchema,
});

export const technicianPlanPageSchema = pageSchema(technicianPlanSchema);

const technicianTaskSchema = z.object({
  id_task: z.number().int(),
  id_creator_technician: z.number().int(),
});

export const technicianTaskPageSchema = pageSchema(technicianTaskSchema);
