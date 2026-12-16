import { z } from "zod";
import { pageSchema } from "#/shared/validations/api.schemas";

const sensorSystemSchema = z.object({
  id_equipment: z.number().int(),
  name: z.string(),
  line_ids: z.array(z.number().int()),
});

export const sensorSystemPageSchema = pageSchema(sensorSystemSchema);

const sensorLineSchema = z.object({
  id_line: z.number().int(),
  name: z.string(),
});

export const sensorLinePageSchema = pageSchema(sensorLineSchema);

const sensorReadingSchema = z.object({
  sensor_type: z.enum(["temperature", "vibration", "pressure"]),
  measured_at: z.string(),
  value: z.number(),
});

export const sensorReadingPageSchema = pageSchema(sensorReadingSchema);
