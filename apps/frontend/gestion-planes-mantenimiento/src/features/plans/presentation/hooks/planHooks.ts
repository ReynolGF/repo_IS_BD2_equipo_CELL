/**
 * Hooks de TanStack Query para planes: consulta de lista/detalle y mutaciones que actualizan el detalle en caché e invalidan planes, ejecución, panel, reportes y operarios (también en otras pestañas).
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  dashboardKeys,
  executionKeys,
  operatorKeys,
  planKeys,
  reportKeys,
} from "#/shared/query/queryKeys";
import { invalidateKeys } from "#/shared/query/invalidateKeys";
import type {
  AssignPlanDto,
  GeneratePlanDto,
  ReviewPlanDto,
  ValidatePlanDto,
} from "../../application/schemas/plan.schemas";
import { planUseCases } from "../../composition";
import type { Plan } from "../../domain/entities/plan";

/**
 * Consulta el listado completo de planes visibles (`planUseCases.getPlans`).
 */
export const usePlans = () =>
  useQuery({
    queryKey: planKeys.list(),
    queryFn: () => planUseCases.getPlans(),
  });

/**
 * Consulta el detalle de un plan por id (deshabilitado si el id está vacío).
 */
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
      // Los cambios de estado o asignación también afectan a ejecución, reportes, panel y operarios.
      invalidateKeys(queryClient, [
        planKeys.all,
        executionKeys.all,
        dashboardKeys.all,
        reportKeys.all,
        operatorKeys.all,
      ]);
    },
  });
}

/**
 * Mutación de generación de plan.
 *
 * Al tener éxito guarda el plan en la caché de su detalle e invalida `planKeys.all`, `executionKeys.all`, `dashboardKeys.all`, `reportKeys.all` y `operatorKeys.all`.
 */
export const useGeneratePlan = () =>
  usePlanMutation<GeneratePlanDto>((dto) => planUseCases.generatePlan(dto));

/**
 * Mutación de validación de plan con la misma estrategia de caché que `useGeneratePlan`.
 */
export const useValidatePlan = () =>
  usePlanMutation<ValidatePlanDto>((dto) => planUseCases.validatePlan(dto));

/**
 * Mutación de revisión de plan (aprobar/rechazar) con la misma estrategia de caché.
 */
export const useReviewPlan = () =>
  usePlanMutation<ReviewPlanDto>((dto) => planUseCases.reviewPlan(dto));

/**
 * Mutación de asignación de plan con la misma estrategia de caché.
 */
export const useAssignPlan = () =>
  usePlanMutation<AssignPlanDto>((dto) => planUseCases.assignPlan(dto));
