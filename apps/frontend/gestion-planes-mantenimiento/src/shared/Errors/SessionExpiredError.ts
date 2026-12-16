/**
 * Error de aplicación emitido por `HttpClient` cuando una petición autenticada recibe 401; la sesión local ya fue limpiada en ese momento.
 */

import { AppError } from "./AppError";

/** La sesión dejó de ser válida (token ausente, vencido o rechazado por la API). */
export class SessionExpiredError extends AppError {
  constructor(cause?: unknown) {
    super("SESSION_EXPIRED", "La sesión expiró. Inicia sesión de nuevo.", {
      statusCode: 401,
      cause,
    });
  }
}
