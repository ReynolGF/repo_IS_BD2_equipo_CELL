import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { dashboardKeys, planKeys } from "#/shared/query/queryKeys";
import { invalidateKeys } from "#/shared/query/invalidateKeys";
import type {
  AssignPlanDto,
  GeneratePlanDto,
  ReviewPlanDto,
  ValidatePlanDto,
} from "../../application/schemas/plan.schemas";
import { planUseCases } from "../../composition";
import type { Plan } from "../../domain/entities/plan";

export const usePlans = () =>
  useQuery({
    queryKey: planKeys.list(),
    queryFn: () => planUseCases.getPlans(),
  });

export const usePlan = (planId: string) =>
  useQuery({
    queryKey: planKeys.detail(planId),
    queryFn: () => planUseCases.getPlan(planId),
    enabled: Boolean(planId),
  });

function usePlanMutation<TDto>(mutationFn: (dto: TDto) => Promise<Plan>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (plan) => {
      queryClient.setQueryData(planKeys.detail(plan.id), plan);
      invalidateKeys(queryClient, [planKeys.all, dashboardKeys.all]);
    },
  });
}

export const useGeneratePlan = () =>
  usePlanMutation<GeneratePlanDto>((dto) => planUseCases.generatePlan(dto));

export const useValidatePlan = () =>
  usePlanMutation<ValidatePlanDto>((dto) => planUseCases.validatePlan(dto));

export const useReviewPlan = () =>
  usePlanMutation<ReviewPlanDto>((dto) => planUseCases.reviewPlan(dto));

export const useAssignPlan = () =>
  usePlanMutation<AssignPlanDto>((dto) => planUseCases.assignPlan(dto));
