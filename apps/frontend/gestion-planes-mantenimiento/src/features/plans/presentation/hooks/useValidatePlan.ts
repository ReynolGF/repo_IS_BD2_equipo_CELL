import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ValidatePlanDto } from "../../application/dto/ValidatePlanDto";
import { validatePlan } from "../..";

export const useValidatePlan = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: ValidatePlanDto) => validatePlan.execute(dto),
    onSuccess: (plan) => {
      queryClient.setQueryData(["plans", plan.id], plan);
      void queryClient.invalidateQueries({ queryKey: ["plans"] });
    },
  });
};
