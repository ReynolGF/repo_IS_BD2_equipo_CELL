import type { Role } from "./Role";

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
