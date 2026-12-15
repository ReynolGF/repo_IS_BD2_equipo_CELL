import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deletePlan } from "../..";

export const useDeletePlan = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (planId: string) => deletePlan.execute(planId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["plans"] });
    },
  });
};
