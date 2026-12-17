/**
 * Esquemas Zod reutilizables para respuestas paginadas y enumeraciones compartidas del contrato de la API.
 */

import { z } from "zod";

/** Página estándar de la API FastAPI. */
export const pageSchema = <T extends z.ZodType>(item: T) =>
  z.object({
    items: z.array(item),
    total: z.number().int().nonnegative(),
    limit: z.number().int(),
    offset: z.number().int(),
  });

/**
 * Esquema Zod del tipo de tarea (`preventive`, `corrective`, `predictive`).
 */
export const taskTypeSchema = z.enum([
  "preventive",
  "corrective",
  "predictive",
]);

/**
 * Esquema Zod de criticidad (`low`, `medium`, `high`).
 */
export const criticalitySchema = z.enum(["low", "medium", "high"]);

/**
 * Esquema Zod de los estados de plan del backend (`generated`, `validated`, `approved`, `rejected`, `in_execution`, `completed`).
 */
export const planStatusSchema = z.enum([
  "generated",
  "validated",
  "approved",
  "rejected",
  "in_execution",
  "completed",
]);
