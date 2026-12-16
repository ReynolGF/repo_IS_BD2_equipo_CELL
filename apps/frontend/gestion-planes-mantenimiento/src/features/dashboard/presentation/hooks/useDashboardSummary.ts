/**
 * Hook de TanStack Query que obtiene el resumen del panel para el alcance del usuario autenticado.
 */

import { useQuery } from "@tanstack/react-query";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import { dashboardKeys } from "#/shared/query/queryKeys";
import { dashboardUseCases } from "../../composition";

/**
 * Consulta el resumen del panel con `dashboardUseCases.getSummary`.
 *
 * @returns Resultado de `useQuery` con clave `dashboardKeys.summary(role, lineIds, operatorId)`. Se deshabilita sin rol y se comparte con `SideNavBar`, `NotificationsMenu` y `DashboardPage`. Lanza un error si no hay rol.
 */
export const useDashboardSummary = () => {
  const { user } = useAuthorization();
  const role = user?.role;
  const lineIds = user?.lineIds ?? [];
  const operatorId = user?.operatorId;

  return useQuery({
    queryKey: dashboardKeys.summary(role ?? "guest", lineIds, operatorId),
    queryFn: () => {
      if (!role) throw new Error("La sesión no está disponible.");
      return dashboardUseCases.getSummary({
        role,
        lineIds,
        ...(operatorId ? { operatorId } : {}),
      });
    },
    enabled: Boolean(role),
  });
};
