import { z } from "zod";
import { pageSchema, planStatusSchema } from "#/shared/validations/api.schemas";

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

export const operatorUserPageSchema = pageSchema(operatorUserSchema);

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

export const operatorLineListSchema = z.array(operatorLineSchema);
export const operatorLinePageSchema = pageSchema(operatorLineSchema);

const operatorPlanSchema = z.object({
  id_plan: z.number().int(),
  status: planStatusSchema,
});

export const operatorPlanPageSchema = pageSchema(operatorPlanSchema);

const operatorAssignmentSchema = z.object({
  id_operator: z.number().int(),
  id_plan: z.number().int(),
});

export const operatorAssignmentListSchema = z.array(operatorAssignmentSchema);

export const operatorLineAssignmentSchema = z.object({
  id_operator: z.number().int(),
  id_line: z.number().int(),
});

export const planDetailTasksSchema = z.object({
  tasks: z.array(z.object({ id_task: z.number().int() })),
});

const operatorInterventionSchema = z.object({
  id_operator: z.number().int(),
  id_task: z.number().int(),
});

export const operatorInterventionListSchema = z.array(
  operatorInterventionSchema,
);

const operatorReinspectionSchema = z.object({
  id_operator: z.number().int(),
});

export const operatorReinspectionPageSchema = pageSchema(
  operatorReinspectionSchema,
);
