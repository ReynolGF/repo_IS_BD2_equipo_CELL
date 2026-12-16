/** Puerto para el almacenamiento del token de acceso de la sesión. */
export interface TokenStorage {
  storeAccessToken(token: string): void;
  clearTokens(): void;
  getAccessToken(): string | null;
}
