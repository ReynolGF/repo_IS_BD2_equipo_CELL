import { z } from "zod";
import {
  criticalitySchema,
  pageSchema,
  taskTypeSchema,
} from "#/shared/validations/api.schemas";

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

export const taskPageSchema = pageSchema(taskApiSchema);

const taskLineSchema = z.object({
  id_line: z.number().int(),
  name: z.string(),
  equipment: z.array(z.object({ id_equipment: z.number().int() })),
});

export const taskLinePageSchema = pageSchema(taskLineSchema);

const planSummarySchema = z.object({
  id_plan: z.number().int(),
});

export const planPageSchema = pageSchema(planSummarySchema);

export const planDetailSchema = z.object({
  id_plan: z.number().int(),
  tasks: z.array(taskApiSchema),
});

export const interventionListSchema = z.array(
  z.object({ id_task: z.number().int() }),
);

export const authorizationListSchema = z.array(
  z.object({ id_line: z.number().int() }),
);
