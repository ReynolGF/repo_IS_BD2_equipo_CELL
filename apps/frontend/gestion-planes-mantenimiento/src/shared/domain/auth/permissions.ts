/**
 * Matriz `ROLE_PERMISSIONS` que asigna permisos de interfaz a cada rol y utilidad `roleHasPermission`.
 */

import type { Permission } from "./Permission";
import type { Role } from "./Role";

/**
 * Permisos de interfaz por rol; el backend sigue siendo la autoridad final.
 *
 * Alineado con el backend: los reportes están disponibles para todos los roles
 * autenticados (el backend acota las líneas visibles por rol) y el operario puede
 * consultar el estado operativo de los sistemas en `/sensors/readings` (sin acceso a
 * lecturas crudas ni estadísticas, que el backend le deniega).
 */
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
    "reports.view",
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
    "reports.view",
  ],
  operator: [
    "dashboard.view",
    "lines.view",
    "systems.view",
    "execution.view",
    "execution.execute",
    "sensors.view",
    "reports.view",
  ],
};

/**
 * Comprueba si un rol posee un permiso de UI.
 *
 * @param role - Rol del usuario (`undefined` si no hay sesión).
 * @param permission - Permiso a comprobar.
 * @returns `true` si el rol incluye el permiso en `ROLE_PERMISSIONS`; `false` en caso contrario.
 */
export function roleHasPermission(
  role: Role | undefined,
  permission: Permission,
): boolean {
  return role ? ROLE_PERMISSIONS[role].includes(permission) : false;
}
