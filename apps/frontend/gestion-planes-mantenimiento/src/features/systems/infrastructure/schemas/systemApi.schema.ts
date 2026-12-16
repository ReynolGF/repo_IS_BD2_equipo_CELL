import { z } from "zod";
import { pageSchema } from "#/shared/validations/api.schemas";

export const equipmentApiSchema = z.object({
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
  line_ids: z.array(z.number().int()),
});

export const equipmentPageSchema = pageSchema(equipmentApiSchema);

const lineLookupSchema = z.object({
  id_line: z.number().int(),
  name: z.string(),
});

export const lineLookupPageSchema = pageSchema(lineLookupSchema);

export const equipmentReadingsPageSchema = pageSchema(
  z.object({
    sensor_type: z.enum(["temperature", "vibration", "pressure"]),
    measured_at: z.string(),
    value: z.number(),
  }),
);
