/**
 * Puerto de dominio para autenticación: login y logout.
 */

import type { Session } from "../models/Session";

/**
 * Contrato del repositorio de autenticación.
 *
 * `login(email, password)` devuelve una `Session`; `logout()` limpia el token local.
 */
export interface AuthRepository {
  login: (email: string, password: string) => Promise<Session>;
  logout: () => Promise<void>;
}
