import { isAppError } from "./isAppError";

export function getErrorMessage(
  error: unknown,
  fallback = "No fue posible completar la operación. Inténtalo nuevamente.",
): string {
  if (isAppError(error)) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
