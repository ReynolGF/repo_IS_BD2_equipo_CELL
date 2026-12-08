const ACCESS_TOKEN_KEY = "mantenia.jwt.access";
const REFRESH_TOKEN_KEY = "mantenia.jwt.refresh";

let sessionExpiredNotified = false;

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  accessExpiresAt?: string;
  expiresAt?: string;
}

function readStorage(key: string): string | null {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    // La sesión funciona en memoria mientras la pestaña permanezca abierta.
  }
}

export function storeTokens(tokens: TokenPair): void {
  sessionExpiredNotified = false;
  writeStorage(ACCESS_TOKEN_KEY, tokens.accessToken);
  writeStorage(REFRESH_TOKEN_KEY, tokens.refreshToken);
}

export function clearTokens(): void {
  try {
    sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    sessionStorage.removeItem(REFRESH_TOKEN_KEY);
  } catch {
    // Sin almacenamiento disponible no hay tokens que limpiar.
  }
}

export function getAccessToken(): string | null {
  return readStorage(ACCESS_TOKEN_KEY);
}

export function getRefreshToken(): string | null {
  return readStorage(REFRESH_TOKEN_KEY);
}
