/**
 * Casos de uso de planes: listado, detalle, generación, validación, revisión y asignación, validando cada comando con Zod.
 */

import { validateSchema } from "#/shared/validations/validateSchema";
import type { Plan } from "../domain/entities/plan";
import type { PlanRepository } from "../domain/repositories/PlanRepository";
import {
  assignPlanSchema,
  generatePlanSchema,
  reviewPlanSchema,
  validatePlanSchema,
  type AssignPlanDto,
  type GeneratePlanDto,
  type ReviewPlanDto,
  type ValidatePlanDto,
} from "./schemas/plan.schemas";

/**
 * Crea los casos de uso de planes.
 *
 * @param repository - `PlanRepository`.
 * @returns `getPlans`, `getPlan`, `generatePlan`, `validatePlan`, `reviewPlan` y `assignPlan`. Cada operación de escritura valida su DTO con el esquema Zod correspondiente antes de llamar al repositorio.
 */
export function createPlanUseCases(repository: PlanRepository) {
  return {
    getPlans: (): Promise<Plan[]> => repository.getAllPlans(),
    getPlan: (planId: string): Promise<Plan> => repository.getPlanById(planId),
    generatePlan: (plan: GeneratePlanDto): Promise<Plan> =>
      repository.generatePlan(validateSchema(generatePlanSchema, plan)),
    validatePlan: (plan: ValidatePlanDto): Promise<Plan> =>
      repository.validatePlan(validateSchema(validatePlanSchema, plan)),
    reviewPlan: (plan: ReviewPlanDto): Promise<Plan> =>
      repository.reviewPlan(validateSchema(reviewPlanSchema, plan)),
    assignPlan: (plan: AssignPlanDto): Promise<Plan> =>
      repository.assignPlan(validateSchema(assignPlanSchema, plan)),
  };
}
