import { useQuery } from "@tanstack/react-query";
import type { ExecutionScope } from "../../domain/repositories/ExecutionRepository";
import { getCompatReinspection } from "../..";
import { useExecutionScope } from "./useExecutionScope";

export function useCompatReinspection(reinspectionId: string | undefined) {
  const scope = useExecutionScope();
  return useQuery({
    queryKey: [
      "execution",
      "compat-reinspection",
      reinspectionId ?? "",
      scope?.role ?? "guest",
      scope?.operatorId ?? "",
    ],
    queryFn: () =>
      getCompatReinspection.execute(
        scope as ExecutionScope,
        reinspectionId as string,
      ),
    enabled: Boolean(scope && reinspectionId),
  });
}
