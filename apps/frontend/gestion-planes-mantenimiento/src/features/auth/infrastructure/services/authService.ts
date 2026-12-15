import {
  clearTokens,
  storeTokens,
} from "../LocalStorageTokenStorage";
import type { Session } from "../../domain/models/Session";
import type { AuthRepository } from "../../domain/repositories/AuthRepository";
import { loginMapper, type UserAPI } from "../mappers/loginMapper";
import { HttpClient } from "#/shared/http/httpClient.ts";

const httpClient = new HttpClient();

/** Respuesta real de ``POST /auth/login``: solo entrega el token de acceso. */
interface LoginResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

interface Page<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

interface LineAPI {
  id_line: number;
}

interface AuthorizationAPI {
  id_line: number;
}

function toLineIds(items: Array<{ id_line: number }>): string[] {
  return items.map((item) => String(item.id_line));
}

export class AuthService implements AuthRepository {
  async login(email: string, password: string): Promise<Session> {
    const loginResponse = await httpClient.post<LoginResponse>(
      "/auth/login",
      { email, password },
      false,
    );

    const accessToken = loginResponse.data.access_token;
    storeTokens({ accessToken });

    const me = await httpClient.get<UserAPI>("/auth/me");
    const lineIds = await this.loadLineIds(me.data.occupation);
    const issuedAt = new Date();
    const expiresAt = new Date(
      issuedAt.getTime() + loginResponse.data.expires_in * 1000,
    );

    return {
      user: loginMapper(me.data, lineIds),
      issuedAt: issuedAt.toISOString(),
      expiresAt: expiresAt.toISOString(),
    };
  }

  async logout(): Promise<void> {
    // El backend no mantiene una lista de refresh tokens; el cierre es local.
    clearTokens();
  }

  /** Líneas visibles para el usuario según su rol. */
  private async loadLineIds(
    occupation: UserAPI["occupation"],
  ): Promise<string[]> {
    try {
      if (occupation === "technician") {
        const { data } = await httpClient.get<AuthorizationAPI[]>(
          "/technicians/me/authorizations",
        );
        return toLineIds(data);
      }

      if (occupation === "operator") {
        const { data } =
          await httpClient.get<LineAPI[]>("/operators/me/lines");
        return toLineIds(data);
      }

      const { data } = await httpClient.get<Page<LineAPI>>(
        "/lines?limit=200",
      );
      return toLineIds(data.items);
    } catch {
      // La sesión es válida aunque falle la carga de líneas; las pantallas
      // volverán a consultar la API cuando corresponda.
      return [];
    }
  }
}
