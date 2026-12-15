import { useQuery } from "@tanstack/react-query";
import { getPlan } from "../..";

export const usePlan = (planId: string) =>
  useQuery({
    queryKey: ["plans", planId],
    queryFn: () => getPlan.execute(planId),
    enabled: Boolean(planId),
  });
