import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CreatePlanDto } from "../../application/dto/CreatePlanDto";
import { generatePlan } from "../..";

export const useGeneratePlan = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreatePlanDto) => generatePlan.execute(dto),
    onSuccess: (plan) => {
      queryClient.setQueryData(["plans", plan.id], plan);
      void queryClient.invalidateQueries({ queryKey: ["plans"] });
    },
  });
};
