/**
 * Mapper del usuario de `GET /auth/me` y de los accesos por línea a `SessionUser`. Traduce `occupation` del backend a `Role` de UI.
 */

import type { Role } from "#/shared/domain/auth/Role";
import type { SessionUser } from "#/shared/domain/auth/SessionUser";

/** Usuario tal como lo devuelve ``GET /auth/me`` del backend FastAPI. */
export interface UserAPI {
  id_user: number;
  name: string;
  email: string;
  occupation: "administrator" | "plant_manager" | "technician" | "operator";
  is_active: boolean;
  id_technician?: number | null;
  specialty?: string | null;
  id_operator?: number | null;
  age?: number | null;
  shift?: "morning" | "afternoon" | "night" | null;
  id_manager?: number | null;
  id_admin?: number | null;
}

/**
 * Líneas visibles y permisos por línea del usuario: `lineIds`, `generateLineIds` y `validateLineIds` (los dos últimos solo para técnicos).
 */
export interface LineAccess {
  lineIds: string[];
  generateLineIds?: string[];
  validateLineIds?: string[];
}

const API_ROLES: Record<UserAPI["occupation"], Role> = {
  administrator: "admin",
  plant_manager: "boss",
  technician: "technician",
  operator: "operator",
};

/** Convierte el usuario de la API al usuario de sesión del frontend. */
export function loginMapper(
  user: UserAPI,
  access: LineAccess = { lineIds: [] },
): SessionUser {
  return {
    id: String(user.id_user),
    name: user.name,
    email: user.email,
    role: API_ROLES[user.occupation],
    lineIds: access.lineIds,
    ...(access.generateLineIds
      ? { generateLineIds: access.generateLineIds }
      : {}),
    ...(access.validateLineIds
      ? { validateLineIds: access.validateLineIds }
      : {}),
    ...(user.id_technician != null
      ? { technicianId: String(user.id_technician) }
      : {}),
    ...(user.id_operator != null
      ? { operatorId: String(user.id_operator) }
      : {}),
  };
}
