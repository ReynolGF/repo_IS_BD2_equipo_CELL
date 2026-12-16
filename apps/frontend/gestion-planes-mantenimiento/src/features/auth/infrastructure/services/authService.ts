/**
 * Implementación de `AuthRepository` contra la API: login con JWT, carga del perfil y de las líneas autorizadas, y logout local.
 */

import type { HttpClient } from "#/shared/http/httpClient";
import type { TokenStorage } from "#/shared/ports/TokenStorage";
import { validateSchema } from "#/shared/validations/validateSchema";
import { ApiError } from "#/shared/errors/ApiError";
import type { Session } from "../../domain/models/Session";
import type { AuthRepository } from "../../domain/repositories/AuthRepository";
import { InvalidCredentialsError } from "../../domain/errors/InvalidCredentialsError";
import {
  authorizationListSchema,
  lineIdListSchema,
  lineIdPageSchema,
  loginResponseSchema,
  userApiSchema,
} from "../schemas/authApi.schema";
import { loginMapper, type LineAccess, type UserAPI } from "../mappers/loginMapper";

function toLineIds(items: Array<{ id_line: number }>): string[] {
  return [...new Set(items.map((item) => String(item.id_line)))];
}

/**
 * Servicio de autenticación.
 *
 * Responsabilidades:
 * - `login(email, password)`: llama a `POST /auth/login`, valida la respuesta, guarda el token en `TokenStorage`, consulta `GET /auth/me` y carga las líneas visibles/permisos (`/technicians/me/authorizations` para técnicos, `/operators/me/lines` para operarios, `/lines?limit=200` para jefe y administrador). Si la carga de líneas falla, devuelve `lineIds: []` sin invalidar la sesión. Si el login responde 401 lanza `InvalidCredentialsError`; si falla la carga del perfil limpia el token.
 * - `logout()`: limpia el token local (no existe revocación en el servidor).
 *
 * Efectos secundarios: escribe/limpia el token en `TokenStorage` y realiza peticiones HTTP autenticadas.
 */
export class AuthService implements AuthRepository {
  private readonly http: HttpClient;
  private readonly tokenStorage: TokenStorage;

  constructor(http: HttpClient, tokenStorage: TokenStorage) {
    this.http = http;
    this.tokenStorage = tokenStorage;
  }

  async login(email: string, password: string): Promise<Session> {
    let loginData: unknown;
    try {
      ({ data: loginData } = await this.http.post<unknown>(
        "/auth/login",
        { email, password },
        false,
      ));
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 401) {
        throw new InvalidCredentialsError();
      }
      throw error;
    }
    const loginResponse = validateSchema(loginResponseSchema, loginData);
    this.tokenStorage.storeAccessToken(loginResponse.access_token);

    try {
      const { data: meData } = await this.http.get<unknown>("/auth/me");
      const me: UserAPI = validateSchema(userApiSchema, meData);
      const access = await this.loadLineAccess(me.occupation);
      const issuedAt = new Date();
      const expiresAt = new Date(
        issuedAt.getTime() + loginResponse.expires_in * 1000,
      );

      return {
        user: loginMapper(me, access),
        issuedAt: issuedAt.toISOString(),
        expiresAt: expiresAt.toISOString(),
      };
    } catch (error) {
      this.tokenStorage.clearTokens();
      throw error;
    }
  }

  async logout(): Promise<void> {
    this.tokenStorage.clearTokens();
  }

  /** Líneas visibles y permisos por línea del técnico según su rol. */
  private async loadLineAccess(
    occupation: UserAPI["occupation"],
  ): Promise<LineAccess> {
    try {
      if (occupation === "technician") {
        const { data } = await this.http.get<unknown>(
          "/technicians/me/authorizations",
        );
        const authorizations = validateSchema(authorizationListSchema, data);
        return {
          lineIds: toLineIds(authorizations),
          generateLineIds: toLineIds(
            authorizations.filter((item) => item.can_generate),
          ),
          validateLineIds: toLineIds(
            authorizations.filter((item) => item.can_validate),
          ),
        };
      }

      if (occupation === "operator") {
        const { data } = await this.http.get<unknown>("/operators/me/lines");
        return { lineIds: toLineIds(validateSchema(lineIdListSchema, data)) };
      }

      const { data } = await this.http.get<unknown>("/lines?limit=200");
      return {
        lineIds: toLineIds(validateSchema(lineIdPageSchema, data).items),
      };
    } catch {
      // La sesión es válida aunque falle la carga de líneas; las pantallas
      // volverán a consultar la API cuando corresponda.
      return { lineIds: [] };
    }
  }
}
