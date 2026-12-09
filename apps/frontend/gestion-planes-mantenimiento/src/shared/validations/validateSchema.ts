import type { z } from "zod";
import { ValidationError } from "../errors/validation.error";

/** Valida un dato desconocido y lo convierte en ValidationError. */
export function validateSchema<T extends z.ZodType>(
  schema: T,
  input: unknown,
): z.output<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new ValidationError(
      result.error.issues[0]?.message ??
        "La solicitud contiene datos inválidos.",
      result.error.issues,
    );
  }
  return result.data;
}
