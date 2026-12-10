import { AppError } from "./AppError";

/** Respuesta HTTP no exitosa del backend. */
export class ApiError extends AppError {
  constructor(status: number, message: string, details?: unknown) {
    super("API_ERROR", message, { statusCode: status, details });
  }
}
