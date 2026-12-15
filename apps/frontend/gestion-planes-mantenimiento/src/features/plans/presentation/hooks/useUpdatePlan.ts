import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UpdatePlanDto } from "../../application/dto/UpdatePlanDto";
import { updatePlan } from "../..";

export const useUpdatePlan = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpdatePlanDto) => updatePlan.execute(dto),
    onSuccess: (plan) => {
      queryClient.setQueryData(["plans", plan.id], plan);
      void queryClient.invalidateQueries({ queryKey: ["plans"] });
    },
  });
};
