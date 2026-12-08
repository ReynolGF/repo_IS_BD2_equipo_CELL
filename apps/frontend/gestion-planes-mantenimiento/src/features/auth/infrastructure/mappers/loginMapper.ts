import type { Role } from "../../domain/models/Role";
import type { SessionUser } from "../../domain/models/SessionUser";

interface UserApi {
  id: string;
  name: string;
  email: string;
  role: "admin" | "jefe" | "tecnico" | "operario";
  lineIds: string[];
}

const ApiRoles = {
  admin: "admin",
  jefe: "boss",
  tecnico: "technician",
  operario: "operator",
};

export const loginMapper = (user: UserApi): SessionUser => {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: ApiRoles[user.role] as Role,
    lineIds: user.lineIds,
  };
};
