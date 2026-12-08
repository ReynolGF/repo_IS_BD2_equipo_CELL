import type { AppErrorOptions } from "../types/AppErrorOptions";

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
