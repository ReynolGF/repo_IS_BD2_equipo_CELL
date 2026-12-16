/**
 * Error de dominio para credenciales incorrectas (401 en `/auth/login`), con mensaje genérico para no revelar si el correo existe.
 */

import { AppError } from "#/shared/errors/AppError";

/**
 * Error lanzado por `AuthService.login` cuando la API responde 401.
 *
 * @returns Instancia de `AppError` con código `AUTH_INVALID_CREDENTIALS` y mensaje genérico.
 */
export class InvalidCredentialsError extends AppError {
  constructor() {
    super(
      "AUTH_INVALID_CREDENTIALS",
      "El correo o la contraseña no coinciden con una cuenta de demostración.",
    );
  }
}
