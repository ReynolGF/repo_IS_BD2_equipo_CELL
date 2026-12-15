import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { AssignPlanDto } from "../../application/dto/AssignPlanDto";
import { assignPlan } from "../..";

export const useAssignPlan = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: AssignPlanDto) => assignPlan.execute(dto),
    onSuccess: (plan) => {
      queryClient.setQueryData(["plans", plan.id], plan);
      void queryClient.invalidateQueries({ queryKey: ["plans"] });
    },
  });
};
