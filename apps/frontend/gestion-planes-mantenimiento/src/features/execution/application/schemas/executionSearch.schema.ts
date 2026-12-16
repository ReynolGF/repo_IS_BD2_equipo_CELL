import { z } from "zod";

export const executionSearchSchema = z
  .object({
    plan: z
      .string()
      .trim()
      .regex(/^\d*$/, "El identificador del plan no es válido.")
      .catch(""),
  })
  .catch({ plan: "" });
