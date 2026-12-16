import { z } from "zod";

const reportDays = z.union([z.literal(30), z.literal(90), z.literal(365)], {
  message: "El período debe ser de 30, 90 o 365 días.",
});

const reportLineId = z
  .string()
  .trim()
  .regex(/^[1-9]\d*$/, "La línea seleccionada no es válida.");

export const reportFilterSchema = z
  .object({
    lineId: reportLineId.optional(),
    days: reportDays,
  })
  .strict();

export const reportFilterPatchSchema = z
  .object({
    lineId: z.union([z.literal(""), reportLineId]).optional(),
    days: reportDays.optional(),
  })
  .strict();
