import { useQuery } from "@tanstack/react-query";
import type { ExecutionScope } from "../../domain/repositories/ExecutionRepository";
import { listExecutionPlans } from "../..";
import { useExecutionScope } from "./useExecutionScope";

export function executionKeys(scope: ExecutionScope | null) {
  return [
    "execution",
    "list",
    scope?.role ?? "guest",
    scope?.operatorId ?? "",
    scope?.lineIds?.join(",") ?? "",
  ] as const;
}

export function useExecutionPlans() {
  const scope = useExecutionScope();
  return useQuery({
    queryKey: executionKeys(scope),
    queryFn: () => listExecutionPlans.execute(scope as ExecutionScope),
    enabled: Boolean(scope),
  });
}
