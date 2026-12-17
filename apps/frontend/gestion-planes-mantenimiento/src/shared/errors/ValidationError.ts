/**
 * Error de aplicación lanzado por `validateSchema` cuando un dato no cumple un esquema Zod (entrada de formulario o respuesta de la API).
 */

import { AppError } from "./AppError";

/** Datos de entrada o query inválidos (Zod). */
export class ValidationError extends AppError {
  constructor(
    message = "La solicitud contiene datos inválidos.",
    details?: unknown,
  ) {
    super("VALIDATION_ERROR", message, { statusCode: 422, details });
  }
}
