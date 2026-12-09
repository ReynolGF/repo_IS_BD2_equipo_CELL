import { AppError } from "../errors/AppError";

export function isAppError(error: unknown): error is AppError {
  return (
    error instanceof AppError ||
    (typeof error === "object" &&
      error !== null &&
      (error as { isAppError?: boolean }).isAppError === true)
  );
}
