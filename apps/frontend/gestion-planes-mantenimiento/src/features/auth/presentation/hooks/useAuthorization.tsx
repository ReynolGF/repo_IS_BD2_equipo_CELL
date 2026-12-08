import { useCallback } from "react";
import type { Permission } from "../../domain/models/Permission";
import { useSessionStore } from "../store/sessionStore";
import type { Role } from "../../domain/models/Role";

const matrix: Record<Role, Permission[]> = {
  admin: [
    "dashboard.view",
    "plans.view",
    "plans.assign",
    "tasks.view",
    "tasks.create",
    "lines.view",
    "systems.view",
    "technicians.view",
    "operators.view",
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
    "technicians.view",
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
    "tasks.view",
    "tasks.create",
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

/** Contexto de autorización de UI; nunca sustituye la validación del servidor. */
export function useAuthorization() {
  const session = useSessionStore((state) => state.session);
  const hasPermission = useCallback(
    (permission: Permission, role: Role | undefined = session?.user.role) => {
      if (!role) return false;
      return matrix[role].includes(permission);
    },
    [session],
  );
  return {
    session,
    user: session?.user ?? null,
    role: session?.user.role,
    hasPermission: hasPermission,
  };
}
