import { AppError } from "./AppError";

/** El refresh token dejó de ser válido. */
export class SessionExpiredError extends AppError {
  constructor() {
    super("SESSION_EXPIRED", "La sesión expiró. Inicia sesión de nuevo.", {
      statusCode: 401,
    });
  }
}
