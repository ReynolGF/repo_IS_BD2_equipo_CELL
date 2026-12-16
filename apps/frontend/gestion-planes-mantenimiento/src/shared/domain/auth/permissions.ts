import type { Permission } from "./Permission";
import type { Role } from "./Role";

/** Permisos de interfaz por rol; el backend sigue siendo la autoridad final. */
export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  admin: [
    "dashboard.view",
    "plans.view",
    "plans.assign",
    "tasks.view",
    "lines.view",
    "lines.manage",
    "systems.view",
    "systems.manage",
    "technicians.view",
    "technicians.manage",
    "operators.view",
    "operators.manage",
    "shifts.view",
    "execution.view",
    "sensors.view",
    "reports.view",
  ],
  boss: [
    "dashboard.view",
    "plans.view",
    "plans.review",
    "tasks.view",
    "lines.view",
    "systems.view",
    "operators.view",
    "shifts.view",
    "execution.view",
    "sensors.view",
  ],
  technician: [
    "dashboard.view",
    "plans.view",
    "plans.generate",
    "plans.validate",
    "tasks.view",
    "tasks.create",
    "tasks.edit",
    "tasks.delete",
    "lines.view",
    "systems.view",
    "execution.view",
    "execution.resolveReinspection",
    "sensors.view",
  ],
  operator: [
    "dashboard.view",
    "lines.view",
    "systems.view",
    "execution.view",
    "execution.execute",
  ],
};

export function roleHasPermission(
  role: Role | undefined,
  permission: Permission,
): boolean {
  return role ? ROLE_PERMISSIONS[role].includes(permission) : false;
}
