import {
  clearTokens,
  getAccessToken,
} from "#/features/auth/infrastructure/LocalStorageTokenStorage";

import axios, { AxiosError } from "axios";
import type { AxiosResponse } from "axios";
import { SessionExpiredError } from "../errors/SessionExpiredError";
import { ApiError } from "../errors/ApiError";
import { NetworkError } from "../errors/NetworkError";
import { TimeoutError } from "../errors/TimeoutError";

const baseURL = (
  import.meta.env.VITE_API_URL ?? "http://localhost:8000"
).replace(/\/$/, "");

const client = axios.create({
  baseURL,
  headers: { "Content-Type": "application/json" },
});

/**
 * Cliente HTTP de la aplicación.
 *
 * El backend emite un único token de acceso (no hay refresh token), así que ante un 401 se
 * limpia la sesión local y se notifica a la aplicación para volver al login.
 */

export class HttpClient {
  public async get<T>(
    url: string,
    auth: boolean = true,
  ): Promise<AxiosResponse<T>> {
    return this.request<T>("get", url, undefined, auth);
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
  ): Promise<AxiosResponse<T>> {
    try {
      const headers: Record<string, string> = {};
      if (auth) {
        const accessToken = getAccessToken();
        if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
      }

      return await client.request<T>({
        method,
        url,
        data: body,
        headers,
        withCredentials: auth,
      });
    } catch (error) {
      if (axios.isAxiosError(error)) {
        if (auth && error.response?.status === 401) {
          clearTokens();
          notifySessionExpired();
          throw new SessionExpiredError(error);
        }
        throw toClientError(error);
      }
      throw error;
    }
  }
}

function toClientError(
  error: AxiosError,
): ApiError | NetworkError | TimeoutError {
  if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT")
    return new TimeoutError(error);

  if (!error.response) return new NetworkError(error);

  const status = error.response.status;

  return new ApiError(
    status,
    extractMessage(
      error.response.data,
      "No fue posible completar la solicitud.",
    ),
    error.response.data,
  );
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

export function notifySessionExpired(): void {
  window.dispatchEvent(new CustomEvent("mantenia:session-expired"));
}
