export type Role = "admin" | "boss" | "technician" | "operator";

export const ROLES: Record<Role, string> = {
  admin: "Administrador",
  boss: "Jefe",
  technician: "Tecnico",
  operator: "Operador",
};
