/**
 * Rol de usuario en el frontend; se deriva de `occupation` del backend mediante `loginMapper`.
 */
export type Role = "admin" | "boss" | "technician" | "operator";

/**
 * Mapa de etiquetas visibles para cada rol (`Administrador`, `Jefe`, `Tecnico`, `Operador`).
 */
export const ROLES: Record<Role, string> = {
  admin: "Administrador",
  boss: "Jefe",
  technician: "Tecnico",
  operator: "Operador",
};
