import { z } from "zod";
import { pageSchema, planStatusSchema } from "#/shared/validations/api.schemas";

const shiftIdSchema = z.enum(["morning", "afternoon", "night"]);

const shiftLineSchema = z.object({
  id_line: z.number().int(),
  name: z.string(),
});

export const shiftLinePageSchema = pageSchema(shiftLineSchema);

const shiftOperatorUserSchema = z.object({
  id_user: z.number().int(),
  name: z.string(),
  occupation: z.literal("operator"),
  is_active: z.boolean(),
  id_operator: z.number().int().nullable(),
  shift: shiftIdSchema.nullable(),
});

export const shiftOperatorUserPageSchema = pageSchema(shiftOperatorUserSchema);

const shiftAssignedOperatorSchema = z.object({
  id_operator: z.number().int(),
  id_user: z.number().int(),
  name: z.string(),
  shift: shiftIdSchema,
  is_active: z.boolean(),
});

export const shiftAssignedOperatorListSchema = z.array(
  shiftAssignedOperatorSchema,
);

const shiftPlanSchema = z.object({
  id_plan: z.number().int(),
  status: planStatusSchema,
});

export const shiftPlanPageSchema = pageSchema(shiftPlanSchema);

export const shiftPlanDetailSchema = z.object({
  tasks: z.array(z.object({ id_task: z.number().int() })),
});

const shiftAssignmentSchema = z.object({
  id_operator: z.number().int(),
  id_plan: z.number().int(),
});

export const shiftAssignmentListSchema = z.array(shiftAssignmentSchema);

const shiftInterventionSchema = z.object({
  id_operator: z.number().int(),
  id_task: z.number().int(),
});

export const shiftInterventionListSchema = z.array(shiftInterventionSchema);

const shiftReinspectionSchema = z.object({
  id_operator: z.number().int(),
});

export const shiftReinspectionPageSchema = pageSchema(shiftReinspectionSchema);
