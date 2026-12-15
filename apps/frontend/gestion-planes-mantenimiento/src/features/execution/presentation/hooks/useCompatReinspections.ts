import { useQuery } from "@tanstack/react-query";
import type { CompatReinspectionFilters } from "../../domain/entities/executionPlan";
import type { ExecutionScope } from "../../domain/repositories/ExecutionRepository";
import { listCompatReinspections } from "../..";
import { useExecutionScope } from "./useExecutionScope";

export function useCompatReinspections(filters: CompatReinspectionFilters) {
  const scope = useExecutionScope();
  return useQuery({
    queryKey: [
      "execution",
      "compat-reinspections",
      filters.status ?? "",
      filters.planId ?? "",
      scope?.role ?? "guest",
      scope?.operatorId ?? "",
      scope?.lineIds?.join(",") ?? "",
    ],
    queryFn: () =>
      listCompatReinspections.execute(scope as ExecutionScope, filters),
    enabled: Boolean(scope),
  });
}
