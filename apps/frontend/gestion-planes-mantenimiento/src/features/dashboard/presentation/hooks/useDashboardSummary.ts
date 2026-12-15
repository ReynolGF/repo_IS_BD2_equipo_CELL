import { useQuery } from "@tanstack/react-query";
import { useAuthorization } from "#/features/auth";
import { getDashboardSummary } from "../..";

export const dashboardKeys = {
  summary: (role: string, lines: string[], operatorId?: string) =>
    ["dashboard", "summary", role, lines, operatorId ?? ""] as const,
};

export const useDashboardSummary = () => {
  const { user } = useAuthorization();
  const role = user?.role;
  const lineIds = user?.lineIds ?? [];
  const operatorId = user?.operatorId;

  return useQuery({
    queryKey: dashboardKeys.summary(role ?? "guest", lineIds, operatorId),
    queryFn: () =>
      getDashboardSummary.execute(role ?? "operator", lineIds, operatorId),
    enabled: Boolean(role),
  });
};
