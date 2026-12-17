/**
 * Cliente HTTP de la aplicación sobre Axios con inyección de token `Bearer`, traducción de errores y manejo global del 401.
 */

import { env } from "#/shared/config/env";

import axios, { AxiosError } from "axios";
import type { AxiosResponse } from "axios";
import type { TokenStorage } from "../ports/TokenStorage";
import { SessionExpiredError } from "../errors/SessionExpiredError";
import { ApiError } from "../errors/ApiError";
import { NetworkError } from "../errors/NetworkError";
import { TimeoutError } from "../errors/TimeoutError";

const baseURL = env.VITE_API_URL.replace(/\/$/, "");

const client = axios.create({
  baseURL,
  headers: { "Content-Type": "application/json" },
});

/**
 * Opciones de construcción de `HttpClient`: almacenamiento de tokens y callback opcional al expirar la sesión (por defecto emite el evento `mantenia:session-expired`).
 */
export interface HttpClientOptions {
  tokenStorage: TokenStorage;
  /** Callback opcional al expirar la sesión; por defecto emite un evento global. */
  onSessionExpired?: () => void;
}

/**
 * Cliente HTTP de la aplicación sobre Axios con traducción de errores.
 *
 * El backend emite un único token de acceso (no hay refresh token), así que ante un 401 se
 * limpia la sesión local y se notifica a la aplicación para volver al login.
 */
export class HttpClient {
  private readonly tokenStorage: TokenStorage;
  private readonly onSessionExpired: () => void;

  constructor(options: HttpClientOptions) {
    this.tokenStorage = options.tokenStorage;
    this.onSessionExpired = options.onSessionExpired ?? notifySessionExpired;
  }

  public async get<T>(
    url: string,
    auth: boolean = true,
  ): Promise<AxiosResponse<T>> {
    return this.request<T>("get", url, undefined, auth);
  }

  /** Descarga una respuesta binaria (por ejemplo, los PDF de reportes). */
  public async getBlob(
    url: string,
    auth: boolean = true,
  ): Promise<AxiosResponse<Blob>> {
    return this.request<Blob>("get", url, undefined, auth, "blob");
  }

  public async post<T>(
    url: string,
    body: unknown,
    auth: boolean = true,
  ): Promise<AxiosResponse<T>> {
    return this.request<T>("post", url, body, auth);
  }

  public async put<T>(
    url: string,
    body: unknown,
    auth: boolean = true,
  ): Promise<AxiosResponse<T>> {
    return this.request<T>("put", url, body, auth);
  }

  public async patch<T>(
    url: string,
    body: unknown,
    auth: boolean = true,
  ): Promise<AxiosResponse<T>> {
    return this.request<T>("patch", url, body, auth);
  }

  public async delete<T>(
    url: string,
    auth: boolean = true,
  ): Promise<AxiosResponse<T>> {
    return this.request<T>("delete", url, undefined, auth);
  }

  private async request<T>(
    method: "get" | "post" | "put" | "patch" | "delete",
    url: string,
    body: unknown,
    auth: boolean,
    responseType?: "blob",
  ): Promise<AxiosResponse<T>> {
    try {
      const headers: Record<string, string> = {};
      if (auth) {
        const accessToken = this.tokenStorage.getAccessToken();
        if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
      }

      return await client.request<T>({
        method,
        url,
        data: body,
        headers,
        withCredentials: auth,
        ...(responseType ? { responseType } : {}),
      });
    } catch (error) {
      if (axios.isAxiosError(error)) {
        if (auth && error.response?.status === 401) {
          this.tokenStorage.clearTokens();
          this.onSessionExpired();
          throw new SessionExpiredError(error);
        }
        throw await toClientError(error);
      }
      throw error;
    }
  }
}

async function toClientError(
  error: AxiosError,
): Promise<ApiError | NetworkError | TimeoutError> {
  if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT")
    return new TimeoutError(error);

  if (!error.response) return new NetworkError(error);

  const status = error.response.status;
  const body = await parseErrorBody(error.response.data);

  return new ApiError(
    status,
    extractMessage(body, "No fue posible completar la solicitud."),
    body,
  );
}

/** Convierte respuestas de error descargadas como Blob (PDF) a JSON legible. */
async function parseErrorBody(body: unknown): Promise<unknown> {
  if (!(body instanceof Blob)) return body;
  try {
    const text = await body.text();
    return text ? (JSON.parse(text) as unknown) : undefined;
  } catch {
    return undefined;
  }
}

function extractMessage(body: unknown, fallback: string): string {
  if (typeof body === "object" && body !== null) {
    const detail = (body as { detail?: unknown }).detail;

    if (typeof detail === "string" && detail.trim()) return detail;

    if (Array.isArray(detail) && detail.length > 0) {
      const first = detail[0];

      if (typeof first === "object" && first !== null) {
        const msg = (first as { msg?: unknown }).msg;

        if (typeof msg === "string" && msg.trim()) return msg;
      }

      if (typeof first === "string" && first.trim()) return first;
    }

    const message = (body as { message?: unknown }).message;

    if (Array.isArray(message) && message.length > 0) {
      return String(message[0]);
    }
    if (typeof message === "string" && message.trim()) return message;
  }
  return fallback;
}

function notifySessionExpired(): void {
  window.dispatchEvent(new CustomEvent("mantenia:session-expired"));
}
