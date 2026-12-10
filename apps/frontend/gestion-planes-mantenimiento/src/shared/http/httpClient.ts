import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  storeTokens,
} from "#/features/auth/infrastructure/LocalStorageTokenStorage";

import axios, { AxiosError } from "axios";
import { SessionExpiredError } from "../errors/SessionExpiredError";
import { ApiError } from "../errors/ApiError";
import { NetworkError } from "../errors/NetworkError";
import { TimeoutError } from "../errors/TimeoutError";

const client = axios.create({
  baseURL: "http://localhost:3100/api",
  headers: { "Content-Type": "application/json" },
});

export class HttpClient {
  public async get<T>(url: string, auth: boolean = true) {
    try {
      if (auth === false) {
        const { data } = await client.get<T>(url);

        return data;
      }

      const headers: Record<string, string> = {};
      const accessToken = getAccessToken();

      if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

      const { data } = await client.get<T>(url, { headers });

      return data;
    } catch (err) {
      if (axios.isAxiosError(err)) err = toClientError(err);

      if (
        auth === false ||
        !(err instanceof ApiError) ||
        err.statusCode !== 401
      ) {
        throw err;
      }
    }

    const refreshed = await refreshAccessToken();
    if (!refreshed) {
      clearTokens();
      notifySessionExpired();
      throw new SessionExpiredError();
    }

    try {
      const headers: Record<string, string> = {};
      const accessToken = getAccessToken();

      if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

      const { data } = await client.get<T>(url, { headers });

      return data;
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 401) {
        clearTokens();
        notifySessionExpired();
        throw new SessionExpiredError();
      }
      throw error;
    }
  }

  public async post<T>(url: string, body: any, auth: boolean = true) {
    try {
      if (auth === false) {
        const { data } = await client.post<T>(url, body);

        return data;
      }

      const headers: Record<string, string> = {};
      const accessToken = getAccessToken();
      console.log("este es el accestoken " + accessToken);

      if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

      const { data } = await client.post<T>(url, body, { headers });

      return data;
    } catch (err) {
      if (axios.isAxiosError(err)) err = toClientError(err);

      if (
        auth === false ||
        !(err instanceof ApiError) ||
        err.statusCode !== 401
      ) {
        throw err;
      }
    }

    const refreshed = await refreshAccessToken();
    if (!refreshed) {
      clearTokens();
      notifySessionExpired();
      throw new SessionExpiredError();
    }

    try {
      const headers: Record<string, string> = {};
      const accessToken = getAccessToken();

      if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

      const { data } = await client.post<T>(url, body, { headers });

      return data;
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 401) {
        clearTokens();
        notifySessionExpired();
        throw new SessionExpiredError();
      }
      throw error;
    }
  }
  public async put<T>(url: string, body: any, auth: boolean = true) {
    try {
      if (auth === false) {
        const { data } = await client.put<T>(url, body);

        return data;
      }

      const headers: Record<string, string> = {};
      const accessToken = getAccessToken();

      if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

      const { data } = await client.put<T>(url, body, { headers });

      return data;
    } catch (err) {
      if (axios.isAxiosError(err)) err = toClientError(err);

      if (
        auth === false ||
        !(err instanceof ApiError) ||
        err.statusCode !== 401
      ) {
        throw err;
      }
    }

    const refreshed = await refreshAccessToken();
    if (!refreshed) {
      clearTokens();
      notifySessionExpired();
      throw new SessionExpiredError();
    }

    try {
      const headers: Record<string, string> = {};
      const accessToken = getAccessToken();

      if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

      const { data } = await client.put<T>(url, body, { headers });

      return data;
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 401) {
        clearTokens();
        notifySessionExpired();
        throw new SessionExpiredError();
      }
      throw error;
    }
  }
  public async delete<T>(url: string, auth: boolean = true) {
    try {
      if (auth === false) {
        const { data } = await client.delete<T>(url);

        return data;
      }

      const headers: Record<string, string> = {};
      const accessToken = getAccessToken();

      if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

      const { data } = await client.delete<T>(url, { headers });

      return data;
    } catch (err) {
      if (axios.isAxiosError(err)) err = toClientError(err);

      if (
        auth === false ||
        !(err instanceof ApiError) ||
        err.statusCode !== 401
      ) {
        throw err;
      }
    }

    const refreshed = await refreshAccessToken();
    if (!refreshed) {
      clearTokens();
      notifySessionExpired();
      throw new SessionExpiredError();
    }

    try {
      const headers: Record<string, string> = {};
      const accessToken = getAccessToken();

      if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

      const { data } = await client.delete<T>(url, { headers });

      return data;
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 401) {
        clearTokens();
        notifySessionExpired();
        throw new SessionExpiredError();
      }
      throw error;
    }
  }
}

function toClientError(
  error: AxiosError,
): ApiError | NetworkError | TimeoutError {
  if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
    return new TimeoutError(error);
  }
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
    const message = (body as { message?: unknown }).message;
    if (Array.isArray(message) && message.length > 0) {
      return String(message[0]);
    }
    if (typeof message === "string" && message.trim()) return message;
  }
  return fallback;
}

let sessionExpiredNotified = false;

export function notifySessionExpired(): void {
  if (sessionExpiredNotified) return;
  sessionExpiredNotified = true;
  window.dispatchEvent(new CustomEvent("mantenia:session-expired"));
}

let refreshPromise: Promise<boolean> | null = null;

async function refreshAccessToken(): Promise<boolean> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const refreshToken = getRefreshToken();
    if (!refreshToken) return false;

    try {
      const { data } = await client.post("/auth/refresh", {
        refreshToken,
      });
      storeTokens(data);
      return true;
    } catch {
      return false;
    }
  })();

  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
}
