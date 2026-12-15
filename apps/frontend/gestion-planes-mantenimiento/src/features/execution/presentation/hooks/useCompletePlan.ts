import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthorization } from "#/features/auth";
import { completeExecutionPlan } from "../..";

export function useCompletePlan() {
  const { user } = useAuthorization();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (planId: string) => {
      if (!user) throw new Error("La sesión no está disponible.");
      return completeExecutionPlan.execute(user, planId);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["execution"] });
      void queryClient.invalidateQueries({ queryKey: ["plans"] });
      void queryClient.invalidateQueries({ queryKey: ["reports"] });
    },
  });
}
