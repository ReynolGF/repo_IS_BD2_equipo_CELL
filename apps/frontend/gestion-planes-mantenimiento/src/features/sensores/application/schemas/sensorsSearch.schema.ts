import { z } from "zod";

export const sensorsSearchSchema = z
  .object({
    system: z.string().catch(""),
    line: z.string().catch(""),
    range: z.enum(["1h", "6h", "24h", "7d", "30d"]).catch("24h"),
    metric: z.enum(["temperature", "vibration", "pressure"]).catch("vibration"),
  })
  .catch({
    system: "",
    line: "",
    range: "24h",
    metric: "vibration",
  });

export type SensorsSearch = z.infer<typeof sensorsSearchSchema>;
