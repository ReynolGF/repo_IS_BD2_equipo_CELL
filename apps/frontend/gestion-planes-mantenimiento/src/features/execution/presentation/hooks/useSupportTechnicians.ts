import { useQuery } from "@tanstack/react-query";
import type { ExecutionScope } from "../../domain/repositories/ExecutionRepository";
import { getSupportTechnicians } from "../..";
import { useExecutionScope } from "./useExecutionScope";

export function useSupportTechnicians(planId: string | undefined) {
  const scope = useExecutionScope();
  return useQuery({
    queryKey: [
      "execution",
      "support-technicians",
      planId ?? "",
      scope?.role ?? "guest",
    ],
    queryFn: () =>
      getSupportTechnicians.execute(scope as ExecutionScope, planId as string),
    enabled: Boolean(scope && planId),
  });
}
