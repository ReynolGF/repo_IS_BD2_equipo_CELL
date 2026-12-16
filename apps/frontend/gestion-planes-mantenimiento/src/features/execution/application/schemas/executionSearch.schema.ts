/**
 * Esquema Zod de los search params de `/execution`: solo `plan` (cadena numérica o vacía).
 */

import { z } from "zod";

/**
 * Normaliza `plan` a una cadena de dígitos o `""` si no es válido.
 */
export const executionSearchSchema = z
  .object({
    plan: z
      .string()
      .trim()
      .regex(/^\d*$/, "El identificador del plan no es válido.")
      .catch(""),
  })
  .catch({ plan: "" });
