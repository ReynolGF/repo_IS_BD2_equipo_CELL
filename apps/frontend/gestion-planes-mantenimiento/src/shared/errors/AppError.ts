/**
 * Clase base de los errores controlados de la aplicación (`code`, `statusCode`, `details`, `cause` e indicador `isAppError`).
 */

import type { AppErrorOptions } from "../types/AppErrorOptions";

/**
 * Error base de la aplicación.
 *
 * @param code - Código interno del error.
 * @param message - Mensaje legible para el usuario.
 * @param options - `statusCode`, `details` y `cause` opcionales.
 * Mantiene el nombre de la subclase en `this.name` y marca `isAppError = true` para el type guard `isAppError`.
 */
export class AppError extends Error {
  readonly code: string;
  readonly statusCode?: number;
  readonly details?: unknown;
  readonly isAppError = true;

  constructor(code: string, message: string, options: AppErrorOptions = {}) {
    super(message, { cause: options.cause });
    this.name = new.target.name;
    this.code = code;
    this.statusCode = options.statusCode;
    this.details = options.details;
  }
}
