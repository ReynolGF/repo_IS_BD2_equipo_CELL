/**
 * Modelo del usuario autenticado que conserva el frontend, incluidos los identificadores de perfil y las líneas autorizadas.
 */

import type { Role } from "./Role";

/**
 * Usuario de la sesión activa.
 *
 * Incluye `id`, `name`, `email`, `role`, `lineIds` (líneas visibles) y, para técnicos, `generateLineIds`/`validateLineIds`; también `technicianId` u `operatorId` cuando el perfil existe.
 */
export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  lineIds: string[];
  /** Líneas donde el técnico puede generar planes (autorización can_generate). */
  generateLineIds?: string[];
  /** Líneas donde el técnico puede validar planes (autorización can_validate). */
  validateLineIds?: string[];
  technicianId?: string;
  operatorId?: string;
}
