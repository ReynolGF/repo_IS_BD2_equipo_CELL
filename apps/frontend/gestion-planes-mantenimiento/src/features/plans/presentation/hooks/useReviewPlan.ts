import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ReviewPlanDto } from "../../application/dto/ReviewPlanDto";
import { reviewPlan } from "../..";

export const useReviewPlan = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: ReviewPlanDto) => reviewPlan.execute(dto),
    onSuccess: (plan) => {
      queryClient.setQueryData(["plans", plan.id], plan);
      void queryClient.invalidateQueries({ queryKey: ["plans"] });
    },
  });
};
