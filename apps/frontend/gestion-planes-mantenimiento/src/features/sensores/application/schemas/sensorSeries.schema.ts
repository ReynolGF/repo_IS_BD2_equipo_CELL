import { z } from "zod";

const metric = z.enum(["temperature", "vibration", "pressure"]);
const range = z.enum(["1h", "6h", "24h", "7d", "30d"]);

export const sensorHistoryQuerySchema = z
  .object({
    lineId: z.string().min(1).optional(),
    systemId: z.string().min(1).optional(),
    metric: metric.optional(),
    range,
  })
  .strict();

export const liveSensorQuerySchema = z
  .object({
    lineId: z.string().min(1).optional(),
    systemId: z.string().min(1).optional(),
  })
  .strict();
