/**
 * Composition root de autenticación: instancia `AuthService` con el `httpClient` global y el almacenamiento de tokens, y lo inyecta en los casos de uso.
 */

import { httpClient } from "#/app/httpClient";
import {
  sessionStorageTokenStorage,
} from "#/shared/infrastructure/sessionStorageTokenStorage";
import { createAuthUseCases } from "./application/authUseCases";
import { AuthService } from "./infrastructure/services/authService";

/**
 * Casos de uso de autenticación instanciados con `AuthService` y el `httpClient` de la aplicación (`login` y `logout`).
 */
export const authUseCases = createAuthUseCases(
  new AuthService(httpClient, sessionStorageTokenStorage),
);
