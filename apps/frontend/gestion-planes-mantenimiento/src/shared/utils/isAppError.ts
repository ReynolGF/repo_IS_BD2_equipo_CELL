/**
 * Type guard que reconoce errores de la aplicación (`AppError` o cualquier objeto con `isAppError = true`).
 */

import { AppError } from "../errors/AppError";

/**
 * Indica si un valor es un error controlado de la aplicación.
 *
 * @param error - Valor a comprobar.
 * @returns `true` si es `AppError` o un objeto con `isAppError === true`.
 */
export function isAppError(error: unknown): error is AppError {
  return (
    error instanceof AppError ||
    (typeof error === "object" &&
      error !== null &&
      (error as { isAppError?: boolean }).isAppError === true)
  );
}
