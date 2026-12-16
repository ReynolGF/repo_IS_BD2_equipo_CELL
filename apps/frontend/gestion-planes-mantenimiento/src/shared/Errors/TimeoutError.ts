/**
 * Error de aplicación cuando Axios reporta timeout (`ECONNABORTED`/`ETIMEDOUT`).
 */

import { AppError } from "./AppError";

/** El servidor no respondió dentro del tiempo esperado. */
export class TimeoutError extends AppError {
  constructor(cause?: unknown) {
    super(
      "TIMEOUT_ERROR",
      "El servidor tardó demasiado en responder. Intenta nuevamente.",
      { statusCode: 408, cause },
    );
  }
}
