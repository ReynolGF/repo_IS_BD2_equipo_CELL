import { httpClient } from "#/app/httpClient";
import {
  sessionStorageTokenStorage,
} from "#/shared/infrastructure/sessionStorageTokenStorage";
import { createAuthUseCases } from "./application/authUseCases";
import { AuthService } from "./infrastructure/services/authService";

export const authUseCases = createAuthUseCases(
  new AuthService(httpClient, sessionStorageTokenStorage),
);
