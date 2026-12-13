import {
  clearTokens,
  getRefreshToken,
  storeTokens,
} from "../LocalStorageTokenStorage";
import type { Session } from "../../domain/models/Session";
import type { AuthRepository } from "../../domain/repositories/AuthRepository";
import { loginMapper } from "../mappers/loginMapper";
import { HttpClient } from "#/shared/http/httpClient.ts";

const httpClient = new HttpClient();

interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  issuedAt: string;
  expiresAt: string;
  accessExpiresAt: string;
  user: {
    id: string;
    email: string;
    name: string;
    role: "admin" | "jefe" | "tecnico" | "operario";
    lineIds: string[];
    technicianId?: string;
    operatorId?: string;
  };
}
export class AuthService implements AuthRepository {
  async login(email: string, password: string): Promise<Session> {
    const { data } = await httpClient.post<LoginResponse>(
      "/auth/login",
      {
        email,
        password,
      },
      false,
    );

    storeTokens({
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
    });

    return {
      user: loginMapper(data.user),
      issuedAt: data.issuedAt,
      expiresAt: data.expiresAt,
    };
  }

  async logout(): Promise<void> {
    const refreshToken = getRefreshToken();
    if (refreshToken) {
      try {
        await httpClient.post<void>("/auth/logout", {
          refreshToken,
        });
      } catch {
        // El cierre local debe completarse aunque el servidor no responda.
      }
    }
    clearTokens();
  }
}
