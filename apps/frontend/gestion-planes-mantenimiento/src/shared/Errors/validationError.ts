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
