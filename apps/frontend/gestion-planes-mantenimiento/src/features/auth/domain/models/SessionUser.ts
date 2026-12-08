import type { Role } from "./Role";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  lineIds: string[];
  technicianId?: string;
  operatorId?: string;
}
