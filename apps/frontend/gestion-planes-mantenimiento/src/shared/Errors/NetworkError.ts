import { AppError } from "./AppError";

/** No fue posible conectar con el servidor. */
export class NetworkError extends AppError {
  constructor(cause?: unknown) {
    super(
      "NETWORK_ERROR",
      "No fue posible conectar con el servidor. Verifica que la API esté disponible.",
      { statusCode: 0, cause },
    );
  }
}
