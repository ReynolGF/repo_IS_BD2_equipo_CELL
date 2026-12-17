/**
 * Opciones de construcción de `AppError`: `statusCode`, `details` y `cause`.
 */
export interface AppErrorOptions {
  statusCode?: number;
  details?: unknown;
  cause?: unknown;
}
