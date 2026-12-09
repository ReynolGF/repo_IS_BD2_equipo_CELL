import { AppError } from "#/shared/errors/AppError";

export class InvalidCredentialsError extends AppError {
  constructor() {
    super(
      "AUTH_INVALID_CREDENTIALS",
      "El correo o la contraseña no coinciden con una cuenta de demostración.",
    );
  }
}
