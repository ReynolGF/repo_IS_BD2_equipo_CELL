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

export const lineApiSchema = z.object({
  id_line: z.number().int(),
  name: z.string(),
  production_process: z.string(),
  equipment: z.array(equipmentSummarySchema),
});

export const linePageSchema = pageSchema(lineApiSchema);

const planSummarySchema = z.object({
  id_plan: z.number().int(),
  id_line: z.number().int(),
  status: planStatusSchema,
});

export const planPageSchema = pageSchema(planSummarySchema);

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

export const interventionListSchema = z.array(
  z.object({ result: interventionResultSchema }),
);
