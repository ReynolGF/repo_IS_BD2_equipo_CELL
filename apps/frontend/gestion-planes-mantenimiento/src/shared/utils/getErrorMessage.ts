/**
 * Obtiene un mensaje legible para mostrar al usuario a partir de un error desconocido.
 */

import { isAppError } from "./isAppError";

/**
 * Extrae el mensaje de error para la interfaz.
 *
 * @param error - Error capturado (`AppError`, `Error` u otro).
 * @param fallback - Mensaje por defecto si no se reconoce el error.
 * @returns `error.message` para errores de la aplicación o `Error`; el texto de respaldo en caso contrario.
 */
export function getErrorMessage(
  error: unknown,
  fallback = "No fue posible completar la operación. Inténtalo nuevamente.",
): string {
  if (isAppError(error)) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
