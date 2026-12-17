/**
 * Utilidades de validación con Zod: `validateSchema` (lanza `ValidationError`), `validateForm` (devuelve errores por campo), `fieldError` y el mapa de errores de formulario.
 */

import type { z } from "zod";
import { ValidationError } from "../errors/ValidationError";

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

type FormValidationErrors = Record<string, string>;

/** Devuelve el primer mensaje de error por campo a partir de un ZodError. */
function getFieldErrors(error: z.ZodError): FormValidationErrors {
  const errors: FormValidationErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.map(String).join(".") || "form";
    if (!(key in errors)) errors[key] = issue.message;
  }
  return errors;
}

type FormValidationResult<T> =
  | { success: true; data: T }
  | { success: false; errors: FormValidationErrors; message: string };

/** Valida un formulario sin lanzar excepciones y devuelve errores por campo. */
export function validateForm<T extends z.ZodType>(
  schema: T,
  input: unknown,
): FormValidationResult<z.output<T>> {
  const result = schema.safeParse(input);
  if (result.success) return { success: true, data: result.data };
  const errors = getFieldErrors(result.error);
  return {
    success: false,
    errors,
    message:
      result.error.issues[0]?.message ??
      "Revisa los datos ingresados en el formulario.",
  };
}

/** Indica si un campo del formulario tiene un error asociado. */
export function fieldError(
  errors: FormValidationErrors,
  field: string,
): string | undefined {
  return errors[field];
}
