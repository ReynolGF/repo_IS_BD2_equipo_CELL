import { useQuery } from "@tanstack/react-query";
import type { ExecutionScope } from "../../domain/repositories/ExecutionRepository";
import { listPlanInterventions } from "../..";
import { useExecutionScope } from "./useExecutionScope";

export function usePlanInterventions(planId: string | undefined) {
  const scope = useExecutionScope();
  return useQuery({
    queryKey: [
      "execution",
      "plan-interventions",
      planId ?? "",
      scope?.role ?? "guest",
      scope?.operatorId ?? "",
    ],
    queryFn: () =>
      listPlanInterventions.execute(scope as ExecutionScope, planId as string),
    enabled: Boolean(scope && planId),
  });
}
