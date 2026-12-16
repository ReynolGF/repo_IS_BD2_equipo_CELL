/**
 * Modelo de la sesión activa: usuario, instante de emisión y de expiración.
 */

import type { SessionUser } from "#/shared/domain/auth/SessionUser";

/**
 * Sesión autenticada del frontend.
 *
 * `expiresAt` se calcula a partir de `expires_in` devuelto por el login; `getActiveSession` y `AppShell` la usan para detectar expiración.
 */
export interface Session {
  user: SessionUser;
  issuedAt: string;
  expiresAt: string;
}
