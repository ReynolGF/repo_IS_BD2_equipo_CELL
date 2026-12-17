/**
 * Esquema Zod de los search params de `/sensors` con normalización tolerante (`system`, `line`, `range`, `metric`).
 */

import { z } from "zod";

/**
 * Normaliza los filtros de la página de sensores; valores inválidos caen a `""`, `24h` o `vibration`.
 */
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
