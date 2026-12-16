/**
 * Casos de uso de autenticación: delegan en `AuthRepository` el inicio y cierre de sesión.
 */

import type { LoginRequestDto } from "./dto/LoginRequestDto";
import type { AuthRepository } from "../domain/repositories/AuthRepository";

/**
 * Crea los casos de uso de autenticación a partir de un `AuthRepository`.
 *
 * @param authRepository - Implementación del repositorio (en producción `AuthService`).
 * @returns Objeto con `login(request)` (delega en `authRepository.login`) y `logout()`.
 */
export function createAuthUseCases(authRepository: AuthRepository) {
  return {
    login: (request: LoginRequestDto) =>
      authRepository.login(request.email, request.password),
    logout: () => authRepository.logout(),
  };
}
