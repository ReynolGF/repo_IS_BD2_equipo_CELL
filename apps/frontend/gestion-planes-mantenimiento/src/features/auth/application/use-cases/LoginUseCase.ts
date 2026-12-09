import type { Session } from "../../domain/models/Session";
import type { AuthRepository } from "../../domain/repositories/AuthRepository";
import type { LoginRequestDto } from "../dto/LoginRequestDto";

export class LoginUseCase {
  private readonly authRepository: AuthRepository;
  constructor(authRepository: AuthRepository) {
    this.authRepository = authRepository;
  }

  async execute(request: LoginRequestDto): Promise<Session> {
    return this.authRepository.login(request.email, request.password);
  }
}
