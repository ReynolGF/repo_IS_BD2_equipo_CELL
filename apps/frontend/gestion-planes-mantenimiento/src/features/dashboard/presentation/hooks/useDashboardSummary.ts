import { useQuery } from "@tanstack/react-query";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import { dashboardKeys } from "#/shared/query/queryKeys";
import { dashboardUseCases } from "../../composition";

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
