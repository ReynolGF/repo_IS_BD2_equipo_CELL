import { useQuery } from "@tanstack/react-query";
import { getOperatorOverview } from "../..";
import { useExecutionScope } from "./useExecutionScope";

export function useOperatorOverview() {
  const scope = useExecutionScope();
  return useQuery({
    queryKey: ["execution", "operator-overview", scope?.operatorId ?? "guest"],
    queryFn: async () => {
      const [plans, lines] = await Promise.all([
        getOperatorOverview.plans(),
        getOperatorOverview.lines(),
      ]);
      return { plans, lines };
    },
    enabled: Boolean(scope?.role === "operator"),
  });
}
