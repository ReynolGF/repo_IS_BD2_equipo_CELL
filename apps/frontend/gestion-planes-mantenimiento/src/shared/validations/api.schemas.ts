import { z } from "zod";

/** Página estándar de la API FastAPI. */
export const pageSchema = <T extends z.ZodType>(item: T) =>
  z.object({
    items: z.array(item),
    total: z.number().int().nonnegative(),
    limit: z.number().int(),
    offset: z.number().int(),
  });

export const taskTypeSchema = z.enum([
  "preventive",
  "corrective",
  "predictive",
]);

export const criticalitySchema = z.enum(["low", "medium", "high"]);

export const planStatusSchema = z.enum([
  "generated",
  "validated",
  "approved",
  "rejected",
  "in_execution",
  "completed",
]);
