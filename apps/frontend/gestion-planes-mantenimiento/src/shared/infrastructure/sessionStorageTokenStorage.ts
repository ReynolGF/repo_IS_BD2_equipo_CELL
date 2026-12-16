import type { TokenStorage } from "#/shared/ports/TokenStorage";

const ACCESS_TOKEN_KEY = "mantenia.jwt.access";

/** Guarda el token en `sessionStorage`: la sesión vive mientras la pestaña siga abierta. */
export class SessionStorageTokenStorage implements TokenStorage {
  storeAccessToken(token: string): void {
    try {
      sessionStorage.setItem(ACCESS_TOKEN_KEY, token);
    } catch {
      // Sin almacenamiento disponible la sesión vive en memoria.
    }
  }

  clearTokens(): void {
    try {
      sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    } catch {
      // Sin almacenamiento disponible no hay tokens que limpiar.
    }
  }

  getAccessToken(): string | null {
    try {
      return sessionStorage.getItem(ACCESS_TOKEN_KEY);
    } catch {
      return null;
    }
  }
}

export const sessionStorageTokenStorage = new SessionStorageTokenStorage();
