import { LoginUseCase } from "./application/use-cases/LoginUseCase";
import { LogoutUseCase } from "./application/use-cases/LogoutUseCase";
import { AuthService } from "./infrastructure/services/authService";

export { LoginPage } from "./presentation/pages/LoginPage";
export { useAuthorization } from "./presentation/hooks/useAuthorization";
export { useLogin } from "./presentation/hooks/useLogin";
export { useLogout } from "./presentation/hooks/useLogout";
export {
  getActiveSession,
  useSessionStore,
} from "./presentation/store/sessionStore";
export type { Permission } from "./domain/models/Permission";
export type { Session } from "./domain/models/Session";
export type { SessionUser } from "./domain/models/SessionUser";

const authRepository = new AuthService();

export const login = new LoginUseCase(authRepository);
export const logout = new LogoutUseCase(authRepository);
