import type { Role } from "../../domain/models/Role";
import type { SessionUser } from "../../domain/models/SessionUser";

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

const ApiRoles: Record<UserAPI["occupation"], Role> = {
  administrator: "admin",
  plant_manager: "boss",
  technician: "technician",
  operator: "operator",
};

/** Convierte el usuario de la API al usuario de sesión del frontend. */
export const loginMapper = (
  user: UserAPI,
  lineIds: string[] = [],
): SessionUser => {
  return {
    id: String(user.id_user),
    name: user.name,
    email: user.email,
    role: ApiRoles[user.occupation] as Role,
    lineIds,
    technicianId:
      user.id_technician != null ? String(user.id_technician) : undefined,
    operatorId:
      user.id_operator != null ? String(user.id_operator) : undefined,
  };
};
