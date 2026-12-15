import { z } from "zod";

const reportDays = z.union([z.literal(30), z.literal(90), z.literal(365)]);

export const reportFilterSchema = z
  .object({
    lineId: z.string().min(1).optional(),
    days: reportDays,
  })
  .strict();
