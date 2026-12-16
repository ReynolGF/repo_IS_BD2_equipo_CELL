import type { LoginRequestDto } from "./dto/LoginRequestDto";
import type { AuthRepository } from "../domain/repositories/AuthRepository";

export function createAuthUseCases(authRepository: AuthRepository) {
  return {
    login: (request: LoginRequestDto) =>
      authRepository.login(request.email, request.password),
    logout: () => authRepository.logout(),
  };
}
